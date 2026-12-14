import React, { useState } from "react";
import { ClipboardPaste, Loader2, Shield, Sparkles } from "lucide-react";
import ScanResultCard from "../components/ScanResultCard";
import { predictUrl } from "../services/api";
import { addScanToHistory } from "../services/storage";

const SAMPLE_URLS = [
  {
    label: "Healthy Sample",
    url: "https://www.wikipedia.org/wiki/Transport_Layer_Security"
  },
  {
    label: "Synthetic Phishing Sample",
    url: "http://secure-login-paypal-verify-account.example-security-check.com/webscr/update"
  }
];

export default function Scanner({ onHistoryUpdate }) {
  const [urlInput, setUrlInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [scannedUrl, setScannedUrl] = useState("");

  async function runScan(targetUrl) {
    const trimmed = String(targetUrl || "").trim();
    if (!trimmed) {
      setError("Please enter or paste a URL first.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const prediction = await predictUrl(trimmed);
      setResult(prediction);
      setScannedUrl(trimmed);
      addScanToHistory(trimmed, prediction);
      onHistoryUpdate?.();
    } catch (err) {
      setResult(null);
      setError(err.message || "Prediction request failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handlePasteClipboard() {
    setError("");
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrlInput(text.trim());
      } else {
        setError("Clipboard is empty.");
      }
    } catch {
      setError("Clipboard permission denied by browser. Please paste manually with Ctrl+V.");
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="pg-glass rounded-3xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
            <Shield className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Deep URL Scanner</h1>
            <p className="text-sm pg-muted">
              Submit any URL for real-time lexical NLP tokenization and ML phishing scoring.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runScan(urlInput);
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <label htmlFor="scanner-url-input" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider pg-muted">
              Target URL
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                id="scanner-url-input"
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://account-verification.example.com/login"
                className="pg-input flex-1 rounded-xl px-4 py-3 text-sm outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                onClick={handlePasteClipboard}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700/70 px-4 py-3 text-sm font-medium transition hover:border-cyan-400/50"
              >
                <ClipboardPaste className="h-4 w-4 text-cyan-400" />
                Paste from Clipboard
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:opacity-95 disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Analyze URL
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="pg-muted">Quick test inputs (synthetic/safe):</span>
            {SAMPLE_URLS.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => {
                  setUrlInput(sample.url);
                  runScan(sample.url);
                }}
                className="rounded-lg border border-slate-700/70 px-2.5 py-1 pg-muted transition hover:border-cyan-400/50 hover:text-cyan-300"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </form>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}
      </div>

      {loading && (
        <div className="pg-glass mt-6 flex items-center justify-center gap-3 rounded-2xl p-8 text-sm pg-muted">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-400" />
          Tokenizing URL segments, applying Snowball stemming, and scoring with Flask ML API...
        </div>
      )}

      {!loading && result && (
        <div className="mt-6">
          <ScanResultCard
            result={result}
            scannedUrl={scannedUrl}
            onClear={() => {
              setResult(null);
              setScannedUrl("");
              setError("");
            }}
            showDetails={true}
          />
        </div>
      )}
    </div>
  );
}
