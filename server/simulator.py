"""
Battery pack simulator — Python port of lib/simulator.ts
Adds per-tick z-score anomaly detection via NumPy.
"""

import math
import random
import time

import numpy as np

from models import CellData, ModuleData, PackMetrics, TelemetrySnapshot

# ── Constants ─────────────────────────────────────────────────────────────────
NUM_MODULES = 6
CELLS_PER_MODULE = 12
ANOMALY_MODULE = 3   # 0-indexed → Module 4 in UI
ANOMALY_CELL = 7     # 0-indexed → Cell 8 in UI

# ── Persistent simulation state ───────────────────────────────────────────────
_state = {
    "soc": 78.0,
    "soc_dir": -1,       # -1 = discharging, +1 = charging
    "soh": 94.2,
    "base_temp": 28.0,
    "temp_trend": 0.02,
    "cycle_count": 142,
    "tick": 0,
}

# Fixed per-cell offsets — seeded so they're stable across restarts
rng = random.Random(42)
_cell_offsets = [
    [
        {
            "volt_off": (rng.random() - 0.5) * 0.04,
            "temp_off": (rng.random() - 0.5) * 6.0,
            "drift_dir": 1 if rng.random() > 0.5 else -1,
        }
        for _ in range(CELLS_PER_MODULE)
    ]
    for _ in range(NUM_MODULES)
]


# ── Helpers ───────────────────────────────────────────────────────────────────
def _soc_to_voltage(soc: float) -> float:
    """Simplified lithium-ion discharge curve."""
    if soc > 80:
        return 4.1 + (soc - 80) * 0.005
    if soc > 20:
        return 3.5 + (soc - 20) * (0.6 / 60)
    return 3.0 + soc * 0.025


def _compute_z_scores(values: list[float]) -> list[float]:
    arr = np.array(values, dtype=np.float64)
    std = arr.std()
    if std == 0:
        return [0.0] * len(values)
    return ((arr - arr.mean()) / std).tolist()


def _classify_cells(cells: list[dict]) -> list[CellData]:
    """
    Compute z-scores across all cells in a module for both temperature
    and voltage, then derive status from combined score.
    """
    temps = [c["temperature"] for c in cells]
    volts = [c["voltage"] for c in cells]

    temp_z = _compute_z_scores(temps)
    volt_z = _compute_z_scores(volts)

    result: list[CellData] = []
    for i, c in enumerate(cells):
        tz = temp_z[i]
        vz = volt_z[i]

        # Weighted combined anomaly score — temp contributes more
        z_score = round(tz * 0.7 + abs(vz) * 0.3, 3)

        if abs(tz) > 3.0 or abs(vz) > 3.0:
            status = "critical"
        elif abs(tz) > 2.0 or abs(vz) > 2.0:
            status = "warning"
        else:
            status = "normal"

        result.append(CellData(
            id=c["id"],
            module_id=c["module_id"],
            cell_index=c["cell_index"],
            voltage=c["voltage"],
            temperature=c["temperature"],
            status=status,
            z_score=z_score,
        ))
    return result


# ── Main tick ─────────────────────────────────────────────────────────────────
def tick() -> TelemetrySnapshot:
    s = _state
    s["tick"] += 1
    t = s["tick"]

    # ── Advance SoC ──────────────────────────────────────────────────────────
    s["soc"] += s["soc_dir"] * (0.05 + random.random() * 0.03)
    if s["soc"] <= 15:
        s["soc_dir"] = 1
        s["cycle_count"] += 1
    if s["soc"] >= 95:
        s["soc_dir"] = -1
    s["soc"] = max(5.0, min(100.0, s["soc"]))

    # ── Base temperature drifts with load ────────────────────────────────────
    if s["soc_dir"] == -1:
        s["base_temp"] += s["temp_trend"]
    else:
        s["base_temp"] -= s["temp_trend"] * 0.5
    s["base_temp"] = max(22.0, min(45.0, s["base_temp"]))

    base_voltage = _soc_to_voltage(s["soc"])
    current = (
        -(80 + math.sin(t * 0.05) * 15 + (random.random() - 0.5) * 5)
        if s["soc_dir"] == -1
        else (45 + math.sin(t * 0.03) * 10)
    )

    # ── Build cells ──────────────────────────────────────────────────────────
    modules: list[ModuleData] = []

    for mi in range(NUM_MODULES):
        raw_cells = []
        for ci in range(CELLS_PER_MODULE):
            off = _cell_offsets[mi][ci]

            # Drift the voltage offset slowly
            off["volt_off"] += off["drift_dir"] * 0.0001
            if abs(off["volt_off"]) > 0.05:
                off["drift_dir"] *= -1

            voltage = base_voltage + off["volt_off"] + (random.random() - 0.5) * 0.003
            temperature = s["base_temp"] + off["temp_off"] + (random.random() - 0.5) * 0.5

            # Inject persistent anomaly — detected statistically, not hardcoded
            if mi == ANOMALY_MODULE and ci == ANOMALY_CELL:
                temperature = s["base_temp"] + 16 + math.sin(t * 0.1) * 3
                voltage = base_voltage - 0.18

            raw_cells.append({
                "id": f"M{mi + 1}-C{ci + 1}",
                "module_id": mi + 1,
                "cell_index": ci + 1,
                "voltage": round(voltage, 3),
                "temperature": round(temperature, 1),
            })

        classified = _classify_cells(raw_cells)

        avg_voltage = round(sum(c.voltage for c in classified) / len(classified), 3)
        avg_temp = round(sum(c.temperature for c in classified) / len(classified), 1)

        has_critical = any(c.status == "critical" for c in classified)
        has_warning = any(c.status == "warning" for c in classified)
        mod_status = "critical" if has_critical else "warning" if has_warning else "normal"

        modules.append(ModuleData(
            id=mi + 1,
            name=f"Module {mi + 1}",
            cells=classified,
            avg_voltage=avg_voltage,
            avg_temp=avg_temp,
            status=mod_status,
        ))

    # ── Pack-level metrics ───────────────────────────────────────────────────
    all_cells = [c for m in modules for c in m.cells]
    all_temps = [c.temperature for c in all_cells]
    pack_voltage = round(sum(m.avg_voltage * CELLS_PER_MODULE for m in modules), 1)
    power = round((pack_voltage * current) / 1000, 1)

    metrics = PackMetrics(
        state_of_charge=round(s["soc"], 1),
        state_of_health=round(s["soh"], 1),
        pack_voltage=pack_voltage,
        current=round(current, 1),
        power=power,
        avg_temperature=round(sum(all_temps) / len(all_temps), 1),
        max_temperature=round(max(all_temps), 1),
        min_temperature=round(min(all_temps), 1),
        cycle_count=s["cycle_count"],
        timestamp=int(time.time() * 1000),
    )

    return TelemetrySnapshot(metrics=metrics, modules=modules)
