"use client";

import { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import type { HistoryPoint } from "@/lib/types";

interface Props {
  history: HistoryPoint[];
}

const SERIES = [
  { key: "soc", label: "SoC (%)", color: "#22d3ee", yDomain: [0, 100] as [number, number] },
  { key: "avgTemp", label: "Avg Temp (°C)", color: "#fb923c", yDomain: [15, 55] as [number, number] },
  { key: "power", label: "Power (kW)", color: "#a78bfa", yDomain: [0, 350] as [number, number] },
];

export default function TimeSeriesChart({ history }: Props) {
  const [active, setActive] = useState<"soc" | "avgTemp" | "power">("soc");
  const series = SERIES.find((s) => s.key === active)!;

  const thinned = history.filter((_, i) => i % 2 === 0 || i === history.length - 1);

  return (
    <section
      aria-labelledby="chart-title"
      className="rounded-2xl bg-[#0e1621] ring-1 ring-white/10 p-5 flex flex-col gap-4"
    >
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 id="chart-title" className="text-xs font-semibold tracking-widest uppercase text-slate-400">
          Live Telemetry
        </h2>
        <div className="flex gap-2" role="tablist" aria-label="Select metric">
          {SERIES.map((s) => (
            <button
              key={s.key}
              role="tab"
              aria-selected={active === s.key}
              onClick={() => setActive(s.key as typeof active)}
              className={`text-xs px-3 py-1 rounded-full font-semibold transition-all ${
                active === s.key
                  ? "ring-1 text-white"
                  : "text-slate-500 hover:text-slate-300"
              }`}
              style={active === s.key ? { backgroundColor: s.color + "22", borderColor: s.color, color: s.color } : {}}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-48" role="img" aria-label={`${series.label} over time`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={thinned} margin={{ top: 4, right: 4, bottom: 0, left: -10 }}>
            <defs>
              <linearGradient id={`grad-${active}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={series.color} stopOpacity={0.3} />
                <stop offset="95%" stopColor={series.color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2d3d" />
            <XAxis
              dataKey="time"
              tick={{ fill: "#475569", fontSize: 10 }}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              domain={series.yDomain}
              tick={{ fill: "#475569", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              contentStyle={{ backgroundColor: "#0e1621", border: "1px solid #1e2d3d", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "#94a3b8" }}
              itemStyle={{ color: series.color }}
            />
            <Area
              type="monotone"
              dataKey={series.key}
              stroke={series.color}
              strokeWidth={2}
              fill={`url(#grad-${active})`}
              dot={false}
              animationDuration={300}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
