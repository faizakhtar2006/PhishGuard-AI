import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  Download,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  Zap
} from "lucide-react";
import ScanResultCard from "../components/ScanResultCard";
import { predictUrl } from "../services/api";
import { addScanToHistory } from "../services/storage";

const FEATURES = [
  {
    icon: Cpu,
    title: "Leak-Free ML + NLP Engine",
    desc: "RegexpTokenizer, SnowballStemmer, CountVectorizer, and Logistic Regression trained on 500,475 deduplicated URLs."
  },
  {
    icon: Lock,
    title: "Privacy-First Text Analysis",
    desc: "Submitted URLs are never visited, resolved, or logged on the server. Sensitive query tokens can be redacted client-side."
  },
  {
    icon: Zap,
    title: "Shared Backend Architecture",
    desc: "Both this React web app and the Manifest V3 Chrome extension share the exact same Flask REST API and threshold contract."
  },
  {
    icon: ShieldCheck,
    title: "Real-Time Extension Alerts",
    desc: "Color-coded Green, Yellow, Red, and Grey risk badges plus optional notifications and warning interstitials."
  }
];

const HOW_IT_WORKS = [
  { step: "01", title: "Normalize URL", desc: "Trim, lowercase, strip scheme/www/fragments, and redact sensitive query values." },
  { step: "02", title: "Tokenize & Stem", desc: "Extract alphabetic segments with RegexpTokenizer and stem with SnowballStemmer." },
  { step: "03", title: "Vectorize Features", desc: "Transform tokens into sparse term counts using the training-fitted CountVectorizer." },
  { step: "04", title: "Score & Classify", desc: "Logistic Regression outputs phishing probability via the sigmoid function and risk tier." }
];

const FAQS = [
  {
    q: "Does PhishGuard AI visit or download the URL I submit?",
    a: "No. PhishGuard AI performs lexical URL analysis strictly on the URL string itself. Neither the backend nor the scanner opens, fetches, or executes the target webpage."
  },
  {
    q: "Does a Healthy result guarantee a website is 100% safe?",
    a: "No. A Healthy prediction means the URL's lexical pattern matches legitimate URLs in our training dataset with higher probability. Compromised legitimate domains or zero-day phishing links can still pose risks."
  },
  {
    q: "Does the Chrome Extension send my browsing history automatically?",
    a: "No. Automatic scanning is disabled by default and requires explicit user consent before transmitting visited URLs to the configured API. Scan history is stored locally in your browser."
  },
  {
    q: "What happens if the Flask backend is offline?",
    a: "Both the website and Chrome extension display an Unavailable/Offline status (grey badge) and never falsely mark an unscanned URL as Healthy."
  }
];

export default function Home({ onHistoryUpdate }) {
  const [urlInput, setUrlInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [scannedUrl, setScannedUrl] = useState("");
  const [openFaq, setOpenFaq] = useState(0);

  async function handleScan(e) {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setError("Please enter a URL to scan.");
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
      setError(err.message || "Unable to reach the ML backend.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <section className="pg-glass relative overflow-hidden rounded-3xl px-6 py-12 sm:px-12 sm:py-16">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            Real-Time ML &amp; NLP Cybersecurity Defense
          </div>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Detect Phishing <span className="pg-gradient-text">Before You Click.</span>
          </h1>
          <p className="mt-4 text-base pg-muted sm:text-lg">
            Analyze suspicious links instantly using Natural Language Processing and Machine
            Learning without ever visiting the target site.
          </p>

          <form onSubmit={handleScan} className="mt-8 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 pg-muted" />
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Enter URL to scan (e.g. https://example.com/login)"
                aria-label="URL to scan"
                className="pg-input w-full rounded-xl py-3.5 pr-4 pl-11 text-sm outline-none focus:border-cyan-400"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/25 transition hover:opacity-95 disabled:opacity-60"
            >
              {loading ? "Scanning..." : "Scan URL"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {error && (
            <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-left text-sm text-rose-300">
              {error}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs">
            <Link
              to="/extension"
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
            >
              <Download className="h-4 w-4" />
              Install Chrome Extension
            </Link>
            <Link
              to="/scanner"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700/70 px-4 py-2 font-semibold pg-muted transition hover:text-white"
            >
              Open Full URL Scanner
            </Link>
          </div>
        </div>

        {result && (
          <div className="mx-auto mt-8 max-w-4xl">
            <ScanResultCard
              result={result}
              scannedUrl={scannedUrl}
              onClear={() => setResult(null)}
              showDetails={false}
            />
          </div>
        )}
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-bold">Core Security Capabilities</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="pg-glass rounded-2xl p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold">{feat.title}</h3>
                <p className="mt-2 text-sm pg-muted">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-bold">How PhishGuard AI Works</h2>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="pg-glass rounded-2xl p-5">
              <span className="font-mono text-xs font-bold text-cyan-400">STEP {item.step}</span>
              <h3 className="mt-2 text-base font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm pg-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
        <div className="mt-6 space-y-3">
          {FAQS.map((faq, idx) => (
            <div key={faq.q} className="pg-glass rounded-2xl">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${openFaq === idx ? "rotate-180" : ""}`}
                />
              </button>
              {openFaq === idx && (
                <div className="border-t border-slate-800/70 px-5 py-3.5 text-sm pg-muted">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
