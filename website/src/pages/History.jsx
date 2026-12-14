import React, { useMemo, useState } from "react";
import { Download, Search, Trash2 } from "lucide-react";

export default function History({ history, onClearHistory }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return history.filter((item) => {
      const matchesClass = filter === "all" || item.classification === filter;
      const matchesQuery = !q || String(item.url || "").toLowerCase().includes(q);
      return matchesClass && matchesQuery;
    });
  }, [history, query, filter]);

  function exportCsv() {
    const headers = ["URL", "Classification", "Phishing Probability", "Risk Level", "Model", "Timestamp"];
    const rows = filtered.map((item) => [
      `"${String(item.url || "").replace(/"/g, '""')}"`,
      item.classification,
      item.phishing_probability,
      item.risk_level,
      item.model_name || "",
      item.timestamp || ""
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "phishguard-scan-history.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Scan History</h1>
          <p className="text-sm pg-muted">
            All scan records are stored locally in your browser via localStorage.
          </p>
        </div>
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 px-3.5 py-2 text-xs font-semibold transition hover:border-cyan-400/50 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-cyan-400" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onClearHistory}
            disabled={history.length === 0}
            className="pg-danger-btn inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold transition hover:bg-rose-500/20 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear History
          </button>
        </div>
      </div>

      <div className="pg-glass mt-6 flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 pg-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scanned URLs..."
            className="pg-input w-full rounded-xl py-2 pr-3 pl-10 text-sm outline-none focus:border-cyan-400"
          />
        </div>
        <div className="flex items-center gap-2">
          {["all", "Healthy", "Phishing"].map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setFilter(opt)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === opt
                  ? "bg-cyan-500/20 text-cyan-300"
                  : "border border-slate-700/70 pg-muted hover:text-white"
              }`}
            >
              {opt === "all" ? "All" : opt}
            </button>
          ))}
        </div>
      </div>

      <div className="pg-glass mt-6 overflow-x-auto rounded-2xl">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-800/80 text-xs uppercase tracking-wider pg-muted">
              <th className="px-5 py-3.5">URL</th>
              <th className="px-5 py-3.5">Result</th>
              <th className="px-5 py-3.5">Phishing Probability</th>
              <th className="px-5 py-3.5">Risk</th>
              <th className="px-5 py-3.5">Date &amp; Time</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan="5" className="px-5 py-10 text-center text-sm pg-muted">
                  No matching scan history entries found.
                </td>
              </tr>
            ) : (
              filtered.map((item) => (
                <tr key={item.id} className="border-b border-slate-800/50">
                  <td className="max-w-md break-all px-5 py-3.5 font-mono text-xs">{item.url}</td>
                  <td className="px-5 py-3.5 font-semibold">{item.classification}</td>
                  <td className="px-5 py-3.5">
                    {(Number(item.phishing_probability || 0) * 100).toFixed(2)}%
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        item.risk_level === "High"
                          ? "bg-rose-500/15 text-rose-400"
                          : item.risk_level === "Medium"
                          ? "bg-amber-500/15 text-amber-400"
                          : "bg-emerald-500/15 text-emerald-400"
                      }`}
                    >
                      {item.risk_level}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs pg-muted">
                    {item.timestamp ? new Date(item.timestamp).toLocaleString() : "-"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
