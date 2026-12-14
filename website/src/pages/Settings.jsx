import React, { useState } from "react";
import { CheckCircle2, RefreshCw, ServerCrash, Trash2 } from "lucide-react";
import { checkBackendHealth } from "../services/api";

export default function Settings({
  settings,
  onSaveSettings,
  onClearHistory,
  backendStatus,
  onRefreshHealth
}) {
  const [formState, setFormState] = useState(settings);
  const [testing, setTesting] = useState(false);
  const [testMsg, setTestMsg] = useState("");
  const [savedMsg, setSavedMsg] = useState("");

  async function handleTestConnection() {
    setTesting(true);
    setTestMsg("");
    try {
      const health = await checkBackendHealth(formState.apiBaseUrl);
      setTestMsg(
        `Connected successfully. Model: ${health.model_name || "Active"} (v${health.version || "1.0.0"}).`
      );
      onRefreshHealth?.();
    } catch (err) {
      setTestMsg(`Connection failed: ${err.message}`);
    } finally {
      setTesting(false);
    }
  }

  function handleSave(e) {
    e.preventDefault();
    onSaveSettings(formState);
    setSavedMsg("Settings saved to browser storage.");
    onRefreshHealth?.();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold">Platform Settings</h1>
        <p className="text-sm pg-muted">
          Configure appearance, local history retention, privacy redaction, and Flask backend URL.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <section className="pg-glass rounded-2xl p-6">
          <h2 className="text-base font-bold">Appearance &amp; Theme</h2>
          <div className="mt-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium">Theme Mode</p>
              <p className="text-xs pg-muted">Switch between dark cybersecurity mode and light mode.</p>
            </div>
            <select
              value={formState.theme}
              onChange={(e) => {
                const next = { ...formState, theme: e.target.value };
                setFormState(next);
                onSaveSettings(next);
              }}
              className="pg-input rounded-xl px-3 py-2 text-sm"
            >
              <option value="dark">Dark Mode</option>
              <option value="light">Light Mode</option>
            </select>
          </div>
        </section>

        <section className="pg-glass rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold">Privacy &amp; Scan History</h2>
          <label className="flex items-center justify-between gap-4">
            <div>
              <span className="block text-sm font-medium">Save Scan History Locally</span>
              <span className="text-xs pg-muted">
                Keep scan records in localStorage on this device only.
              </span>
            </div>
            <input
              type="checkbox"
              checked={formState.saveHistory}
              onChange={(e) => setFormState({ ...formState, saveHistory: e.target.checked })}
              className="h-4 w-4 accent-cyan-500"
            />
          </label>

          <label className="flex items-center justify-between gap-4">
            <div>
              <span className="block text-sm font-medium">Redact Sensitive Query Parameters</span>
              <span className="text-xs pg-muted">
                Strip values of token, password, code, auth, and session parameters before API transmission.
              </span>
            </div>
            <input
              type="checkbox"
              checked={formState.stripSensitiveParams}
              onChange={(e) =>
                setFormState({ ...formState, stripSensitiveParams: e.target.checked })
              }
              className="h-4 w-4 accent-cyan-500"
            />
          </label>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                onClearHistory();
                setSavedMsg("Local scan history cleared.");
              }}
              className="pg-danger-btn inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Stored History
            </button>
          </div>
        </section>

        <section className="pg-glass rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Backend Connection &amp; Threshold</h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              {backendStatus === "online" ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span className="text-emerald-400">Backend Online</span>
                </>
              ) : (
                <>
                  <ServerCrash className="h-4 w-4 text-rose-400" />
                  <span className="text-rose-400">Backend Offline</span>
                </>
              )}
            </span>
          </div>

          <div>
            <label htmlFor="api-base-input" className="mb-1.5 block text-xs font-semibold pg-muted">
              Flask REST API Base URL
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="api-base-input"
                type="url"
                value={formState.apiBaseUrl}
                onChange={(e) => setFormState({ ...formState, apiBaseUrl: e.target.value })}
                className="pg-input flex-1 rounded-xl px-3.5 py-2.5 text-sm"
              />
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700/70 px-4 py-2.5 text-xs font-semibold"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${testing ? "animate-spin" : ""}`} />
                Test Connection
              </button>
            </div>
            {testMsg && <p className="pg-accent-text mt-2 text-xs font-medium">{testMsg}</p>}
          </div>

          <div>
            <label htmlFor="threshold-range" className="mb-1 block text-xs font-semibold pg-muted">
              Classification Threshold: {Number(formState.threshold).toFixed(2)}
            </label>
            <input
              id="threshold-range"
              type="range"
              min="0.1"
              max="0.9"
              step="0.05"
              value={formState.threshold}
              onChange={(e) => setFormState({ ...formState, threshold: Number(e.target.value) })}
              className="w-full accent-cyan-500"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Save Settings
            </button>
            {savedMsg && <span className="text-xs text-emerald-400">{savedMsg}</span>}
          </div>
        </section>
      </form>
    </div>
  );
}
