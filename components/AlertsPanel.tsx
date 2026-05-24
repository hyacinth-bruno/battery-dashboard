"use client";

import type { ModuleData } from "@/lib/types";

interface Props {
  modules: ModuleData[];
}

export default function AlertsPanel({ modules }: Props) {
  const alerts: { id: string; message: string; level: "critical" | "warning" }[] = [];

  modules.forEach((mod) => {
    mod.cells.forEach((cell) => {
      if (cell.status === "critical") {
        alerts.push({
          id: cell.id,
          message: `${cell.id} — Temp ${cell.temperature}°C · Voltage ${cell.voltage}V`,
          level: "critical",
        });
      } else if (cell.status === "warning") {
        alerts.push({
          id: cell.id,
          message: `${cell.id} — Temp ${cell.temperature}°C · Voltage ${cell.voltage}V`,
          level: "warning",
        });
      }
    });
  });

  return (
    <section
      aria-labelledby="alerts-title"
      aria-live="polite"
      aria-atomic="false"
      className="rounded-2xl bg-[#0e1621] ring-1 ring-white/10 p-5 flex flex-col gap-3"
    >
      <h2 id="alerts-title" className="text-xs font-semibold tracking-widest uppercase text-slate-400">
        Active Alerts
        {alerts.length > 0 && (
          <span
            className="ml-2 inline-flex items-center justify-center w-5 h-5 rounded-full bg-red-500/20 text-red-400 text-xs font-bold"
            aria-label={`${alerts.length} alerts`}
          >
            {alerts.length}
          </span>
        )}
      </h2>

      {alerts.length === 0 ? (
        <p className="text-sm text-green-400 flex items-center gap-2">
          <span aria-hidden="true">✓</span> All cells within normal operating range
        </p>
      ) : (
        <ul className="flex flex-col gap-2 max-h-40 overflow-y-auto" role="list">
          {alerts.map((a) => (
            <li
              key={a.id}
              className={`flex items-start gap-2 text-xs px-3 py-2 rounded-lg ${
                a.level === "critical"
                  ? "bg-red-500/10 ring-1 ring-red-500/30 text-red-300"
                  : "bg-amber-500/10 ring-1 ring-amber-500/30 text-amber-300"
              }`}
              role="listitem"
            >
              <span aria-hidden="true">{a.level === "critical" ? "⛔" : "⚠"}</span>
              <span>{a.message}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
