import { getSettings } from "./storage";

const DEFAULT_API_URL = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5000";

const SENSITIVE_PARAMS = new Set([
  "token",
  "access_token",
  "id_token",
  "refresh_token",
  "auth",
  "authorization",
  "session",
  "sessionid",
  "sid",
  "password",
  "passwd",
  "pass",
  "pwd",
  "secret",
  "api_key",
  "apikey",
  "key",
  "code",
  "otp",
  "pin",
  "signature",
  "sig",
  "jwt"
]);

export function getConfiguredApiBase() {
  const settings = getSettings();
  return (settings.apiBaseUrl || DEFAULT_API_URL).replace(/\/+$/, "");
}

export function sanitizeUrlForTransmission(rawUrl, stripSensitive = true) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed || !stripSensitive || !trimmed.includes("?")) {
    return trimmed;
  }
  try {
    const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed);
    const parsed = new URL(hasScheme ? trimmed : `https://${trimmed}`);
    if (!parsed.search) return trimmed;
    const next = new URLSearchParams();
    for (const [k, v] of parsed.searchParams.entries()) {
      next.append(k, SENSITIVE_PARAMS.has(k.toLowerCase()) ? "" : v);
    }
    parsed.search = next.toString();
    return hasScheme ? parsed.toString() : parsed.toString().replace(/^https:\/\//, "");
  } catch {
    return trimmed;
  }
}

async function fetchJson(url, options = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(payload.error || `Request failed with HTTP ${response.status}`);
    }
    return payload;
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error("Backend request timed out. Check if the Flask server is running.");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkBackendHealth(customBaseUrl) {
  const base = (customBaseUrl || getConfiguredApiBase()).replace(/\/+$/, "");
  return fetchJson(`${base}/health`, { method: "GET" }, 5000);
}

export async function fetchModelInfo(customBaseUrl) {
  const base = (customBaseUrl || getConfiguredApiBase()).replace(/\/+$/, "");
  return fetchJson(`${base}/model-info`, { method: "GET" }, 6000);
}

export async function predictUrl(rawUrl) {
  const settings = getSettings();
  const base = getConfiguredApiBase();
  const urlToSend = sanitizeUrlForTransmission(rawUrl, settings.stripSensitiveParams);
  return fetchJson(
    `${base}/predict`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: urlToSend,
        threshold: Number(settings.threshold || 0.5)
      })
    },
    8000
  );
}
