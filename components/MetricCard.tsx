"use client";

import React from "react";

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  sub?: string;
  status?: "normal" | "warning" | "critical";
  icon: React.ReactNode;
  accent?: string;
}

const statusRing: Record<string, string> = {
  normal: "ring-white/10",
  warning: "ring-amber-400/60",
  critical: "ring-red-500/80 animate-pulse",
};

export default function MetricCard({ label, value, unit, sub, status = "normal", icon, accent = "from-cyan-500/20 to-transparent" }: MetricCardProps) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-[#0e1621] ring-1 ${statusRing[status]} p-5 flex flex-col gap-2`}
      role="region"
      aria-label={label}
    >
      {/* Accent gradient */}
      <div className={`absolute inset-0 bg-gradient-to-br ${accent} opacity-40 pointer-events-none`} />

      <div className="relative flex items-start justify-between">
        <span className="text-xs font-semibold tracking-widest uppercase text-slate-400">{label}</span>
        <span className="text-slate-400 mt-0.5" aria-hidden="true">{icon}</span>
      </div>

      <div className="relative flex items-end gap-1.5">
        <span className="text-3xl font-black text-white tabular-nums leading-none">{value}</span>
        {unit && <span className="text-sm text-slate-400 mb-0.5">{unit}</span>}
      </div>

      {sub && (
        <p className="relative text-xs text-slate-500">{sub}</p>
      )}

      {status === "warning" && (
        <span className="relative text-xs font-semibold text-amber-400" role="alert">⚠ Attention required</span>
      )}
      {status === "critical" && (
        <span className="relative text-xs font-semibold text-red-400 animate-pulse" role="alert">⛔ Critical alert</span>
      )}
    </div>
  );
}
