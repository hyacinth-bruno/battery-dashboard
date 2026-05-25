import type { CellData, ModuleData, PackMetrics, TelemetrySnapshot } from "./types";

const NUM_MODULES = 6;
const CELLS_PER_MODULE = 12;
const NOMINAL_CELL_VOLTAGE = 3.72;
const NOMINAL_CELL_TEMP = 28;

// Shared mutable state for smooth simulation
let _soc = 78;
let _socDirection = -1; // discharging by default
let _cycleCount = 142;
let _soh = 94.2;
let _baseTemp = 28;
let _tempTrend = 0.02;
let _tickCount = 0;

// Per-cell offsets (fixed so cells don't jump around)
const cellOffsets: { voltOff: number; tempOff: number; driftDir: number }[][] = Array.from(
  { length: NUM_MODULES },
  () =>
    Array.from({ length: CELLS_PER_MODULE }, () => ({
      voltOff: (Math.random() - 0.5) * 0.04,
      tempOff: (Math.random() - 0.5) * 6,
      driftDir: Math.random() > 0.5 ? 1 : -1,
    }))
);

// Inject occasional anomaly cell (module 3, cell 7)
const ANOMALY_MODULE = 3;
const ANOMALY_CELL = 7;

function getStatus(voltage: number, temp: number): CellData["status"] {
  if (temp > 42 || voltage < 3.1 || voltage > 4.2) return "critical";
  if (temp > 38 || voltage < 3.3 || voltage > 4.15) return "warning";
  return "normal";
}

function socToVoltage(soc: number): number {
  // Simplified discharge curve
  if (soc > 80) return 4.1 + (soc - 80) * 0.005;
  if (soc > 20) return 3.5 + (soc - 20) * (0.6 / 60);
  return 3.0 + soc * 0.025;
}

export function tick(): TelemetrySnapshot {
  _tickCount++;

  // SOC changes slowly
  _soc += _socDirection * (0.05 + Math.random() * 0.03);
  if (_soc <= 15) _socDirection = 1;
  if (_soc >= 95) _socDirection = -1;
  _soc = Math.max(5, Math.min(100, _soc));

  // Temperature rises when discharging, falls when charging
  _baseTemp += _socDirection === -1 ? _tempTrend : -_tempTrend * 0.5;
  _baseTemp = Math.max(22, Math.min(45, _baseTemp));

  const baseVoltage = socToVoltage(_soc);
  const current = _socDirection === -1
    ? -(80 + Math.sin(_tickCount * 0.05) * 15 + (Math.random() - 0.5) * 5)
    : 45 + Math.sin(_tickCount * 0.03) * 10;

  const modules: ModuleData[] = Array.from({ length: NUM_MODULES }, (_, mi) => {
    const cells: CellData[] = Array.from({ length: CELLS_PER_MODULE }, (_, ci) => {
      const off = cellOffsets[mi][ci];
      // Drift offsets slowly
      off.voltOff += off.driftDir * 0.0001;
      if (Math.abs(off.voltOff) > 0.05) off.driftDir *= -1;

      let voltage = baseVoltage + off.voltOff + (Math.random() - 0.5) * 0.003;
      let temperature = _baseTemp + off.tempOff + (Math.random() - 0.5) * 0.5;

      // Inject anomaly
      if (mi === ANOMALY_MODULE && ci === ANOMALY_CELL) {
        temperature = _baseTemp + 16 + Math.sin(_tickCount * 0.1) * 3;
        voltage = baseVoltage - 0.18;
      }

      return {
        id: `M${mi + 1}-C${ci + 1}`,
        moduleId: mi + 1,
        cellIndex: ci + 1,
        voltage: Math.round(voltage * 1000) / 1000,
        temperature: Math.round(temperature * 10) / 10,
        status: getStatus(voltage, temperature),
        zScore: 0, // computed server-side; 0 in fallback mode
      };
    });

    const avgVoltage = cells.reduce((s, c) => s + c.voltage, 0) / cells.length;
    const avgTemp = cells.reduce((s, c) => s + c.temperature, 0) / cells.length;
    const hasWarning = cells.some((c) => c.status !== "normal");
    const hasCritical = cells.some((c) => c.status === "critical");

    return {
      id: mi + 1,
      name: `Module ${mi + 1}`,
      cells,
      avgVoltage: Math.round(avgVoltage * 1000) / 1000,
      avgTemp: Math.round(avgTemp * 10) / 10,
      status: hasCritical ? "critical" : hasWarning ? "warning" : "normal",
    };
  });

  const allCells = modules.flatMap((m) => m.cells);
  const avgTemp = allCells.reduce((s, c) => s + c.temperature, 0) / allCells.length;
  const packVoltage = modules.reduce((s, m) => s + m.avgVoltage * CELLS_PER_MODULE, 0);
  const power = (packVoltage * current) / 1000;

  const metrics: PackMetrics = {
    stateOfCharge: Math.round(_soc * 10) / 10,
    stateOfHealth: Math.round(_soh * 10) / 10,
    packVoltage: Math.round(packVoltage * 10) / 10,
    current: Math.round(current * 10) / 10,
    power: Math.round(power * 10) / 10,
    avgTemperature: Math.round(avgTemp * 10) / 10,
    maxTemperature: Math.round(Math.max(...allCells.map((c) => c.temperature)) * 10) / 10,
    minTemperature: Math.round(Math.min(...allCells.map((c) => c.temperature)) * 10) / 10,
    cycleCount: _cycleCount,
    timestamp: Date.now(),
  };

  return { metrics, modules };
}

export function buildHistoryPoint(snapshot: TelemetrySnapshot, label: string) {
  const { metrics } = snapshot;
  return {
    time: label,
    soc: metrics.stateOfCharge,
    soh: metrics.stateOfHealth,
    voltage: metrics.packVoltage,
    current: Math.abs(metrics.current),
    avgTemp: metrics.avgTemperature,
    power: Math.abs(metrics.power),
  };
}
