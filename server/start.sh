#!/bin/bash
# Start the BMW HV Storage telemetry server
# Usage: ./start.sh [port]

PORT=${1:-8000}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "▶  BMW HV Storage Monitor — Telemetry Server"
echo "   Port: $PORT"
echo "   Docs: http://localhost:$PORT/docs"
echo "   WS:   ws://localhost:$PORT/ws/telemetry"
echo ""

cd "$SCRIPT_DIR"

# Install deps if needed
if ! python3 -c "import fastapi, uvicorn, numpy" 2>/dev/null; then
  echo "Installing dependencies..."
  pip install -r requirements.txt --break-system-packages -q
fi

python3 -m uvicorn main:app --host 0.0.0.0 --port "$PORT" --reload
