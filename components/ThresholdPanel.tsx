"use client";

import { useState } from "react";
import { useThresholds, DEFAULT_THRESHOLDS } from "@/lib/useThresholds";

interface SliderRowProps {
  label: string;
  id: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  color: string;
  onChange: (v: number) => void;
}

function SliderRow({ label, id, value, min, max, step, unit, color, onChange }: SliderRowProps) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-xs text-slate-400">
          {label}
        </label>
        <span className={`text-xs font-mono font-bold ${color}`}>
          {value.toFixed(step < 1 ? 2 : 0)}{unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-white/10"
        style={{ accentColor: color.includes("amber") ? "#fbbf24" : color.includes("red") ? "#ef4444" : color.includes("cyan") ? "#22d3ee" : "#a78bfa" }}
        aria-label={`${label}: ${value}${unit}`}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
      />
      <div className="flex justify-between text-xs text-slate-600">
        <span>{min}{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  );
}

export default function ThresholdPanel() {
  const { thresholds, update, reset } = useThresholds();
  const [open, setOpen] = useState(false);

  const isDirty =
    thresholds.tempWarning  !== DEFAULT_THRESHOLDS.tempWarning  ||
    thresholds.tempCritical !== DEFAULT_THRESHOLDS.tempCritical ||
    thresholds.voltLow      !== DEFAULT_THRESHOLDS.voltLow      ||
    thresholds.voltHigh     !== DEFAULT_THRESHOLDS.voltHigh;

  return (
    <section
      aria-labelledby="threshold-title"
      className="rounded-2xl bg-[#0e1621] ring-1 ring-white/10"
    >
      {/* Header — always visible */}
      <button
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        aria-controls="threshold-body"
        className="w-full flex items-center justify-between px-5 py-4 text-left"
      >
        <span className="flex items-center gap-2">
          <h2 id="threshold-title" className="text-xs font-semibold tracking-widest uppercase text-slate-400">
            Alert Thresholds
          </h2>
          {isDirty && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/30">
              modified
            </span>
          )}
        </span>
        <span className="text-slate-500 text-sm" aria-hidden="true">
          {open ? "▲" : "▼"}
        </span>
      </button>

      {/* Body — collapsible */}
      {open && (
        <div id="threshold-body" className="px-5 pb-5 flex flex-col gap-5">

          {/* Temperature thresholds */}
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Temperature</p>
            <SliderRow
              label="Warning threshold"
              id="temp-warning"
              value={thresholds.tempWarning}
              min={30} max={45} step={1} unit="°C"
              color="text-amber-400"
              onChange={(v) => update({ tempWarning: Math.min(v, thresholds.tempCritical - 1) })}
            />
            <SliderRow
              label="Critical threshold"
              id="temp-critical"
              value={thresholds.tempCritical}
              min={35} max={50} step={1} unit="°C"
              color="text-red-400"
              onChange={(v) => update({ tempCritical: Math.max(v, thresholds.tempWarning + 1) })}
            />
          </div>

          {/* Voltage thresholds */}
          <div className="flex flex-col gap-3">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Voltage</p>
            <SliderRow
              label="Low voltage warning"
              id="volt-low"
              value={thresholds.voltLow}
              min={3.0} max={3.6} step={0.01} unit="V"
              color="text-cyan-400"
              onChange={(v) => update({ voltLow: Math.min(v, thresholds.voltHigh - 0.1) })}
            />
            <SliderRow
              label="High voltage warning"
              id="volt-high"
              value={thresholds.voltHigh}
              min={3.8} max={4.2} step={0.01} unit="V"
              color="text-violet-400"
              onChange={(v) => update({ voltHigh: Math.max(v, thresholds.voltLow + 0.1) })}
            />
          </div>

          {/* Current values summary */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              ["Temp warn",  `> ${thresholds.tempWarning}°C`,  "text-amber-400"],
              ["Temp crit",  `> ${thresholds.tempCritical}°C`, "text-red-400"],
              ["Volt low",   `< ${thresholds.voltLow}V`,       "text-cyan-400"],
              ["Volt high",  `> ${thresholds.voltHigh}V`,      "text-violet-400"],
            ].map(([k, v, c]) => (
              <div key={k} className="flex justify-between bg-white/5 rounded-lg px-3 py-1.5">
                <span className="text-slate-500">{k}</span>
                <span className={`font-mono font-bold ${c}`}>{v}</span>
              </div>
            ))}
          </div>

          {/* Reset button */}
          {isDirty && (
            <button
              onClick={reset}
              className="text-xs text-slate-400 hover:text-white transition-colors underline underline-offset-2 self-start"
              aria-label="Reset thresholds to defaults"
            >
              Reset to defaults
            </button>
          )}
        </div>
      )}
    </section>
  );
}