"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { TelemetrySnapshot, HistoryPoint } from "@/lib/types";

const HISTORY_MAX = 60;
const TICK_MS = 1200;

function formatTime(d: Date) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function useTelemetry() {
  const [snapshot, setSnapshot] = useState<TelemetrySnapshot | null>(null);
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [isLive, setIsLive] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const doTick = useCallback(async () => {
    const { tick, buildHistoryPoint } = await import("@/lib/simulator");
    const snap = tick();
    const point = buildHistoryPoint(snap, formatTime(new Date()));
    setSnapshot(snap);
    setHistory((prev) => {
      const next = [...prev, point];
      return next.length > HISTORY_MAX ? next.slice(next.length - HISTORY_MAX) : next;
    });
  }, []);

  useEffect(() => {
    // Initial tick
    doTick();
  }, [doTick]);

  useEffect(() => {
    if (isLive) {
      intervalRef.current = setInterval(doTick, TICK_MS);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isLive, doTick]);

  return { snapshot, history, isLive, setIsLive };
}
