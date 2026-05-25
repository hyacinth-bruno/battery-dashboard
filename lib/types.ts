export interface CellData {
  id: string;
  moduleId: number;
  cellIndex: number;
  voltage: number; // V, nominal ~3.7
  temperature: number; // °C
  status: "normal" | "warning" | "critical";
  zScore: number; // standard deviations from module mean
}

export interface ModuleData {
  id: number;
  name: string;
  cells: CellData[];
  avgVoltage: number;
  avgTemp: number;
  status: "normal" | "warning" | "critical";
}

export interface PackMetrics {
  stateOfCharge: number; // 0–100 %
  stateOfHealth: number; // 0–100 %
  packVoltage: number; // V
  current: number; // A (negative = charging)
  power: number; // kW
  avgTemperature: number; // °C
  maxTemperature: number;
  minTemperature: number;
  cycleCount: number;
  timestamp: number;
}

export interface TelemetrySnapshot {
  metrics: PackMetrics;
  modules: ModuleData[];
}

export interface HistoryPoint {
  time: string;
  soc: number;
  soh: number;
  voltage: number;
  current: number;
  avgTemp: number;
  power: number;
}
