#!/usr/bin/env bash
# Construye la APK autónoma de Toledot para Android sin Gradle ni dependencias
# externas: solo el SDK de Android (aapt2, d8, zipalign, apksigner) y un JDK.
# Antes de empaquetar compila la app web offline (interfaz + Biblia RVR1960)
# en app/src/main/assets/www, de modo que la APK funciona sin computadora ni red.
#
# Uso:
#   ./android/build-apk.sh [ruta-de-salida.apk]
#
# Variables opcionales:
#   ANDROID_HOME   directorio del SDK de Android (platforms/android-35 y build-tools/35.0.0)
#   VERSION_NAME   versión visible de la app (por defecto 1.5.8)
#   VERSION_CODE   código de versión entero (por defecto 23)
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MAIN="$ROOT/app/src/main"
BUILD="$ROOT/build"
VERSION_NAME="${VERSION_NAME:-1.5.8}"
VERSION_CODE="${VERSION_CODE:-23}"
OUTPUT="${1:-$ROOT/../dist/Toledot-${VERSION_NAME}.apk}"
OUTPUT="$(realpath -m "$OUTPUT")"

if [[ -z "${ANDROID_HOME:-}" ]]; then
  for candidate in "${ANDROID_SDK_ROOT:-}" "$HOME/Android/Sdk" "/tmp/opencode/android-sdk"; do
    if [[ -n "$candidate" && -d "$candidate/platforms" && -d "$candidate/build-tools" ]]; then
      ANDROID_HOME="$candidate"
      break
    fi
  done
fi
if [[ -z "${ANDROID_HOME:-}" || ! -d "$ANDROID_HOME" ]]; then
  echo "No se encontró el SDK de Android. Define ANDROID_HOME con platforms/android-35 y build-tools/35.0.0." >&2
  exit 1
fi

PREFERRED="$ANDROID_HOME/build-tools/35.0.0"
if [[ -d "$PREFERRED" ]]; then
  BUILD_TOOLS="$PREFERRED"
else
  BUILD_TOOLS="$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)"
fi
if [[ ! -x "$BUILD_TOOLS/aapt2" || ! -x "$BUILD_TOOLS/d8" || ! -x "$BUILD_TOOLS/zipalign" || ! -x "$BUILD_TOOLS/apksigner" ]]; then
  echo "Faltan herramientas de Android en $BUILD_TOOLS (aapt2, d8, zipalign, apksigner)." >&2
  exit 1
fi
ANDROID_JAR="$ANDROID_HOME/platforms/android-35/android.jar"
if [[ ! -f "$ANDROID_JAR" ]]; then
  ANDROID_JAR="$(find "$ANDROID_HOME/platforms" -mindepth 2 -maxdepth 2 -name android.jar | sort -V | tail -1)"
fi
if [[ ! -f "$ANDROID_JAR" ]]; then
  echo "No se encontró android.jar en $ANDROID_HOME/platforms." >&2
  exit 1
fi

# Firma local: se conserva fuera de Git para poder actualizar la app instalada.
KEYSTORE_DIR="$ROOT/keystore"
KEYSTORE_PROPS="$KEYSTORE_DIR/keystore.properties"
if [[ ! -f "$KEYSTORE_PROPS" ]]; then
  mkdir -p "$KEYSTORE_DIR"
  STORE_PASS="$(head -c 48 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 24)"
  keytool -genkeypair -noprompt \
    -keystore "$KEYSTORE_DIR/toledot-release.p12" \
    -storetype PKCS12 \
    -storepass "$STORE_PASS" \
    -alias toledot \
    -keypass "$STORE_PASS" \
    -keyalg RSA -keysize 3072 -validity 10000 \
    -dname "CN=Toledot, OU=Toledot, O=Toledot, L=Local, ST=Local, C=VE" >/dev/null 2>&1
  cat > "$KEYSTORE_PROPS" <<EOF
storeFile=toledot-release.p12
storePassword=$STORE_PASS
keyAlias=toledot
keyPassword=$STORE_PASS
EOF
  chmod 600 "$KEYSTORE_DIR/toledot-release.p12" "$KEYSTORE_PROPS"
fi

prop() {
  local key="$1" file="$2" line
  while IFS= read -r line || [[ -n "$line" ]]; do
    if [[ "$line" == "$key="* ]]; then
      printf '%s' "${line#*=}"
      return 0
    fi
  done < "$file"
  return 1
}
STORE_FILE="$(prop storeFile "$KEYSTORE_PROPS")"
STORE_PASS="$(prop storePassword "$KEYSTORE_PROPS")"
KEY_ALIAS="$(prop keyAlias "$KEYSTORE_PROPS")"
KEY_PASS="$(prop keyPassword "$KEYSTORE_PROPS")"
if [[ "$STORE_FILE" != /* ]]; then
  STORE_FILE="$KEYSTORE_DIR/$STORE_FILE"
fi
if [[ ! -f "$STORE_FILE" ]]; then
  echo "No se encontró el almacén de claves: $STORE_FILE" >&2
  exit 1
fi

echo "1/7 Construyendo la app web offline (interfaz + datos bíblicos)…"
(cd "$ROOT/.." && npm run android:web)
if [[ ! -f "$MAIN/assets/www/index.html" || ! -f "$MAIN/assets/www/data/bible.json" ]]; then
  echo "La app web offline no se generó en $MAIN/assets/www." >&2
  exit 1
fi

rm -rf "$BUILD"
mkdir -p "$BUILD/compiled" "$BUILD/gen" "$BUILD/classes" "$BUILD/dex" "$BUILD/apk" "$(dirname "$OUTPUT")"

echo "2/7 Compilando recursos…"
"$BUILD_TOOLS/aapt2" compile --dir "$MAIN/res" -o "$BUILD/compiled/res.zip"

echo "3/7 Enlazando manifiesto, recursos y app web empaquetada…"
"$BUILD_TOOLS/aapt2" link \
  -o "$BUILD/apk/base-unsigned.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$MAIN/AndroidManifest.xml" \
  -R "$BUILD/compiled/res.zip" \
  -A "$MAIN/assets" \
  --java "$BUILD/gen" \
  --min-sdk-version 24 \
  --target-sdk-version 34 \
  --version-code "$VERSION_CODE" \
  --version-name "$VERSION_NAME" \
  --auto-add-overlay

echo "4/7 Compilando Java…"
javac --release 8 -Xlint:-options -cp "$ANDROID_JAR" -d "$BUILD/classes" \
  $(find "$MAIN/java" "$BUILD/gen" -name '*.java')

echo "5/7 Convirtiendo a DEX…"
"$BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --min-api 24 --output "$BUILD/dex" \
  $(find "$BUILD/classes" -name '*.class')

echo "6/7 Empaquetando y alineando…"
cp "$BUILD/apk/base-unsigned.apk" "$BUILD/apk/unaligned.apk"
(cd "$BUILD/dex" && zip -q -j "$BUILD/apk/unaligned.apk" classes.dex)
"$BUILD_TOOLS/zipalign" -f -p 4 "$BUILD/apk/unaligned.apk" "$BUILD/apk/aligned.apk"

echo "7/7 Firmando APK…"
"$BUILD_TOOLS/apksigner" sign \
  --ks "$STORE_FILE" \
  --ks-type PKCS12 \
  --ks-key-alias "$KEY_ALIAS" \
  --ks-pass "pass:$STORE_PASS" \
  --key-pass "pass:$KEY_PASS" \
  --out "$OUTPUT" \
  "$BUILD/apk/aligned.apk"

"$BUILD_TOOLS/apksigner" verify "$OUTPUT"
echo "APK firmada: $OUTPUT"
ls -lh "$OUTPUT"
