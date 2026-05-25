"use client";

import { createContext, useContext, useState, useCallback } from "react";

export interface Thresholds {
  tempWarning: number;   // °C — default 38
  tempCritical: number;  // °C — default 42
  voltLow: number;       // V  — default 3.3
  voltHigh: number;      // V  — default 4.15
}

export const DEFAULT_THRESHOLDS: Thresholds = {
  tempWarning: 38,
  tempCritical: 42,
  voltLow: 3.3,
  voltHigh: 4.15,
};

interface ThresholdsContextValue {
  thresholds: Thresholds;
  update: (patch: Partial<Thresholds>) => void;
  reset: () => void;
}

export const ThresholdsContext = createContext<ThresholdsContextValue>({
  thresholds: DEFAULT_THRESHOLDS,
  update: () => {},
  reset: () => {},
});

export function useThresholds() {
  return useContext(ThresholdsContext);
}

export function useThresholdsState(): ThresholdsContextValue {
  const [thresholds, setThresholds] = useState<Thresholds>(DEFAULT_THRESHOLDS);

  const update = useCallback((patch: Partial<Thresholds>) => {
    setThresholds((prev) => ({ ...prev, ...patch }));
  }, []);

  const reset = useCallback(() => {
    setThresholds(DEFAULT_THRESHOLDS);
  }, []);

  return { thresholds, update, reset };
}