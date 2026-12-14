const CIRCUMFERENCE = 2 * Math.PI * 40; // 251.327

let activeTab = null;

function applyTheme(theme) {
  document.body.classList.toggle("light-theme", theme === "light");
}

function setGauge(prob, riskLevel, unavailable = false) {
  const circle = document.getElementById("gaugeCircle");
  const pctEl = document.getElementById("gaugePercent");
  const badge = document.getElementById("riskBadge");

  circle.style.strokeDasharray = `${CIRCUMFERENCE}`;
  if (unavailable || prob === null || prob === undefined) {
    circle.style.strokeDashoffset = `${CIRCUMFERENCE}`;
    circle.style.stroke = "#64748b";
    pctEl.textContent = "--";
    badge.className = "badge badge-grey";
    badge.textContent = unavailable ? "Unavailable" : "Not Scanned";
    return;
  }

  const clamped = Math.max(0, Math.min(1, Number(prob)));
  const offset = CIRCUMFERENCE * (1 - clamped);
  circle.style.strokeDashoffset = `${offset}`;
  pctEl.textContent = `${Math.round(clamped * 100)}%`;

  if (riskLevel === "High") {
    circle.style.stroke = "#ef4444";
    badge.className = "badge badge-high";
    badge.textContent = "High Risk";
  } else if (riskLevel === "Medium") {
    circle.style.stroke = "#f59e0b";
    badge.className = "badge badge-medium";
    badge.textContent = "Medium Risk";
  } else {
    circle.style.stroke = "#10b981";
    badge.className = "badge badge-low";
    badge.textContent = "Low Risk";
  }
}

function renderScanState(payload) {
  const classEl = document.getElementById("classificationText");
  const msgEl = document.getElementById("statusMessage");

  if (!payload) {
    setGauge(null, null, false);
    classEl.textContent = "Ready to Scan";
    msgEl.textContent = "Click \"Scan Website\" to analyze the current tab URL.";
    return;
  }

  if (payload.unavailable) {
    setGauge(null, null, true);
    classEl.textContent = "Backend Unavailable";
    msgEl.textContent = payload.error || "Could not reach the PhishGuard AI API. Never assume an unscanned site is safe.";
    return;
  }

  const res = payload.result;
  setGauge(res.phishing_probability, res.risk_level, false);
  classEl.textContent = `${res.classification} (${res.risk_level} Risk)`;
  const healthyPct = Math.round(res.healthy_probability * 100);
  msgEl.textContent = `Model: ${res.model_name} • Healthy confidence: ${healthyPct}%`;
}

function setLoading(loading) {
  const btn = document.getElementById("scanTabBtn");
  const spinner = document.getElementById("scanSpinner");
  const text = document.getElementById("scanBtnText");
  btn.disabled = loading;
  spinner.classList.toggle("hidden", !loading);
  text.textContent = loading ? "Scanning..." : "Scan Website";
}

async function checkBackend() {
  const dot = document.getElementById("backendDot");
  const label = document.getElementById("backendStatusText");
  dot.className = "dot checking";
  label.textContent = "Checking";

  const health = await chrome.runtime.sendMessage({ type: "CHECK_HEALTH" });
  if (health?.online) {
    dot.className = "dot online";
    label.textContent = "Online";
  } else {
    dot.className = "dot offline";
    label.textContent = "Offline";
  }
}

function isHttpUrl(url) {
  try {
    const p = new URL(url);
    return p.protocol === "http:" || p.protocol === "https:";
  } catch {
    return false;
  }
}

async function initPopup() {
  const settings = await chrome.storage.local.get([
    "autoScanEnabled",
    "consentGranted",
    "theme",
    "websiteUrl"
  ]);
  applyTheme(settings.theme || "dark");

  const autoToggle = document.getElementById("autoScanToggle");
  autoToggle.checked = Boolean(settings.autoScanEnabled && settings.consentGranted);

  checkBackend();

  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  activeTab = tabs[0] || null;
  const tabUrlBox = document.getElementById("currentTabUrl");
  const scanBtn = document.getElementById("scanTabBtn");

  if (!activeTab || !activeTab.url) {
    tabUrlBox.textContent = "No active tab URL detected.";
    scanBtn.disabled = true;
    return;
  }

  tabUrlBox.textContent = activeTab.url;
  tabUrlBox.title = activeTab.url;

  if (!isHttpUrl(activeTab.url)) {
    scanBtn.disabled = true;
    document.getElementById("classificationText").textContent = "Browser Internal Page";
    document.getElementById("statusMessage").textContent = "Only http:// and https:// URLs are scanned.";
  } else {
    const state = await chrome.runtime.sendMessage({
      type: "GET_TAB_STATE",
      tabId: activeTab.id,
      url: activeTab.url
    });
    if (state?.cached) {
      renderScanState(state.cached);
    }
  }
}

document.getElementById("scanTabBtn").addEventListener("click", async () => {
  if (!activeTab?.id || !activeTab?.url) return;
  setLoading(true);
  try {
    const outcome = await chrome.runtime.sendMessage({
      type: "SCAN_TAB",
      tabId: activeTab.id,
      url: activeTab.url
    });
    renderScanState(outcome);
  } finally {
    setLoading(false);
  }
});

document.getElementById("manualScanForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("manualUrlInput");
  const url = input.value.trim();
  if (!url) return;
  const btn = document.getElementById("manualScanBtn");
  btn.disabled = true;
  btn.textContent = "...";
  try {
    const outcome = await chrome.runtime.sendMessage({ type: "SCAN_MANUAL_URL", url });
    renderScanState(outcome);
  } finally {
    btn.disabled = false;
    btn.textContent = "Check";
  }
});

document.getElementById("autoScanToggle").addEventListener("change", async (e) => {
  const checked = e.target.checked;
  const consentBox = document.getElementById("consentBox");
  const stored = await chrome.storage.local.get(["consentGranted"]);

  if (checked && !stored.consentGranted) {
    e.target.checked = false;
    consentBox.classList.remove("hidden");
    return;
  }
  consentBox.classList.add("hidden");
  await chrome.storage.local.set({ autoScanEnabled: checked });
});

document.getElementById("acceptConsentBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ consentGranted: true, autoScanEnabled: true });
  document.getElementById("autoScanToggle").checked = true;
  document.getElementById("consentBox").classList.add("hidden");
  if (activeTab?.id && isHttpUrl(activeTab.url)) {
    setLoading(true);
    const outcome = await chrome.runtime.sendMessage({
      type: "SCAN_TAB",
      tabId: activeTab.id,
      url: activeTab.url
    });
    renderScanState(outcome);
    setLoading(false);
  }
});

document.getElementById("declineConsentBtn").addEventListener("click", () => {
  document.getElementById("consentBox").classList.add("hidden");
  document.getElementById("autoScanToggle").checked = false;
});

document.getElementById("openHistoryBtn").addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("history.html") });
});

document.getElementById("openSettingsBtn").addEventListener("click", () => {
  chrome.tabs.create({ url: chrome.runtime.getURL("settings.html") });
});

document.getElementById("openWebsiteBtn").addEventListener("click", async () => {
  const { websiteUrl } = await chrome.storage.local.get(["websiteUrl"]);
  chrome.tabs.create({ url: websiteUrl || "http://localhost:5173" });
});

initPopup();
