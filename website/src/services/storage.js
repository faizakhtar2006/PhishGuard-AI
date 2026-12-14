const HISTORY_KEY = "phishguard_scan_history_v1";
const SETTINGS_KEY = "phishguard_settings_v1";
const MAX_HISTORY_ENTRIES = 500;

export const DEFAULT_SETTINGS = {
  theme: "dark",
  saveHistory: true,
  stripSensitiveParams: true,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000",
  threshold: 0.5
};

export function getSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(nextSettings) {
  const merged = { ...DEFAULT_SETTINGS, ...nextSettings };
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
  applyThemeToDocument(merged.theme);
  return merged;
}

export function applyThemeToDocument(theme) {
  const root = document.documentElement;
  if (theme === "light") {
    root.classList.add("light");
  } else {
    root.classList.remove("light");
  }
}

export function getScanHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addScanToHistory(scannedUrl, prediction) {
  const settings = getSettings();
  if (!settings.saveHistory) return getScanHistory();

  const existing = getScanHistory();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    url: scannedUrl,
    classification: prediction.classification,
    phishing_probability: prediction.phishing_probability,
    healthy_probability: prediction.healthy_probability,
    risk_level: prediction.risk_level,
    model_name: prediction.model_name,
    timestamp: prediction.timestamp || new Date().toISOString()
  };
  const next = [entry, ...existing].slice(0, MAX_HISTORY_ENTRIES);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  return next;
}

export function clearScanHistory() {
  localStorage.removeItem(HISTORY_KEY);
  return [];
}

export function computeDashboardStats(history) {
  const total = history.length;
  const healthy = history.filter((item) => item.classification === "Healthy").length;
  const phishing = history.filter((item) => item.classification === "Phishing").length;
  const phishingRate = total > 0 ? Number(((phishing / total) * 100).toFixed(1)) : 0;

  const dayMap = new Map();
  for (const item of history) {
    const dateKey = item.timestamp ? new Date(item.timestamp).toISOString().slice(0, 10) : "Unknown";
    if (!dayMap.has(dateKey)) {
      dayMap.set(dateKey, { date: dateKey, healthy: 0, phishing: 0, total: 0 });
    }
    const row = dayMap.get(dateKey);
    row.total += 1;
    if (item.classification === "Phishing") row.phishing += 1;
    else row.healthy += 1;
  }

  const dailyActivity = Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
  return { total, healthy, phishing, phishingRate, dailyActivity };
}
