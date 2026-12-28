#!/usr/bin/env bash
# Compila Toledot para iOS y genera un .ipa SIN FIRMAR.
# Pensado para macOS con Xcode y XcodeGen (o para el runner macOS de GitHub Actions).
#
# Uso:
#   ./scripts/build-ipa.sh
#
# Variables opcionales:
#   SKIP_NPM_INSTALL=1   omite «npm ci» (útil si las dependencias ya están instaladas)
#   OUTPUT               ruta del .ipa (por defecto dist/Toledot-unsigned.ipa)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if ! command -v xcodebuild >/dev/null 2>&1; then
  echo "xcodebuild no está disponible. Este script debe ejecutarse en macOS con Xcode." >&2
  exit 1
fi
if ! command -v xcodegen >/dev/null 2>&1; then
  echo "Falta XcodeGen. Instálalo con: brew install xcodegen" >&2
  exit 1
fi

echo "1/5 Instalando dependencias de la SPA…"
if [[ "${SKIP_NPM_INSTALL:-0}" != "1" ]]; then
  npm ci
fi

echo "2/5 Construyendo la SPA offline…"
npm run build:web

echo "3/5 Generando el proyecto Xcode…"
rm -rf "$ROOT/native/Resources/web"
mkdir -p "$ROOT/native/Resources"
cp -R "$ROOT/dist/web" "$ROOT/native/Resources/web"
xcodegen generate

echo "4/5 Compilando sin firma…"
DERIVED="$ROOT/build/DerivedData"
rm -rf "$ROOT/build"
xcodebuild \
  -project "$ROOT/Toledot.xcodeproj" \
  -scheme Toledot \
  -configuration Release \
  -sdk iphoneos \
  -destination "generic/platform=iOS" \
  -derivedDataPath "$DERIVED" \
  CODE_SIGNING_ALLOWED=NO \
  CODE_SIGNING_REQUIRED=NO \
  CODE_SIGN_IDENTITY="" \
  DEVELOPMENT_TEAM="" \
  build

APP="$DERIVED/Build/Products/Release-iphoneos/Toledot.app"
if [[ ! -d "$APP" ]]; then
  echo "No se generó Toledot.app en $APP" >&2
  exit 1
fi

echo "5/5 Empaquetando el .ipa…"
bash "$ROOT/scripts/package-unsigned-ipa.sh" "$APP" "${OUTPUT:-$ROOT/dist/Toledot-unsigned.ipa}"
