"""
BMW HV Storage Monitor — FastAPI telemetry server

Endpoints:
  WS  /ws/telemetry        — live push, 1.2s cadence
  GET /snapshot            — single snapshot (REST fallback / health check)
  GET /health              — liveness probe
  GET /docs                — auto-generated OpenAPI docs (FastAPI default)
"""

import asyncio
import logging

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from simulator import tick

logging.basicConfig(level=logging.INFO, format="%(asctime)s  %(levelname)s  %(message)s")
log = logging.getLogger(__name__)

app = FastAPI(
    title="BMW HV Storage Telemetry API",
    description="Real-time battery pack telemetry for high-voltage storage systems",
    version="0.1.0",
)

# Allow the Next.js dev server (port 3000) to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_methods=["*"],
    allow_headers=["*"],
)

TICK_INTERVAL = 1.2  # seconds


# ── WebSocket — primary live feed ─────────────────────────────────────────────
@app.websocket("/ws/telemetry")
async def telemetry_stream(websocket: WebSocket):
    await websocket.accept()
    client = websocket.client
    log.info("Client connected: %s:%s", client.host, client.port)

    try:
        while True:
            snapshot = tick()
            await websocket.send_text(snapshot.model_dump_json())
            await asyncio.sleep(TICK_INTERVAL)
    except WebSocketDisconnect:
        log.info("Client disconnected: %s:%s", client.host, client.port)
    except Exception as e:
        log.error("WebSocket error: %s", e)


# ── REST snapshot — fallback / testing ───────────────────────────────────────
@app.get("/snapshot", summary="Single telemetry snapshot")
async def get_snapshot():
    """Returns one tick of telemetry. Useful for testing without a WebSocket client."""
    return tick()


# ── Health probe ──────────────────────────────────────────────────────────────
@app.get("/health", summary="Liveness probe")
async def health():
    return {"status": "ok"}
