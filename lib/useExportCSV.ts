"use client";

import { useCallback } from "react";
import type { HistoryPoint } from "@/lib/types";

const HEADERS = ["Time", "SoC (%)", "SoH (%)", "Pack Voltage (V)", "Current (A)", "Avg Temp (°C)", "Power (kW)"];

function toCSV(rows: HistoryPoint[]): string {
  const lines = [HEADERS.join(",")];
  for (const r of rows) {
    lines.push([r.time, r.soc, r.soh, r.voltage, r.current, r.avgTemp, r.power].join(","));
  }
  return lines.join("\n");
}

export function useExportCSV() {
  return useCallback((history: HistoryPoint[]) => {
    if (history.length === 0) return;

    const csv = toCSV(history);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `hv-telemetry-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}.csv`;
    a.click();

    URL.revokeObjectURL(url);
  }, []);
}