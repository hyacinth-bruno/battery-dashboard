"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { TelemetrySnapshot, HistoryPoint } from "@/lib/types";

const HISTORY_MAX = 60;
const TICK_MS = 1200;
const WS_URL = "ws://localhost:8000/ws/telemetry";

function formatTime(d: Date) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/** Snake_case → camelCase transform for server payloads */
function normaliseSnapshot(raw: Record<string, unknown>): TelemetrySnapshot {
  const m = raw.metrics as Record<string, unknown>;
  return {
    metrics: {
      stateOfCharge:  m.state_of_charge  as number,
      stateOfHealth:  m.state_of_health  as number,
      packVoltage:    m.pack_voltage      as number,
      current:        m.current           as number,
      power:          m.power             as number,
      avgTemperature: m.avg_temperature   as number,
      maxTemperature: m.max_temperature   as number,
      minTemperature: m.min_temperature   as number,
      cycleCount:     m.cycle_count       as number,
      timestamp:      m.timestamp         as number,
    },
    modules: (raw.modules as Record<string, unknown>[]).map((mod) => ({
      id:          mod.id          as number,
      name:        mod.name        as string,
      avgVoltage:  mod.avg_voltage as number,
      avgTemp:     mod.avg_temp    as number,
      status:      mod.status      as "normal" | "warning" | "critical",
      cells: (mod.cells as Record<string, unknown>[]).map((c) => ({
        id:          c.id           as string,
        moduleId:    c.module_id    as number,
        cellIndex:   c.cell_index   as number,
        voltage:     c.voltage      as number,
        temperature: c.temperature  as number,
        status:      c.status       as "normal" | "warning" | "critical",
        zScore:      c.z_score      as number,
      })),
    })),
  };
}

export type DataSource = "websocket" | "fallback";

export function useTelemetry() {
  const [snapshot, setSnapshot]   = useState<TelemetrySnapshot | null>(null);
  const [history, setHistory]     = useState<HistoryPoint[]>([]);
  const [isLive, setIsLive]       = useState(true);
  const [dataSource, setDataSource] = useState<DataSource>("websocket");

  const wsRef       = useRef<WebSocket | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isLiveRef   = useRef(isLive);
  isLiveRef.current = isLive;

  // ── Shared update ────────────────────────────────────────────────────────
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

  // ── Fallback: browser simulator ──────────────────────────────────────────
  const startFallback = useCallback(() => {
    setDataSource("fallback");
    const run = async () => {
      const { tick } = await import("@/lib/simulator");
      applySnapshot(tick());
    };
    run();
    intervalRef.current = setInterval(() => {
      if (!isLiveRef.current) return;
      import("@/lib/simulator").then(({ tick }) => applySnapshot(tick()));
    }, TICK_MS);
  }, [applySnapshot]);

  // ── WebSocket connection ─────────────────────────────────────────────────
  const connectWS = useCallback(() => {
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const open = () => {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        setDataSource("websocket");
        // Clear fallback interval if it was running
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      };

      ws.onmessage = (evt) => {
        if (!isLiveRef.current) return;
        try {
          const raw = JSON.parse(evt.data) as Record<string, unknown>;
          applySnapshot(normaliseSnapshot(raw));
        } catch (e) {
          console.error("WS parse error", e);
        }
      };

      ws.onerror = () => {
        ws.close();
      };

      ws.onclose = () => {
        wsRef.current = null;
        // If server unavailable, fall back to local simulator
        if (dataSource !== "fallback") {
          startFallback();
        }
        // Attempt reconnect every 5s
        reconnectTimer = setTimeout(open, 5000);
      };
    };

    open();

    return () => {
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [applySnapshot, startFallback, dataSource]);

  // ── Mount: try WS, fallback if refused within 2s ─────────────────────────
  useEffect(() => {
    let cleanup: (() => void) | undefined;

    const probe = new WebSocket(WS_URL);
    const fallbackTimer = setTimeout(() => {
      probe.close();
      startFallback();
    }, 2000);

    probe.onopen = () => {
      clearTimeout(fallbackTimer);
      probe.close(); // Close probe; real connection opened below
      cleanup = connectWS();
    };

    probe.onerror = () => {
      clearTimeout(fallbackTimer);
      startFallback();
    };

    return () => {
      clearTimeout(fallbackTimer);
      probe.close();
      cleanup?.();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { snapshot, history, isLive, setIsLive, dataSource };
}
