/**
 * PhishGuard AI - Manifest V3 Background Service Worker
 *
 * Responsibilities:
 * - Manage user settings & consent defaults in chrome.storage.local
 * - Scan URLs against the shared Flask ML backend without visiting target sites
 * - Prevent stale predictions across tab switches via tab-specific session cache
 * - Update extension badge (Green / Yellow / Red / Grey)
 * - Trigger notifications and optional warning interstitial for high-risk detections
 */

const DEFAULT_SETTINGS = {
  apiEndpoint: "http://127.0.0.1:5000",
  websiteUrl: "http://localhost:5173",
  autoScanEnabled: false,
  consentGranted: false,
  notificationsEnabled: true,
  interstitialEnabled: true,
  historyEnabled: true,
  stripSensitiveParams: true,
  threshold: 0.5,
  theme: "dark"
};

const SENSITIVE_PARAMS = new Set([
  "token", "access_token", "id_token", "refresh_token", "auth", "authorization",
  "session", "sessionid", "sid", "password", "passwd", "pass", "pwd", "secret",
  "api_key", "apikey", "key", "code", "otp", "pin", "signature", "sig", "jwt"
]);

const MAX_HISTORY_ITEMS = 500;
const tabScanCache = new Map();
const dismissedUrls = new Set();

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  const merged = { ...DEFAULT_SETTINGS, ...existing };
  await chrome.storage.local.set(merged);
  await setGreyBadge();
});

function isScannableHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function minimizeUrlForTransmission(rawUrl, stripSensitive) {
  try {
    const parsed = new URL(rawUrl);
    parsed.hash = "";
    if (stripSensitive && parsed.search) {
      const nextParams = new URLSearchParams();
      for (const [k, v] of parsed.searchParams.entries()) {
        nextParams.append(k, SENSITIVE_PARAMS.has(k.toLowerCase()) ? "" : v);
      }
      parsed.search = nextParams.toString();
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

async function getSettings() {
  const stored = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
  return { ...DEFAULT_SETTINGS, ...stored };
}

async function setBadgeForResult(tabId, result) {
  if (!result || result.unavailable) {
    await setGreyBadge(tabId);
    return;
  }
  const risk = result.risk_level;
  let text = "OK";
  let color = "#10b981";
  if (risk === "High") {
    text = "RISK";
    color = "#ef4444";
  } else if (risk === "Medium") {
    text = "!";
    color = "#f59e0b";
  }
  await chrome.action.setBadgeText({ tabId, text });
  await chrome.action.setBadgeBackgroundColor({ tabId, color });
}

async function setGreyBadge(tabId) {
  const params = tabId !== undefined ? { tabId, text: "--" } : { text: "--" };
  const colorParams = tabId !== undefined ? { tabId, color: "#64748b" } : { color: "#64748b" };
  await chrome.action.setBadgeText(params);
  await chrome.action.setBadgeBackgroundColor(colorParams);
}

async function saveHistoryItem(url, result, source) {
  const settings = await getSettings();
  if (!settings.historyEnabled) return;
  const data = await chrome.storage.local.get(["scanHistory"]);
  const list = Array.isArray(data.scanHistory) ? data.scanHistory : [];
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    url: minimizeUrlForTransmission(url, true),
    classification: result.classification,
    phishing_probability: result.phishing_probability,
    healthy_probability: result.healthy_probability,
    risk_level: result.risk_level,
    model_name: result.model_name,
    timestamp: result.timestamp || new Date().toISOString(),
    source
  };
  const updated = [entry, ...list].slice(0, MAX_HISTORY_ITEMS);
  await chrome.storage.local.set({ scanHistory: updated });
}

async function checkBackendHealth(apiEndpoint) {
  const base = (apiEndpoint || DEFAULT_SETTINGS.apiEndpoint).replace(/\/+$/, "");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetch(`${base}/health`, { method: "GET", signal: controller.signal });
    if (!resp.ok) {
      return { online: false, error: `HTTP ${resp.status}` };
    }
    const data = await resp.json();
    return { online: Boolean(data.model_loaded), data };
  } catch (err) {
    return { online: false, error: err?.message || "Connection failed" };
  } finally {
    clearTimeout(timeout);
  }
}

async function scanUrlWithBackend(rawUrl, options = {}) {
  const settings = await getSettings();
  const base = (settings.apiEndpoint || DEFAULT_SETTINGS.apiEndpoint).replace(/\/+$/, "");
  const cleanUrl = minimizeUrlForTransmission(rawUrl, settings.stripSensitiveParams);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const resp = await fetch(`${base}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: cleanUrl,
        threshold: Number(settings.threshold || 0.5)
      }),
      signal: controller.signal
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(data.error || `Backend returned HTTP ${resp.status}`);
    }
    if (!options.skipHistory) {
      await saveHistoryItem(cleanUrl, data, options.source || "manual");
    }
    return { ok: true, result: data, scannedUrl: rawUrl };
  } catch (err) {
    return {
      ok: false,
      unavailable: true,
      error: err?.message || "Backend unavailable",
      scannedUrl: rawUrl
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function handleTabScan(tabId, rawUrl, source = "auto") {
  if (!isScannableHttpUrl(rawUrl)) {
    tabScanCache.delete(tabId);
    await setGreyBadge(tabId);
    return null;
  }

  // Clear stale prediction for this tab if URL changed
  const prev = tabScanCache.get(tabId);
  if (prev && prev.url !== rawUrl) {
    tabScanCache.delete(tabId);
    await setGreyBadge(tabId);
  }

  const outcome = await scanUrlWithBackend(rawUrl, { source });

  // Verify the tab still exists and still points to the scanned URL (prevent stale race conditions)
  let currentTab;
  try {
    currentTab = await chrome.tabs.get(tabId);
  } catch {
    return null;
  }
  if (!currentTab || currentTab.url !== rawUrl) {
    return null;
  }

  if (!outcome.ok) {
    const errPayload = { url: rawUrl, unavailable: true, error: outcome.error, timestamp: new Date().toISOString() };
    tabScanCache.set(tabId, errPayload);
    await setGreyBadge(tabId);
    return errPayload;
  }

  const cached = { url: rawUrl, result: outcome.result, timestamp: outcome.result.timestamp };
  tabScanCache.set(tabId, cached);
  await setBadgeForResult(tabId, outcome.result);

  const settings = await getSettings();
  const isSuspicious = outcome.result.classification === "Phishing" || outcome.result.risk_level === "High";

  if (isSuspicious && !dismissedUrls.has(rawUrl)) {
    if (settings.notificationsEnabled) {
      const pct = Math.round(outcome.result.phishing_probability * 100);
      chrome.notifications.create(`phish-${tabId}-${Date.now()}`, {
        type: "basic",
        iconUrl: "icons/icon128.png",
        title: "PhishGuard AI Warning",
        message: `Suspicious URL detected (${pct}% phishing risk). Verify before entering credentials.`
      });
    }

    if (source === "auto" && settings.interstitialEnabled) {
      const warningPageUrl = chrome.runtime.getURL(
        `warning.html?url=${encodeURIComponent(rawUrl)}&prob=${encodeURIComponent(
          outcome.result.phishing_probability
        )}&risk=${encodeURIComponent(outcome.result.risk_level)}&tabId=${tabId}`
      );
      await chrome.tabs.update(tabId, { url: warningPageUrl });
    }
  }

  return cached;
}

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    const prev = tabScanCache.get(tabId);
    if (!prev || prev.url !== changeInfo.url) {
      tabScanCache.delete(tabId);
      await setGreyBadge(tabId);
    }
  }

  if (changeInfo.status === "complete" && tab?.url) {
    if (tab.url.startsWith(chrome.runtime.getURL("warning.html"))) {
      return;
    }
    const settings = await getSettings();
    if (settings.autoScanEnabled && settings.consentGranted && isScannableHttpUrl(tab.url)) {
      await handleTabScan(tabId, tab.url, "auto");
    } else if (!isScannableHttpUrl(tab.url)) {
      await setGreyBadge(tabId);
    }
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    const cached = tabScanCache.get(tabId);
    if (cached && cached.url === tab.url) {
      await setBadgeForResult(tabId, cached.unavailable ? { unavailable: true } : cached.result);
    } else {
      tabScanCache.delete(tabId);
      await setGreyBadge(tabId);
    }
  } catch {
    await setGreyBadge(tabId);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  tabScanCache.delete(tabId);
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    switch (message?.type) {
      case "GET_TAB_STATE": {
        const { tabId, url } = message;
        const cached = tabScanCache.get(tabId);
        if (cached && cached.url === url) {
          sendResponse({ cached });
        } else {
          sendResponse({ cached: null });
        }
        break;
      }
      case "SCAN_TAB": {
        const res = await handleTabScan(message.tabId, message.url, "manual");
        sendResponse(res);
        break;
      }
      case "SCAN_MANUAL_URL": {
        const res = await scanUrlWithBackend(message.url, { source: "manual_popup" });
        sendResponse(res);
        break;
      }
      case "CHECK_HEALTH": {
        const settings = await getSettings();
        const health = await checkBackendHealth(message.apiEndpoint || settings.apiEndpoint);
        sendResponse(health);
        break;
      }
      case "DISMISS_WARNING_URL": {
        if (message.url) {
          dismissedUrls.add(message.url);
        }
        sendResponse({ ok: true });
        break;
      }
      default:
        sendResponse({ error: "Unknown message type" });
    }
  })();
  return true;
});
