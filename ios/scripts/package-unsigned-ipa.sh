#!/usr/bin/env bash
# Empaqueta una app iOS ya compilada (Toledot.app o .xcarchive) en un .ipa SIN FIRMAR.
# Uso: package-unsigned-ipa.sh <ruta/Toledot.app | ruta/Toledot.xcarchive> [salida.ipa]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
INPUT="${1:-$ROOT/build/DerivedData/Build/Products/Release-iphoneos/Toledot.app}"
OUTPUT="${2:-$ROOT/dist/Toledot-unsigned.ipa}"
case "$OUTPUT" in
  /*) ;;
  *) OUTPUT="$PWD/$OUTPUT" ;;
esac

APP=""
if [[ -d "$INPUT" && "$INPUT" == *.app ]]; then
  APP="$INPUT"
elif [[ -d "$INPUT" ]]; then
  APP="$(find "$INPUT/Products" -maxdepth 3 -type d -name 'Toledot.app' 2>/dev/null | head -n 1 || true)"
fi
if [[ -z "$APP" || ! -d "$APP" ]]; then
  echo "No se encontró Toledot.app en $INPUT" >&2
  exit 1
fi
if [[ ! -f "$APP/Info.plist" ]]; then
  echo "La app compilada no contiene Info.plist: $APP" >&2
  exit 1
fi
if [[ ! -f "$APP/web/index.html" || ! -f "$APP/web/data/bible.json" ]]; then
  echo "La app compilada no incluye la SPA offline completa (web/index.html y web/data/bible.json)." >&2
  exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/Payload" "$(dirname "$OUTPUT")"
cp -R "$APP" "$TMP/Payload/Toledot.app"

rm -f "$OUTPUT"
(cd "$TMP" && zip -qry "$OUTPUT" Payload)
echo "IPA sin firmar: $OUTPUT"
ls -lh "$OUTPUT"
shasum -a 256 "$OUTPUT"
