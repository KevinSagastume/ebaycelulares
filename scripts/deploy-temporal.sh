#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PADRE="$(dirname "$ROOT")"
DATA="$ROOT/.data"
CLOUDFLARED="$ROOT/bin/cloudflared"
LOG_TUNNEL="$DATA/logs/cloudflared.log"
PID_TUNNEL="$DATA/cloudflared.pid"
URL_FILE="$DATA/url-publica.txt"
DESTINO="$PADRE/TiendaCellPhone-spa-netlify"
ZIP="$PADRE/TiendaCellPhone-spa-netlify.zip"
DB="fpi-imagenes"

if ! command -v npm >/dev/null 2>&1 && [ -x /home/kevin/.local/bin/npm ]; then
  export PATH="/home/kevin/.local/bin:$PATH"
fi

mkdir -p "$ROOT/bin" "$DATA/logs"

case "$(uname -m)" in
  x86_64 | amd64) ARQ="amd64" ;;
  aarch64 | arm64) ARQ="arm64" ;;
  *)
    echo "Arquitectura no soportada: $(uname -m)" >&2
    exit 1
    ;;
esac

if [ ! -x "$CLOUDFLARED" ]; then
  echo "Descargando cloudflared ($ARQ) dentro del proyecto..."
  curl -fL --retry 3 --connect-timeout 15 \
    -o "$CLOUDFLARED" \
    "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-$ARQ"
  chmod +x "$CLOUDFLARED"
fi

echo "1/6 Levantando PouchDB-server..."
bash "$ROOT/scripts/start-couchdb.sh"

echo "2/6 Inicializando base, CORS y anuncios..."
node "$ROOT/scripts/init-couchdb.mjs"

host_de() {
  printf '%s' "$1" | sed -E 's#^https://([^/]+).*#\1#'
}

verificar_url() {
  local url="$1" host ip
  host="$(host_de "$url")"
  if curl -fsS --max-time 12 "$url/$DB/_all_docs?limit=1" >/dev/null 2>&1; then
    return 0
  fi
  # En equipos con Tailscale que sobreescribe resolv.conf, resolver a mano.
  if command -v dig >/dev/null 2>&1; then
    ip="$(dig +short @1.1.1.1 "$host" 2>/dev/null | grep -E '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$' | head -1 || true)"
    if [ -n "$ip" ]; then
      if curl -fsS --max-time 12 --resolve "$host:443:$ip" \
        "$url/$DB/_all_docs?limit=1" >/dev/null 2>&1; then
        return 0
      fi
    fi
  fi
  return 1
}

detener_tunel() {
  if [ -f "$PID_TUNNEL" ]; then
    local pid
    pid="$(cat "$PID_TUNNEL" 2>/dev/null || true)"
    if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
      kill "$pid" 2>/dev/null || true
      sleep 1
    fi
  fi
}

URL=""
echo "3/6 Preparando quick tunnel HTTPS..."
if [ -f "$PID_TUNNEL" ] && [ -s "$URL_FILE" ]; then
  PID_ACTUAL="$(cat "$PID_TUNNEL" 2>/dev/null || true)"
  URL_GUARDADA="$(cat "$URL_FILE" 2>/dev/null || true)"
  if [ -n "$PID_ACTUAL" ] && kill -0 "$PID_ACTUAL" 2>/dev/null &&
    [ -n "$URL_GUARDADA" ] && verificar_url "$URL_GUARDADA"; then
    URL="$URL_GUARDADA"
    echo "Reutilizando túnel activo: $URL"
  else
    detener_tunel
  fi
fi

if [ -z "$URL" ]; then
  for intento in 1 2 3 4 5; do
    detener_tunel
    : >"$LOG_TUNNEL"
    nohup setsid "$CLOUDFLARED" tunnel --no-autoupdate \
      --url http://127.0.0.1:5984 >"$LOG_TUNNEL" 2>&1 < /dev/null &
    echo $! >"$PID_TUNNEL"

    for _ in $(seq 1 45); do
      URL="$(grep -oE 'https://[a-z0-9-]+\.trycloudflare\.com' "$LOG_TUNNEL" | tail -1 || true)"
      [ -n "$URL" ] && break
      if grep -q '429' "$LOG_TUNNEL" 2>/dev/null; then break; fi
      PID_ACTUAL="$(cat "$PID_TUNNEL" 2>/dev/null || true)"
      if [ -z "$PID_ACTUAL" ] || ! kill -0 "$PID_ACTUAL" 2>/dev/null; then break; fi
      sleep 1
    done

    if grep -q '429' "$LOG_TUNNEL" 2>/dev/null; then
      echo "Cloudflare devolvió 429 (intento $intento/5); reintentando..."
      URL=""
      detener_tunel
      sleep $((intento * 6))
      continue
    fi

    if [ -n "$URL" ]; then
      break
    fi
    echo "Sin URL aún (intento $intento/5). Revisando log..."
    tail -15 "$LOG_TUNNEL" >&2 || true
    detener_tunel
    sleep $((intento * 4))
  done
fi

if [ -z "$URL" ]; then
  echo "No se pudo aprovisionar el quick tunnel. Revisa $LOG_TUNNEL" >&2
  exit 1
fi

printf '%s' "$URL" >"$URL_FILE"
echo "URL pública: $URL"

echo "4/6 Verificando catálogo a través del túnel..."
OK=0
for _ in $(seq 1 12); do
  if verificar_url "$URL"; then
    OK=1
    break
  fi
  sleep 2
done
if [ "$OK" -ne 1 ]; then
  echo "La URL $URL no respondió con el catálogo; revisa DNS/túnel" >&2
  tail -30 "$LOG_TUNNEL" >&2 || true
  exit 1
fi

echo "5/6 Compilando SPA con VITE_COUCHDB_URL=$URL"
cd "$ROOT"
export VITE_COUCHDB_URL="$URL"
export VITE_COUCHDB_DB="$DB"
npm run build

echo "6/6 Preparando carpeta y ZIP para Netlify..."
rm -rf "$DESTINO" "$ZIP"
mkdir -p "$DESTINO"
cp -a "$ROOT/dist/spa/." "$DESTINO/"
(cd "$PADRE" && zip -qr "$(basename "$ZIP")" "$(basename "$DESTINO")")

echo
echo "============================================================"
echo "URL pública de CouchDB: $URL"
echo "Carpeta para Netlify:   $DESTINO"
echo "ZIP para drag & drop:   $ZIP"
echo "AVISO: la URL del quick tunnel cambia cada vez que se reinicia."
echo "============================================================"
