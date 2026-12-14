import React from "react";
import { Bell, CheckCircle2, Download, Puzzle, ShieldAlert, Sliders } from "lucide-react";

const EXTENSION_FEATURES = [
  {
    icon: Puzzle,
    title: "One-Click Tab Scanning",
    desc: "Inspects the active browser tab URL with a live circular phishing probability gauge."
  },
  {
    icon: ShieldAlert,
    title: "Dynamic Risk Badges",
    desc: "Green (Low), Yellow (Medium), Red (High), and Grey (Not Scanned / Backend Unavailable)."
  },
  {
    icon: Bell,
    title: "Real-Time Warnings & Interstitial",
    desc: "Optional desktop notifications and warning screen with leave or dismiss options."
  },
  {
    icon: Sliders,
    title: "Consent-First Privacy Controls",
    desc: "Automatic scanning requires explicit user consent and redacts sensitive query values."
  }
];

export default function Extension() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <section className="pg-glass rounded-3xl p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
              Google Chrome Manifest V3
            </span>
            <h1 className="mt-4 text-3xl font-extrabold">PhishGuard AI Chrome Extension</h1>
            <p className="mt-3 text-sm pg-muted">
              Bring the exact same Flask ML phishing detection engine directly into your browser
              toolbar with tab-isolated predictions, dynamic risk badges, and local history.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="/phishguard-ai-extension.zip"
                download="phishguard-ai-extension.zip"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20"
              >
                <Download className="h-4 w-4" />
                Download Extension ZIP
              </a>
              <span className="inline-flex items-center rounded-xl border border-slate-700/70 px-4 py-3 text-xs pg-muted">
                Chrome Web Store listing will be linked here after publication.
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {EXTENSION_FEATURES.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="pg-glass rounded-2xl p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold">{item.title}</h2>
              <p className="mt-2 text-sm pg-muted">{item.desc}</p>
            </div>
          );
        })}
      </section>

      <section className="pg-glass rounded-2xl p-6">
        <h2 className="text-xl font-bold">Extension Preview Screenshots</h2>
        <p className="mt-1 text-sm pg-muted">
          Popup scanner interface, local history manager, and privacy settings page.
        </p>
        <div className="mt-5 grid gap-5 md:grid-cols-3">
          <div className="pg-subcard rounded-xl p-3">
            <img
              src="/screenshots/extension-popup.png"
              alt="PhishGuard AI extension popup"
              className="w-full rounded-lg object-contain"
            />
            <p className="mt-2 text-center text-xs pg-muted">Extension Popup &amp; Probability Gauge</p>
          </div>
          <div className="pg-subcard rounded-xl p-3">
            <img
              src="/screenshots/extension-settings.png"
              alt="PhishGuard AI extension settings"
              className="w-full rounded-lg object-contain"
            />
            <p className="mt-2 text-center text-xs pg-muted">Privacy &amp; Auto-Scan Settings</p>
          </div>
          <div className="pg-subcard rounded-xl p-3">
            <img
              src="/screenshots/extension-warning.png"
              alt="PhishGuard AI warning interstitial"
              className="w-full rounded-lg object-contain"
            />
            <p className="mt-2 text-center text-xs pg-muted">Phishing Warning Interstitial</p>
          </div>
        </div>
      </section>

      <section className="pg-glass rounded-2xl p-6">
        <h2 className="text-xl font-bold">Developer Mode Installation Instructions</h2>
        <ol className="mt-4 space-y-2.5 text-sm pg-muted">
          {[
            "Download and unzip phishguard-ai-extension.zip (or use the extension/ folder directly).",
            "Open Google Chrome and navigate to chrome://extensions.",
            "Enable Developer mode using the toggle in the top-right corner.",
            "Click Load unpacked and select the extracted extension directory containing manifest.json.",
            "Pin PhishGuard AI to your toolbar, open Settings to verify the Flask API endpoint, and start scanning."
          ].map((step, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
