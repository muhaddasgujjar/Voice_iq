#!/bin/bash
set -e

# Activate the Nixpacks-created virtualenv
export PATH="/opt/venv/bin:$PATH"

echo "[VoiceIQ] Python: $(python --version 2>&1)"
echo "[VoiceIQ] Working dir: $PWD"
echo "[VoiceIQ] PORT: ${PORT:-8000}"
echo "[VoiceIQ] Initializing database..."

# Initialize / migrate database (fail fast if DB unreachable)
python -c "from database import init_db; init_db()" || { echo "[VoiceIQ] DB init failed, retrying in 5s..."; sleep 5; python -c "from database import init_db; init_db()"; }

echo "[VoiceIQ] Database ready."
echo "[VoiceIQ] Starting API server..."

# Start LiveKit agent worker in background after a short delay
# so the API health-check passes before agent imports heavy models
(sleep 30 && echo "[VoiceIQ] Starting agent worker..." && python agent/main.py start) &

# Start FastAPI server — foreground, Railway health-checks this port
exec python -m uvicorn api.main:app \
  --host 0.0.0.0 \
  --port "${PORT:-8000}" \
  --workers 1
