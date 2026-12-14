import React from "react";

export default function ProbabilityGauge({ probability, riskLevel, unavailable = false }) {
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const clamped = unavailable || probability === null || probability === undefined
    ? 0
    : Math.max(0, Math.min(1, Number(probability)));
  const dashOffset = circumference * (1 - clamped);

  const strokeColor = (() => {
    if (unavailable) return "#64748b";
    if (riskLevel === "High") return "#ef4444";
    if (riskLevel === "Medium") return "#f59e0b";
    return "#10b981";
  })();

  return (
    <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
      <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.2)"
          strokeWidth="11"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth="11"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={unavailable ? circumference : dashOffset}
          style={{ transition: "stroke-dashoffset 0.55s ease, stroke 0.25s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-extrabold">
          {unavailable ? "--" : `${Math.round(clamped * 100)}%`}
        </span>
        <span className="text-[11px] pg-muted">Phishing Risk</span>
      </div>
    </div>
  );
}
