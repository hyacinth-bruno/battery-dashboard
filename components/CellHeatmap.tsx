"use client";

import { useState } from "react";
import type { ModuleData, CellData } from "@/lib/types";

interface Props {
  modules: ModuleData[];
}

function tempToColor(temp: number): string {
  // 15°C → blue, 30°C → green, 40°C → orange, 50°C → red
  if (temp < 25) return "#3b82f6";
  if (temp < 32) return "#22c55e";
  if (temp < 38) return "#f59e0b";
  if (temp < 43) return "#f97316";
  return "#ef4444";
}

function statusBorder(status: CellData["status"]): string {
  if (status === "critical") return "ring-2 ring-red-500 animate-pulse";
  if (status === "warning") return "ring-1 ring-amber-400";
  return "ring-1 ring-white/5";
}

export default function CellHeatmap({ modules }: Props) {
  const [hovered, setHovered] = useState<CellData | null>(null);
  const [view, setView] = useState<"temperature" | "voltage">("temperature");

  function cellColor(cell: CellData): string {
    if (view === "temperature") return tempToColor(cell.temperature);
    // voltage: 3.0→red, 3.4→amber, 3.6→green, 4.0→cyan, 4.2→blue
    const v = cell.voltage;
    if (v < 3.2) return "#ef4444";
    if (v < 3.4) return "#f97316";
    if (v < 3.6) return "#f59e0b";
    if (v < 3.8) return "#22c55e";
    if (v < 4.0) return "#06b6d4";
    return "#3b82f6";
  }

  return (
    <section
      aria-labelledby="heatmap-title"
      className="rounded-2xl bg-[#0e1621] ring-1 ring-white/10 p-5 flex flex-col gap-4"
    >
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 id="heatmap-title" className="text-xs font-semibold tracking-widest uppercase text-slate-400">
          Cell Matrix
        </h2>
        <div className="flex gap-2" role="group" aria-label="Heatmap view">
          {(["temperature", "voltage"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className={`text-xs px-3 py-1 rounded-full font-semibold transition-all ${
                view === v
                  ? "bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-500/50"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              {v === "temperature" ? "🌡 Temp" : "⚡ Voltage"}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {modules.map((mod) => (
          <div key={mod.id} className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  mod.status === "critical" ? "bg-red-500 animate-pulse" :
                  mod.status === "warning" ? "bg-amber-400" : "bg-green-500"
                }`}
                aria-hidden="true"
              />
              <span className="text-xs font-semibold text-slate-300">{mod.name}</span>
              <span className="text-xs text-slate-500 ml-auto">{mod.avgVoltage}V · {mod.avgTemp}°C</span>
            </div>
            <div
              className="grid grid-cols-6 gap-1"
              role="grid"
              aria-label={`${mod.name} cell grid`}
            >
              {mod.cells.map((cell) => (
                <div
                  key={cell.id}
                  className={`relative h-8 rounded cursor-pointer transition-transform hover:scale-110 ${statusBorder(cell.status)}`}
                  style={{ backgroundColor: cellColor(cell) + "99" }}
                  onMouseEnter={() => setHovered(cell)}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => setHovered(cell)}
                  onBlur={() => setHovered(null)}
                  tabIndex={0}
                  role="gridcell"
                  aria-label={`${cell.id}: ${view === "temperature" ? cell.temperature + "°C" : cell.voltage + "V"}, status ${cell.status}`}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Tooltip */}
      {hovered && (
        <div
          className="text-xs bg-[#1a2535] ring-1 ring-white/10 rounded-xl px-4 py-3 flex flex-col gap-2"
          role="status"
          aria-live="polite"
        >
          <div className="flex gap-4 flex-wrap items-center">
            <span className="font-bold text-white">{hovered.id}</span>
            <span className="text-slate-400">Voltage: <span className="text-cyan-300 font-mono">{hovered.voltage} V</span></span>
            <span className="text-slate-400">Temp: <span className="text-orange-300 font-mono">{hovered.temperature} °C</span></span>
            <span className={`font-semibold ${
              hovered.status === "critical" ? "text-red-400" :
              hovered.status === "warning" ? "text-amber-400" : "text-green-400"
            }`}>{hovered.status.toUpperCase()}</span>
            <span className="text-slate-400 ml-auto">
              Z-score: <span className="font-mono text-white">{hovered.zScore.toFixed(2)}</span>
            </span>
          </div>
          {/* Z-score anomaly bar */}
          <div className="flex items-center gap-2">
            <span className="text-slate-500 w-16 shrink-0">Anomaly</span>
            <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  hovered.status === "critical" ? "bg-red-500" :
                  hovered.status === "warning"  ? "bg-amber-400" : "bg-green-500"
                }`}
                style={{ width: `${Math.min(Math.abs(hovered.zScore) / 3.5 * 100, 100)}%` }}
                role="meter"
                aria-valuenow={Math.abs(hovered.zScore)}
                aria-valuemin={0}
                aria-valuemax={3.5}
                aria-label={`Anomaly score ${hovered.zScore.toFixed(2)} standard deviations`}
              />
            </div>
            <span className="text-slate-500 text-xs w-8 text-right">{Math.abs(hovered.zScore) > 3 ? "3σ+" : `${Math.abs(hovered.zScore).toFixed(1)}σ`}</span>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-3 flex-wrap mt-1" aria-label="Legend">
        {view === "temperature" ? (
          <>
            {[["< 25°C", "#3b82f6"], ["25–32°C", "#22c55e"], ["32–38°C", "#f59e0b"], ["38–43°C", "#f97316"], ["> 43°C", "#ef4444"]].map(([l, c]) => (
              <span key={l} className="flex items-center gap-1 text-xs text-slate-500">
                <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: c + "99" }} aria-hidden="true" />{l}
              </span>
            ))}
          </>
        ) : (
          <>
            {[["< 3.2V", "#ef4444"], ["3.4V", "#f59e0b"], ["3.6V", "#22c55e"], ["4.0V", "#06b6d4"], ["> 4.0V", "#3b82f6"]].map(([l, c]) => (
              <span key={l} className="flex items-center gap-1 text-xs text-slate-500">
                <span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: c + "99" }} aria-hidden="true" />{l}
              </span>
            ))}
          </>
        )}
      </div>
    </section>
  );
}
