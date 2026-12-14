import React from "react";
import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-cyan-500/15 bg-slate-950/90 text-slate-200">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-3">
          <div>
            <h3 className="text-base font-bold text-cyan-400">PhishGuard AI</h3>
            <p className="mt-2 text-sm pg-muted">
              Machine learning and NLP phishing URL detection across web and Chrome extension
              clients backed by a unified Flask REST API.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider pg-muted">Platform</h4>
            <ul className="mt-2 space-y-1.5 text-sm">
              <li><Link to="/scanner" className="hover:text-cyan-400">URL Scanner</Link></li>
              <li><Link to="/dashboard" className="hover:text-cyan-400">Analytics Dashboard</Link></li>
              <li><Link to="/ml-engine" className="hover:text-cyan-400">Machine Learning Pipeline</Link></li>
              <li><Link to="/extension" className="hover:text-cyan-400">Chrome Extension</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider pg-muted">Security Notice</h4>
            <div className="mt-2 flex items-start gap-2 text-xs pg-muted">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <p>
                Predictions are statistical probability estimates based solely on lexical URL
                patterns. A Healthy classification does not guarantee website safety. Submitted
                URLs are never visited or fetched by the backend.
              </p>
            </div>
          </div>
        </div>
        <div className="mt-8 border-t border-slate-800/80 pt-5 text-center text-xs pg-muted">
          PhishGuard AI • Built with Scikit-learn, NLTK, Flask, React, Tailwind CSS, and Manifest V3.
        </div>
      </div>
    </footer>
  );
}
