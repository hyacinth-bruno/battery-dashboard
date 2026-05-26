from pydantic import BaseModel


class CellData(BaseModel):
    id: str
    module_id: int
    cell_index: int
    voltage: float
    temperature: float
    status: str  # "normal" | "warning" | "critical"
    z_score: float


class ModuleData(BaseModel):
    id: int
    name: str
    cells: list[CellData]
    avg_voltage: float
    avg_temp: float
    status: str


class PackMetrics(BaseModel):
    state_of_charge: float
    state_of_health: float
    pack_voltage: float
    current: float
    power: float
    avg_temperature: float
    max_temperature: float
    min_temperature: float
    cycle_count: int
    timestamp: int


class TelemetrySnapshot(BaseModel):
    metrics: PackMetrics
    modules: list[ModuleData]
