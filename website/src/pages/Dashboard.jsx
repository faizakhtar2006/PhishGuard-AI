import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Activity, AlertTriangle, CheckCircle2, Cpu, Shield } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { fetchModelInfo } from "../services/api";
import { computeDashboardStats } from "../services/storage";

export default function Dashboard({ history }) {
  const stats = computeDashboardStats(history);
  const [modelInfo, setModelInfo] = useState(null);
  const [modelError, setModelError] = useState("");

  useEffect(() => {
    let active = true;
    fetchModelInfo()
      .then((data) => {
        if (active) setModelInfo(data);
      })
      .catch((err) => {
        if (active) setModelError(err.message || "Failed to load model statistics.");
      });
    return () => {
      active = false;
    };
  }, []);

  const pieData = [
    { name: "Healthy", value: stats.healthy, color: "#10b981" },
    { name: "Phishing", value: stats.phishing, color: "#ef4444" }
  ].filter((d) => d.value > 0);

  const selectedKey =
    modelInfo?.selected_model?.name === "Multinomial Naive Bayes"
      ? "multinomial_naive_bayes"
      : "logistic_regression";
  const selectedMetrics = modelInfo?.test_evaluation?.[selectedKey];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Analytics Dashboard</h1>
          <p className="text-sm pg-muted">
            Live local scan telemetry from this device combined with real ML evaluation metrics.
          </p>
        </div>
        <Link
          to="/scanner"
          className="rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Scan New URL
        </Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="pg-glass rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider pg-muted">Total Scanned</span>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <p className="mt-2 text-3xl font-extrabold">{stats.total}</p>
          <p className="mt-1 text-xs pg-muted">Stored locally on this device</p>
        </div>

        <div className="pg-glass rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider pg-muted">Healthy URLs</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-400">{stats.healthy}</p>
          <p className="mt-1 text-xs pg-muted">Low predicted lexical risk</p>
        </div>

        <div className="pg-glass rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider pg-muted">Phishing URLs</span>
            <AlertTriangle className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-rose-400">{stats.phishing}</p>
          <p className="mt-1 text-xs pg-muted">Flagged by ML classifier</p>
        </div>

        <div className="pg-glass rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider pg-muted">Detection Rate</span>
            <Shield className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-amber-400">{stats.phishingRate}%</p>
          <p className="mt-1 text-xs pg-muted">Share of local scans flagged</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="pg-glass rounded-2xl p-6">
          <h2 className="text-base font-bold">Classification Breakdown</h2>
          {pieData.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm pg-muted">
              No local scans recorded yet. Scan a URL to populate this chart.
            </div>
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={90}
                    paddingAngle={4}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="pg-glass rounded-2xl p-6">
          <h2 className="text-base font-bold">Daily Scanning Activity</h2>
          {stats.dailyActivity.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm pg-muted">
              No daily activity yet. Your scans will appear here grouped by date.
            </div>
          ) : (
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.dailyActivity}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="healthy" name="Healthy" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="phishing" name="Phishing" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="pg-glass rounded-2xl p-6">
          <h2 className="text-base font-bold">Recent Scan History</h2>
          {history.length === 0 ? (
            <p className="mt-4 text-sm pg-muted">No recent scans on this device.</p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {history.slice(0, 6).map((item) => (
                <li
                  key={item.id}
                  className="pg-subcard flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-xs"
                >
                  <span className="truncate font-mono">{item.url}</span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-semibold ${
                      item.classification === "Phishing"
                        ? "bg-rose-500/15 text-rose-400"
                        : "bg-emerald-500/15 text-emerald-400"
                    }`}
                  >
                    {item.classification} ({Math.round(item.phishing_probability * 100)}%)
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="pg-glass rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-bold">Active Model Performance (Test Set)</h2>
          </div>
          {modelError ? (
            <p className="mt-4 text-sm text-rose-300">{modelError}</p>
          ) : !selectedMetrics ? (
            <p className="mt-4 text-sm pg-muted">Loading evaluation metrics from backend...</p>
          ) : (
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div className="pg-subcard rounded-xl p-3">
                <span className="text-xs pg-muted">Selected Model</span>
                <p className="mt-1 font-bold text-cyan-400">{modelInfo.selected_model.name}</p>
              </div>
              <div className="pg-subcard rounded-xl p-3">
                <span className="text-xs pg-muted">Accuracy</span>
                <p className="mt-1 font-bold">{(selectedMetrics.accuracy * 100).toFixed(2)}%</p>
              </div>
              <div className="pg-subcard rounded-xl p-3">
                <span className="text-xs pg-muted">Phishing Recall</span>
                <p className="mt-1 font-bold">{(selectedMetrics.recall_phishing * 100).toFixed(2)}%</p>
              </div>
              <div className="pg-subcard rounded-xl p-3">
                <span className="text-xs pg-muted">Phishing F1-Score</span>
                <p className="mt-1 font-bold">{(selectedMetrics.f1_phishing * 100).toFixed(2)}%</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
