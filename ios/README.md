# Toledot para iOS (solo dispositivos Apple)

Proyecto **independiente** de Toledot para iPhone/iPad. Todo lo relacionado con Apple
vive únicamente en esta carpeta (`ios/`): no importa archivos de la app web ni de
Android, y los cambios que se hagan aquí no afectan a la web (`src/`) ni a la APK
(`android/`).

- **Aplicación web + APK Android 1.3.0:** quedan congeladas en la raíz del repositorio
  y marcadas con la etiqueta `web-android-1.3.0`.
- **App iOS:** `ios/` (este directorio) + el flujo de GitHub Actions
  `.github/workflows/ios-ipa.yml` (GitHub exige que los workflows estén en la raíz).

## Cómo funciona

- La SPA offline (interfaz, genealogías y Biblia RVR1960 completa) se construye con
  Vite y se empaqueta dentro de la app (`Toledot.app/web/`).
- La app nativa es un `WKWebView` en Swift que sirve esos archivos desde el esquema
  local `toledot://app/`, sin red, sin servidor y sin permisos de Internet.
- Copia de seguridad: «Mi espacio → Copia de seguridad → Exportar» abre el selector
  nativo de iOS para guardar el JSON; «Restaurar una copia» abre el selector de
  archivos de iOS.
- Los datos personales (favoritos, notas, colecciones, planes, historial) se guardan
  en el `localStorage` del `WKWebView` dentro del teléfono.
- Gestos: deslizar desde el borde izquierdo hacia atrás funciona con el historial de
  navegación de la app.

## Generar el `.ipa` gratis con GitHub Actions

No hace falta Mac ni cuenta de Apple de pago. GitHub te presta un Mac en la nube y
genera un **`.ipa` sin firmar**; luego lo firmas e instalas en tu iPhone con tu Apple ID
gratuito usando **Sideloadly** o **AltStore** desde Windows o Mac.

### 1. Subir el proyecto a GitHub

El repositorio local no tiene remoto todavía. Entra en GitHub, crea un repositorio
(vacío, sin README) y después ejecuta en esta PC:

```bash
cd /home/jjbracho13/toledot
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git push -u origin master --tags
```

Sustituye `TU_USUARIO/TU_REPOSITORIO` por los tuyos. Si GitHub te pide usuario y
contraseña, usa un **token personal (classic o fine-grained con permiso `Contents:
Read and write`)** como contraseña, o ejecuta `gh auth login` primero.

> El plan gratuito de GitHub da minutos de macOS **ilimitados y gratis** en
> repositorios públicos. En repositorios privados se descuentan de los minutos
> incluidos de la cuenta (unos 200 minutos/mes en el plan Free; cada minuto de macOS
> consume más crédito). Un build de Toledot suele tardar entre 3 y 6 minutos.

### 2. Lanzar la compilación

1. Abre el repositorio en GitHub → pestaña **Actions**.
2. Elige **«iOS IPA (sin firmar)»** → **Run workflow** → **Run workflow**.
   También se lanza solo al subir cambios dentro de `ios/`.
3. Espera a que termine (verde). Si falla, abre el paso en rojo: el error de Xcode
   aparece en el registro.
4. En la página del workflow, descarga el artefacto **`Toledot-unsigned-ipa`**.
   GitHub lo entrega como un `.zip`; dentro está **`Toledot-unsigned.ipa`**.

### 3. Firmar e instalar en el iPhone con Apple ID gratuito

Un `.ipa` sin firmar no se instala directamente en un iPhone normal. En Windows o Mac
instala una de estas herramientas:

- **Sideloadly** (sencilla, Windows/macOS): https://sideloadly.io
- **AltStore Classic** (Windows/macOS): https://altstore.io

Pasos con Sideloadly:

1. Conecta el iPhone por cable y confía en la PC.
2. Abre Sideloadly, arrastra `Toledot-unsigned.ipa`, escribe tu **Apple ID**
   (gratuito, sin cuenta de desarrollador de pago) y pulsa **Start**.
3. La primera vez, en el iPhone ve a **Ajustes → General → VPN y gestión de
   dispositivos** y confía en tu Apple ID.
4. Abre Toledot.

Con Apple ID gratuito:

- La app funciona **7 días**; después se abre hasta que la vuelvas a firmar. Sideloadly
  o AltStore permiten refrescarla; al reinstalar encima con el mismo *bundle id*
  (`com.toledot.app`) se conservan los datos locales.
- Solo puedes tener 3 apps firmadas a la vez con un Apple ID gratuito.
- Antes de que caduque, si quieres conservar tus datos, exporta una copia desde
  **Mi espacio → Copia de seguridad**.

Si algún día tienes **Apple Developer Program** (99 USD/año), la misma app se puede
firmar desde Xcode o con un certificado en GitHub Actions y distribuir por TestFlight
o Ad Hoc sin caducidad semanal.

## Compilar en un Mac (opcional)

Requisitos: macOS, Xcode, Node.js 22+ y XcodeGen (`brew install xcodegen`).

```bash
cd ios
./scripts/build-ipa.sh
# Resultado: dist/Toledot-unsigned.ipa
```

Para probar con firma automática gratuita en un Mac: abre `Toledot.xcodeproj` en
Xcode (genéralo antes con los pasos del script), selecciona tu Apple ID en
*Signing & Capabilities*, conecta el iPhone y pulsa **Run**.

## Estructura

```
ios/
├── project.yml                 # Especificación XcodeGen (target, versión, bundle id)
├── package.json                # Dependencias y scripts de la SPA offline
├── vite.config.ts              # Build de la SPA → dist/web
├── index.html                  # Punto de entrada
├── src/                        # SPA offline (páginas, componentes, stores)
├── shared/                     # Copia propia de datos bíblicos y UI compartida
├── assets/icon-ios.svg         # Origen del icono
├── native/
│   ├── Info.plist              # Configuración de la app iOS
│   ├── Toledot/
│   │   ├── ToledotApp.swift
│   │   ├── ToledotViewController.swift   # WKWebView, puentes de copia de seguridad
│   │   ├── AssetSchemeHandler.swift      # Servidor local toledot://app/
│   │   └── Assets.xcassets/              # AppIcon + color de lanzamiento
│   └── Resources/web/          # Generado por el build; no se versiona
├── scripts/
│   ├── build-bible-data.mjs    # Descomprime la Biblia RVR1960 (o RV-SDV como relleno)
│   ├── import-memorizer-rvr1960.mjs # Convierte memorizer-data/rvr1960 al esquema de Toledot
│   ├── build-ipa.sh            # Build completo en Mac (compila y empaqueta)
│   └── package-unsigned-ipa.sh # Empaqueta el .ipa sin firmar
└── dist/                       # Artefactos generados (ignorados por Git)
```

## Cambiar versión

Edita en `project.yml`:

- `MARKETING_VERSION`: versión visible (por ejemplo `1.0.1`).
- `CURRENT_PROJECT_VERSION`: número de build entero (1, 2, 3…).

El identificador de la app es `com.toledot.app`. Si quieres publicar algún día en la
App Store, cámbialo por uno propio antes de subirlo.

## Notas

- Texto bíblico: Reina-Valera 1960 (RVR1960), © 1960 Sociedades Bíblicas en América
  Latina; renovado © 1988 Sociedades Bíblicas Unidas. Uso estrictamente privado y
  personal. El archivo `shared/data/bible/rvr1960.json.gz` no se versiona ni se publica;
  el IPA final debe generar/copiarse solo para uso personal.
- La app no pide permisos de red, cámara, fotos ni ubicación. Todo el contenido viaja
  dentro del `.ipa`.
