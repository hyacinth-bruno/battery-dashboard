"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { TelemetrySnapshot, HistoryPoint } from "@/lib/types";

const HISTORY_MAX = 60;
const TICK_MS = 1200;

function formatTime(d: Date) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export type DataSource = "api" | "error";

export function useTelemetry() {
  const [snapshot, setSnapshot]     = useState<TelemetrySnapshot | null>(null);
  const [history, setHistory]       = useState<HistoryPoint[]>([]);
  const [isLive, setIsLive]         = useState(true);
  const [dataSource, setDataSource] = useState<DataSource>("api");

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isLiveRef   = useRef(isLive);
  isLiveRef.current = isLive;

  const applySnapshot = useCallback((snap: TelemetrySnapshot) => {
    const point: HistoryPoint = {
      time:    formatTime(new Date()),
      soc:     snap.metrics.stateOfCharge,
      soh:     snap.metrics.stateOfHealth,
      voltage: snap.metrics.packVoltage,
      current: Math.abs(snap.metrics.current),
      avgTemp: snap.metrics.avgTemperature,
      power:   Math.abs(snap.metrics.power),
    };
    setSnapshot(snap);
    setHistory((prev) => {
      const next = [...prev, point];
      return next.length > HISTORY_MAX ? next.slice(-HISTORY_MAX) : next;
    });
  }, []);

  useEffect(() => {
    const run = async () => {
      try {
        const res  = await fetch("/api/telemetry");
        const snap = await res.json() as TelemetrySnapshot;
        setDataSource("api");
        applySnapshot(snap);
      } catch {
        setDataSource("error");
      }
    };

    run();
    intervalRef.current = setInterval(() => {
      if (!isLiveRef.current) return;
      run();
    }, TICK_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [applySnapshot]);

  return { snapshot, history, isLive, setIsLive, dataSource };
}
