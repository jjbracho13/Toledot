#!/usr/bin/env bash
# Copia de seguridad de la base de datos de Toledot (PostgreSQL en Docker).
# Uso: bash scripts/backup.sh [directorio_destino]
set -euo pipefail

cd "$(dirname "$0")/.."
DEST="${1:-backups}"
mkdir -p "$DEST"
STAMP="$(date +%Y%m%d-%H%M%S)"
FILE="$DEST/toledot-$STAMP.sql.gz"

# Usa sudo si el usuario actual no tiene acceso al demonio de Docker.
DOCKER="docker"
if ! docker info >/dev/null 2>&1; then
  DOCKER="sudo docker"
fi

echo "Creando copia de seguridad en $FILE…"
$DOCKER compose exec -T db pg_dump -U toledot -d toledot --clean --if-exists \
  | gzip -9 > "$FILE"

# Verificar que el volcado no esté vacío y contenga las tablas clave.
if [ ! -s "$FILE" ]; then
  echo "Error: la copia está vacía." >&2
  rm -f "$FILE"
  exit 1
fi
if [ "$(gzip -dc "$FILE" | grep -c "CREATE TABLE.*people")" -eq 0 ]; then
  echo "Error: la copia no parece contener la tabla people." >&2
  exit 1
fi

echo "Copia completada: $(du -h "$FILE" | cut -f1) en $FILE"
echo "Conservando las últimas 10 copias en $DEST…"
ls -1t "$DEST"/toledot-*.sql.gz 2>/dev/null | tail -n +11 | xargs -r rm -f
