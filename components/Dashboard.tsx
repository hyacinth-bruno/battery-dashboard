"use client";

import { useTelemetry } from "@/lib/useTelemetry";
import MetricCard from "@/components/MetricCard";
import ArcGauge from "@/components/ArcGauge";
import CellHeatmap from "@/components/CellHeatmap";
import TimeSeriesChart from "@/components/TimeSeriesChart";
import AlertsPanel from "@/components/AlertsPanel";
import { useThresholdsState, ThresholdsContext } from "@/lib/useThresholds";
import { useExportCSV } from "@/lib/useExportCSV";
import ThresholdPanel from "@/components/ThresholdPanel";

// Lucide icons as inline SVGs to avoid any SSR issues
const ZapIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
  </svg>
);
const ThermIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
  </svg>
);
const ActivityIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
);
const RefreshIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
  </svg>
);
const CycleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
    <path d="M21 3v5h-5" />
  </svg>
);

export default function Dashboard() {
  const { snapshot, history, isLive, setIsLive, dataSource } = useTelemetry();
  const thresholdsState = useThresholdsState();
  const exportCSV = useExportCSV();

  if (!snapshot) {
    return (
      <div className="min-h-screen bg-[#070e17] flex items-center justify-center">
        <div className="text-slate-400 text-sm animate-pulse">Initialising telemetry…</div>
      </div>
    );
  }

  const { metrics, modules } = snapshot;
  const charging = metrics.current > 0;
  const packStatus =
    modules.some((m) => m.status === "critical") ? "critical" :
    modules.some((m) => m.status === "warning") ? "warning" : "normal";

  return (
    <ThresholdsContext.Provider value={thresholdsState}>
    <div className="min-h-screen bg-[#070e17] text-white" style={{ fontFamily: "'DM Mono', 'Courier New', monospace" }}>
      {/* Skip link for accessibility */}
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-cyan-500 text-black px-4 py-2 rounded z-50 font-bold text-sm">
        Skip to main content
      </a>

      {/* Header */}
      <header className="border-b border-white/5 px-6 py-4 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/20 ring-1 ring-cyan-500/40 flex items-center justify-center text-cyan-400 font-black text-sm">
            HV
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-tight">BMW · HV Storage Monitor</h1>
            <p className="text-xs text-slate-500">High-Voltage Battery Management System</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Pack status badge */}
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full ${
              packStatus === "critical" ? "bg-red-500/20 text-red-400 ring-1 ring-red-500/50 animate-pulse" :
              packStatus === "warning" ? "bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/50" :
              "bg-green-500/20 text-green-400 ring-1 ring-green-500/50"
            }`}
            role="status"
            aria-label={`Pack status: ${packStatus}`}
          >
            {packStatus === "normal" ? "● NOMINAL" : packStatus === "warning" ? "⚠ WARNING" : "⛔ CRITICAL"}
          </span>

          {/* Mode badge */}
          <span className={`text-xs font-bold px-3 py-1 rounded-full ${charging ? "bg-cyan-500/20 text-cyan-400" : "bg-orange-500/20 text-orange-400"}`}>
            {charging ? "⚡ CHARGING" : "▶ DISCHARGING"}
          </span>

          {/* Data source badge */}
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1.5 ${
              dataSource === 'websocket'
                ? 'bg-violet-500/20 text-violet-300 ring-1 ring-violet-500/40'
                : dataSource === 'fallback'
                ? 'bg-slate-700/50 text-slate-400 ring-1 ring-white/10'
                : 'bg-slate-700/50 text-slate-500 ring-1 ring-white/10'
            }`}
            aria-label={`Data source: ${dataSource}`}
          >
            
            {dataSource === 'websocket' ? '✦ FASTAPI' : dataSource === 'fallback' ? '◎ SIMULATOR' : '… CONNECTING'}
          </span>

          {/* Export CSV */}
          <button
            onClick={() => exportCSV(history)}
            disabled={history.length === 0}
            aria-label="Export telemetry history as CSV"
            className="flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full transition-all ring-1 bg-slate-700/50 text-slate-400 ring-white/10 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RefreshIcon /> Export CSV
          </button>

          {/* Live toggle */}
          <button
            onClick={() => setIsLive((p) => !p)}
            aria-pressed={isLive}
            aria-label={isLive ? "Pause live feed" : "Resume live feed"}
            className={`flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full transition-all ring-1 ${
              isLive
                ? "bg-green-500/10 text-green-400 ring-green-500/40"
                : "bg-slate-700/50 text-slate-400 ring-white/10"
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isLive ? "bg-green-400 animate-pulse" : "bg-slate-500"}`} aria-hidden="true" />
            {isLive ? "LIVE" : "PAUSED"}
          </button>
        </div>
      </header>

      <main id="main-content" className="p-6 flex flex-col gap-6 max-w-[1600px] mx-auto">

        {/* Top row: gauges + key metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-4 items-stretch">
          {/* Gauges */}
          <div className="col-span-2 md:col-span-2 rounded-2xl bg-[#0e1621] ring-1 ring-white/10 p-5 flex items-center justify-around gap-4">
            <ArcGauge value={metrics.stateOfCharge} label="State of Charge" color="#22d3ee" />
            <ArcGauge value={metrics.stateOfHealth} label="State of Health" color="#4ade80" />
          </div>

          {/* Metric cards */}
          <MetricCard
            label="Pack Voltage"
            value={metrics.packVoltage.toFixed(1)}
            unit="V"
            sub={`${(metrics.packVoltage / (6 * 12)).toFixed(3)} V avg/cell`}
            icon={<ZapIcon />}
            accent="from-cyan-500/20 to-transparent"
          />
          <MetricCard
            label={charging ? "Charge Current" : "Draw Current"}
            value={Math.abs(metrics.current).toFixed(1)}
            unit="A"
            sub={`${Math.abs(metrics.power).toFixed(1)} kW`}
            icon={<ActivityIcon />}
            accent="from-violet-500/20 to-transparent"
          />
          <MetricCard
            label="Avg Temperature"
            value={metrics.avgTemperature.toFixed(1)}
            unit="°C"
            sub={`Max ${metrics.maxTemperature}°C · Min ${metrics.minTemperature}°C`}
            status={metrics.maxTemperature > 42 ? "critical" : metrics.maxTemperature > 38 ? "warning" : "normal"}
            icon={<ThermIcon />}
            accent="from-orange-500/20 to-transparent"
          />
          <MetricCard
            label="Cycle Count"
            value={metrics.cycleCount}
            unit="cycles"
            sub="Est. 800 cycle lifespan"
            icon={<CycleIcon />}
            accent="from-indigo-500/20 to-transparent"
          />
        </div>

        {/* Middle row: chart + alerts */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <div className="xl:col-span-2">
            <TimeSeriesChart history={history} />
          </div>
          <AlertsPanel modules={modules} />
        </div>

        {/* Bottom: heatmap */}
        <CellHeatmap modules={modules} />

        {/* Alert thresholds panel */}
        <ThresholdPanel />

        {/* Footer */}
        <footer className="text-center text-xs text-slate-600 pb-2">
          BMW Group · HV Storage Telemetry Dashboard · {new Date().getFullYear()} ·{" "}
          <span aria-live="polite" aria-atomic="true">
            Last update: {new Date(metrics.timestamp).toLocaleTimeString()}
          </span>
        </footer>
      </main>
    </div>
    </ThresholdsContext.Provider>
  );
}
