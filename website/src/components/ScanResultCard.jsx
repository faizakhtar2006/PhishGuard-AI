import React from "react";
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, Trash2 } from "lucide-react";
import ProbabilityGauge from "./ProbabilityGauge";

function getRiskStyle(riskLevel) {
  if (riskLevel === "High") {
    return {
      badge: "bg-rose-500/15 text-rose-400 border-rose-500/40",
      border: "border-rose-500/40",
      icon: <ShieldAlert className="h-5 w-5 text-rose-400" />
    };
  }
  if (riskLevel === "Medium") {
    return {
      badge: "bg-amber-500/15 text-amber-400 border-amber-500/40",
      border: "border-amber-500/40",
      icon: <AlertTriangle className="h-5 w-5 text-amber-400" />
    };
  }
  return {
    badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
    border: "border-emerald-500/40",
    icon: <CheckCircle2 className="h-5 w-5 text-emerald-400" />
  };
}

export default function ScanResultCard({ result, scannedUrl, onClear, showDetails = true }) {
  if (!result) return null;

  const style = getRiskStyle(result.risk_level);
  const phishingPct = (result.phishing_probability * 100).toFixed(2);
  const healthyPct = (result.healthy_probability * 100).toFixed(2);

  return (
    <div className={`pg-glass rounded-2xl p-6 ${style.border}`}>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-5">
          <ProbabilityGauge
            probability={result.phishing_probability}
            riskLevel={result.risk_level}
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {style.icon}
              <h3 className="text-xl font-bold">{result.classification}</h3>
              <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${style.badge}`}>
                {result.risk_level} Risk
              </span>
            </div>
            {scannedUrl && (
              <p className="mt-1.5 max-w-xl break-all font-mono text-xs pg-muted">{scannedUrl}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              <span>
                Phishing Probability: <strong className="text-rose-400">{phishingPct}%</strong>
              </span>
              <span>
                Healthy Probability: <strong className="text-emerald-400">{healthyPct}%</strong>
              </span>
              <span className="pg-muted">
                Model: <strong className="text-cyan-400">{result.model_name}</strong>
              </span>
            </div>
          </div>
        </div>

        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-700/70 px-3 py-2 text-xs font-medium pg-muted transition hover:border-rose-400/50 hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Result
          </button>
        )}
      </div>

      {showDetails && result.analysis && (
        <div className="mt-6 grid gap-4 border-t border-slate-800/70 pt-5 md:grid-cols-2">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider pg-muted">
              Lexical URL Analysis (Text-Only)
            </h4>
            <dl className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div className="pg-subcard rounded-lg p-2.5">
                <dt className="pg-muted">Domain</dt>
                <dd className="mt-0.5 truncate font-mono font-semibold">{result.analysis.domain || "-"}</dd>
              </div>
              <div className="pg-subcard rounded-lg p-2.5">
                <dt className="pg-muted">HTTPS Input</dt>
                <dd className="mt-0.5 font-semibold">{result.analysis.has_https ? "Yes" : "No"}</dd>
              </div>
              <div className="pg-subcard rounded-lg p-2.5">
                <dt className="pg-muted">URL Length / Tokens</dt>
                <dd className="mt-0.5 font-semibold">
                  {result.analysis.url_length} chars / {result.analysis.token_count} tokens
                </dd>
              </div>
              <div className="pg-subcard rounded-lg p-2.5">
                <dt className="pg-muted">Subdomain Depth</dt>
                <dd className="mt-0.5 font-semibold">{result.analysis.subdomain_depth}</dd>
              </div>
            </dl>
            {result.analysis.stemmed_tokens_preview?.length > 0 && (
              <div className="mt-3">
                <span className="text-xs pg-muted">Stemmed Tokens Preview:</span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {result.analysis.stemmed_tokens_preview.map((tok, i) => (
                    <span
                      key={`${tok}-${i}`}
                      className="rounded-md border border-cyan-500/20 bg-cyan-500/10 px-2 py-0.5 font-mono text-[11px] text-cyan-300"
                    >
                      {tok}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider pg-muted">
              Security Recommendations
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs">
              {(result.recommendations || []).map((rec, idx) => (
                <li key={idx} className="pg-subcard flex items-start gap-2 rounded-lg p-2.5">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {!showDetails && result.recommendations?.length > 0 && (
        <div className="mt-4 border-t border-slate-800/70 pt-3">
          <p className="text-xs pg-muted">
            <strong className="text-cyan-400">Recommendation:</strong> {result.recommendations[0]}
          </p>
        </div>
      )}

      <p className="mt-4 text-[11px] pg-muted">
        {result.disclaimer} Scanned at {new Date(result.timestamp).toLocaleString()}.
      </p>
    </div>
  );
}
