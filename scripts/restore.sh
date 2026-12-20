#!/usr/bin/env bash
# Restaura una copia de seguridad de Toledot en la base de datos Docker.
# Uso: bash scripts/restore.sh backups/toledot-AAAAMMDD-HHMMSS.sql.gz
set -euo pipefail

cd "$(dirname "$0")/.."
FILE="${1:-}"
if [ -z "$FILE" ] || [ ! -f "$FILE" ]; then
  echo "Uso: bash scripts/restore.sh <archivo.sql.gz>" >&2
  echo "Copias disponibles:" >&2
  ls -1t backups/toledot-*.sql.gz 2>/dev/null | head -10 >&2 || true
  exit 1
fi

# Usa sudo si el usuario actual no tiene acceso al demonio de Docker.
DOCKER="docker"
if ! docker info >/dev/null 2>&1; then
  DOCKER="sudo docker"
fi

echo "Restaurando $FILE en la base de datos toledot…"
if [[ "$FILE" == *.gz ]]; then
  gzip -dc "$FILE" | $DOCKER compose exec -T db psql -v ON_ERROR_STOP=1 -U toledot -d toledot
else
  $DOCKER compose exec -T db psql -v ON_ERROR_STOP=1 -U toledot -d toledot < "$FILE"
fi

echo "Restauración completada. Reinicia la app si estaba en marcha:"
echo "  sudo docker compose restart app"
