import React from "react";
import { Layers, ShieldCheck } from "lucide-react";

const STACK = [
  { group: "Machine Learning", items: "Python, Pandas, NumPy, NLTK, Scikit-learn, CountVectorizer, Logistic Regression, Multinomial Naive Bayes, Matplotlib, Seaborn" },
  { group: "Backend API", items: "Flask, Flask-CORS, Flask-Limiter, Gunicorn, REST JSON API" },
  { group: "Frontend Website", items: "React, Vite, Tailwind CSS, React Router, Lucide Icons, Recharts" },
  { group: "Chrome Extension", items: "Manifest V3, HTML5, CSS3, JavaScript, Chrome Tabs / Storage / Notifications APIs" }
];

export default function About() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <section className="pg-glass rounded-3xl p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">About PhishGuard AI</h1>
            <p className="text-sm pg-muted">Full-stack Machine Learning &amp; NLP Phishing Detection Platform</p>
          </div>
        </div>
        <p className="mt-5 text-sm leading-relaxed pg-muted">
          PhishGuard AI is an integrated cybersecurity platform combining a trained Scikit-learn
          classification pipeline, a hardened Flask REST API, a multi-page React web dashboard, and
          a Manifest V3 Chrome extension to evaluate phishing URL risk in real time.
        </p>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="pg-glass rounded-2xl p-6">
          <h2 className="text-lg font-bold">Problem Statement</h2>
          <p className="mt-3 text-sm pg-muted">
            Phishing attacks continue to deceive users through deceptive lookalike domains, nested
            subdomains, and urgent credential-harvesting paths. Traditional blocklists struggle with
            newly registered URLs, creating a need for fast lexical ML screening before users enter
            sensitive data.
          </p>
        </div>

        <div className="pg-glass rounded-2xl p-6">
          <h2 className="text-lg font-bold">Objectives</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm pg-muted">
            <li>Eliminate train/test data leakage via proper split-before-vectorization.</li>
            <li>Serve consistent predictions across both website and Chrome extension clients.</li>
            <li>Protect user privacy by never fetching target URLs or logging submitted links.</li>
            <li>Present probabilistic risk clearly with transparent model evaluation metrics.</li>
          </ul>
        </div>
      </section>

      <section className="pg-glass rounded-2xl p-6">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-cyan-400" />
          <h2 className="text-lg font-bold">Technology Stack</h2>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {STACK.map((row) => (
            <div key={row.group} className="pg-subcard rounded-xl p-4">
              <h3 className="text-sm font-semibold text-cyan-400">{row.group}</h3>
              <p className="mt-1.5 text-xs pg-muted">{row.items}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="pg-glass rounded-2xl p-6">
          <h2 className="text-lg font-bold">Project Limitations</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm pg-muted">
            <li>Lexical URL analysis does not inspect DOM HTML content, TLS certificates, or WHOIS age.</li>
            <li>Compromised legitimate websites or short-URL redirects may be classified as Healthy.</li>
            <li>Automatic Chrome scanning inspects tabs on navigation updates and cannot guarantee blocking every page prior to load.</li>
          </ul>
        </div>

        <div className="pg-glass rounded-2xl p-6">
          <h2 className="text-lg font-bold">Future Improvements</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm pg-muted">
            <li>Character n-gram TF-IDF features and structural domain entropy scoring.</li>
            <li>Optional local WebAssembly / ONNX inference fallback when offline.</li>
            <li>Threat intelligence feed enrichment (e.g., OpenPhish / PhishTank opt-in lookup).</li>
          </ul>
        </div>
      </section>
    </div>
  );
}
