const KEYS = [
  "apiEndpoint",
  "websiteUrl",
  "autoScanEnabled",
  "consentGranted",
  "notificationsEnabled",
  "interstitialEnabled",
  "historyEnabled",
  "stripSensitiveParams",
  "threshold",
  "theme"
];

function applyTheme(theme) {
  document.body.classList.toggle("light-theme", theme === "light");
}

async function loadSettings() {
  const s = await chrome.storage.local.get(KEYS);
  document.getElementById("autoScanEnabled").checked = Boolean(s.autoScanEnabled && s.consentGranted);
  document.getElementById("notificationsEnabled").checked = s.notificationsEnabled !== false;
  document.getElementById("interstitialEnabled").checked = s.interstitialEnabled !== false;
  document.getElementById("historyEnabled").checked = s.historyEnabled !== false;
  document.getElementById("stripSensitiveParams").checked = s.stripSensitiveParams !== false;
  document.getElementById("apiEndpoint").value = s.apiEndpoint || "http://127.0.0.1:5000";
  document.getElementById("websiteUrl").value = s.websiteUrl || "http://localhost:5173";
  document.getElementById("thresholdInput").value = s.threshold ?? 0.5;
  document.getElementById("themeSelect").value = s.theme || "dark";
  applyTheme(s.theme || "dark");
}

document.getElementById("autoScanEnabled").addEventListener("change", async (e) => {
  const { consentGranted } = await chrome.storage.local.get(["consentGranted"]);
  if (e.target.checked && !consentGranted) {
    e.target.checked = false;
    document.getElementById("settingsConsentBox").classList.remove("hidden");
  } else {
    document.getElementById("settingsConsentBox").classList.add("hidden");
  }
});

document.getElementById("confirmConsentBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ consentGranted: true, autoScanEnabled: true });
  document.getElementById("autoScanEnabled").checked = true;
  document.getElementById("settingsConsentBox").classList.add("hidden");
});

document.getElementById("cancelConsentBtn").addEventListener("click", () => {
  document.getElementById("settingsConsentBox").classList.add("hidden");
});

document.getElementById("themeSelect").addEventListener("change", (e) => {
  applyTheme(e.target.value);
});

document.getElementById("testConnectionBtn").addEventListener("click", async () => {
  const msgEl = document.getElementById("connectionStatusMsg");
  const apiEndpoint = document.getElementById("apiEndpoint").value.trim();
  msgEl.textContent = "Testing connection...";
  const res = await chrome.runtime.sendMessage({ type: "CHECK_HEALTH", apiEndpoint });
  if (res?.online) {
    msgEl.textContent = `Connected! Active model: ${res.data?.model_name || "Ready"}`;
  } else {
    msgEl.textContent = `Connection failed: ${res?.error || "Backend offline"}`;
  }
});

document.getElementById("saveSettingsBtn").addEventListener("click", async () => {
  const threshold = Math.min(0.9, Math.max(0.1, Number(document.getElementById("thresholdInput").value || 0.5)));
  const { consentGranted } = await chrome.storage.local.get(["consentGranted"]);
  const autoScanRequested = document.getElementById("autoScanEnabled").checked;

  await chrome.storage.local.set({
    apiEndpoint: document.getElementById("apiEndpoint").value.trim() || "http://127.0.0.1:5000",
    websiteUrl: document.getElementById("websiteUrl").value.trim() || "http://localhost:5173",
    autoScanEnabled: Boolean(autoScanRequested && consentGranted),
    notificationsEnabled: document.getElementById("notificationsEnabled").checked,
    interstitialEnabled: document.getElementById("interstitialEnabled").checked,
    historyEnabled: document.getElementById("historyEnabled").checked,
    stripSensitiveParams: document.getElementById("stripSensitiveParams").checked,
    threshold,
    theme: document.getElementById("themeSelect").value
  });
  document.getElementById("saveMessage").textContent = "Settings saved locally.";
});

document.getElementById("revokeConsentBtn").addEventListener("click", async () => {
  await chrome.storage.local.set({ consentGranted: false, autoScanEnabled: false });
  document.getElementById("autoScanEnabled").checked = false;
  document.getElementById("saveMessage").textContent = "Automatic scanning consent revoked.";
});

loadSettings();
