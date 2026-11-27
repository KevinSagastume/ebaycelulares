#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA="$ROOT/.data"
BIN="$ROOT/node_modules/.bin/pouchdb-server"
PID_FILE="$DATA/pouchdb.pid"
LOG_DIR="$DATA/logs"
URL="http://127.0.0.1:5984/"

mkdir -p "$DATA/pouchdb" "$LOG_DIR"

if curl -fsS --max-time 3 "$URL" >/dev/null 2>&1; then
  echo "PouchDB-server ya está respondiendo en $URL"
  exit 0
fi

if [ ! -x "$BIN" ]; then
  echo "No encontré $BIN; ejecuta npm install primero" >&2
  exit 1
fi

if [ -f "$PID_FILE" ]; then
  PID_ANTERIOR="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [ -n "$PID_ANTERIOR" ] && kill -0 "$PID_ANTERIOR" 2>/dev/null; then
    echo "Hay un proceso previo (PID $PID_ANTERIOR) pero no responde; lo detengo"
    kill "$PID_ANTERIOR" 2>/dev/null || true
    sleep 1
  fi
fi

# PouchDB escribe log.txt en el directorio de trabajo: aislarlo en .data.
cd "$DATA"
# setsid desacopla el proceso del grupo del shell para que sobreviva al comando.
nohup setsid "$BIN" \
  --dir "$DATA/pouchdb" \
  --config "$DATA/pouchdb-config.json" \
  --port 5984 \
  --host 127.0.0.1 \
  >"$LOG_DIR/pouchdb.log" 2>&1 < /dev/null &
echo $! >"$PID_FILE"

for _ in $(seq 1 30); do
  if curl -fsS --max-time 2 "$URL" >/dev/null 2>&1; then
    echo "PouchDB-server listo en $URL (PID $(cat "$PID_FILE"))"
    exit 0
  fi
  sleep 1
done

echo "PouchDB-server no respondió en 30 s. Últimas líneas del log:" >&2
tail -40 "$LOG_DIR/pouchdb.log" >&2 || true
exit 1
