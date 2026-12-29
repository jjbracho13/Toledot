# Toledot — Genealogías de la Biblia

Aplicación web progresiva (PWA) y multiusuario para explorar **todas las genealogías de la Biblia**: personajes, padres, madres, cónyuges, hijos, descendientes, edades al morir, años de vida, linajes completos, lugares, cronología y las citas bíblicas que respaldan cada dato.

> «Estas son las generaciones…» — Génesis 2:4

---

## ¿Qué incluye?

### Contenido bíblico

- **541 personajes** de toda la Escritura: patriarcas antediluvianos, tabla de las naciones, patriarcas postdiluvianos, Esaú/Edom, las doce tribus, la casa de Leví, la línea davídica, reyes de Judá e Israel, jueces, Rut, profetas, exilio, apóstoles y familias del Nuevo Testamento.
- **1 186 citas bíblicas** enlazadas al pasaje exacto (libro, capítulo y versículos), con apertura directa en el lector bíblico interno de Toledot.
- **Biblia completa integrada** (`/biblia`): 66 libros, 1 189 capítulos y 31 104 versículos de la **Reina-Valera 1960 (RVR1960)** (uso privado y personal), de Génesis a Apocalipsis, con navegación por libro y capítulo, un selector de versículos con la misma rejilla desplegable que los capítulos para elegir varios versículos continuos (por ejemplo 22, 23 y 24) o alternados (por ejemplo 22 y 25) pulsando, con Mayús + clic o arrastrando el cursor o el dedo sobre la rejilla, aplicando el filtro a la lectura al instante, con capítulos anterior/siguiente y resaltado del pasaje citado. Sin anuncios, sin rastreadores y sin salir de la aplicación.
- **46 matrimonios**, **26 acontecimientos cronológicos**, **37 lugares** y **8 linajes curados**.
- **3 planes de estudio** de siete días con pasos, enfoque, descripción y citas verificadas.
- **Edades y años de vida** tal como los declara el texto. Cuando la Biblia no revela una edad se indica «No revelado». Las edades deducidas se marcan con `ageEstimated` y se muestran con «≈».
- **Desambiguación y etiquetas**: personajes homónimos explican su identidad (`disambiguation`) y 98 personajes tienen etiquetas temáticas (rey, profeta, mujer, apóstol, juez…).

### Visualización e interacción

- **Árbol genealógico interactivo** por personaje: descendencia y ascendencia, con diseños vertical, horizontal y radial, desplazamiento, zoom (rueda, botones y teclado) y selección de nodos.
- **Línea de tiempo de coetáneos** para situar a cada personaje junto a quienes vivieron cerca de su época.
- **Genealogías en paralelo** (`/genealogias`): compara varios linajes lado a lado, incluidos Mateo 1 y Lucas 3.
- **Lector bíblico interno** (`/biblia/[libro]/[capítulo]`): lectura de la Biblia completa por capítulos, navegación entre capítulos y libros, índice de los 66 libros, anclas por versículo (`#v7`), pasaje destacado (`?v=7-10`) y selección múltiple de versículos continuos o alternados aplicada al instante, también arrastrando el cursor sobre la rejilla (o el dedo en pantalla táctil) (`?v=22-24,28&filtrar=1`). Las citas de personajes, lugares, cronología, planes y búsqueda abren este lector con el versículo o rango resaltado.
- **Cronología con cuatro sistemas**: AM bíblico, Ussher, Septuaginta (LXX) y cronología arqueológica, con conmutador (`?sistema=`).
- **Mapa geográfico real** (`/lugares`) con Leaflet y OpenStreetMap, agrupación de marcadores (clústeres), popups con enlace a la ficha, filtro por región y vista esquemática SVG alternativa (`?mapa=esquematico`).
- **Árbol genealógico unificado** (`/arbol`): red completa por generaciones con filtro por linaje, descendencia desde cualquier personaje, filtro por testamento y ruta destacada entre dos personajes.
- **Calculadora de parentesco** (`/parentesco`): ruta más corta paso a paso entre dos personajes, con resumen de la relación.
- **Ficha completa**: quién fue, significado del nombre, familia, antepasados, descendencia, datos vitales, linajes, lugares, citas y homónimos.
- **Compartir**: copiar enlace, Web Share / compartir nativo, impresión con estilos propios e imagen Open Graph dinámica por personaje.

### Estudio personal y multiusuario

- **Cuentas** con registro, inicio de sesión y cierre de sesión; contraseñas cifradas con bcrypt y sesiones JWT en cookie `httpOnly`.
- **Favoritos** por personaje.
- **Notas privadas** por personaje; cada nota puede hacerse **pública** para mostrarse en la ficha del personaje con el nombre de su autor.
- **Colecciones** propias (privadas o públicas) con descripción y personajes añadidos desde la ficha o desde la colección.
- **Progreso en planes de estudio**: marcar/desmarcar pasos leídos con porcentaje completado.
- **Mi espacio** (`/mi-espacio`): resumen y gestión de favoritos, notas, colecciones, planes y ajustes de cuenta (nombre, correo y cambio de contraseña).
- **Administración** (`/admin`): el primer usuario registrado o los correos de `ADMIN_EMAILS` obtienen el rol `admin`; pueden cambiar roles y eliminar usuarios.

### Búsqueda y descubrimiento

- **Buscador global** (botón de la cabecera, `⌘K` / `Ctrl+K`) que busca a la vez **personajes y texto bíblico**: sugiere fichas, versículos por referencia y coincidencias de palabras o frases, con respaldo local para personajes sin conexión.
- **`/buscar` con modo «Todo» y pestañas especializadas**:
  - **Todo** (por defecto): si escribes una referencia como `Apocalipsis 1:7` abre directamente el texto bíblico; si escribes una palabra o frase como `nubes`, muestra personajes y todas las coincidencias en el texto bíblico (con enlace a la lista completa).
  - **Personajes**: búsqueda tolerante a acentos y erratas (`pg_trgm` + normalización + corrección por distancia de edición para nombres como `matuzalen` → Matusalén o `dabid` → David), filtros por testamento, género, edad y etiqueta, y ordenación por relevancia, nombre, nacimiento o longevidad.
  - **Texto bíblico**: reconoce referencias como `Juan 3:16`, `Apocalipsis 1.7`, `1 Samuel 17:4-7` o abreviaturas como `Ap 1:7` y `Sal 23`; busca palabras o frases sin distinguir mayúsculas ni acentos en los 31 104 versículos y resalta las coincidencias aunque el texto original lleve tildes. Primero busca la frase exacta (por ejemplo, `porque de tal manera` encuentra Juan 3:16); si no existe tal cual, prueba todas las palabras, corrige erratas con el vocabulario bíblico (`corrona de justicia` → `corona de justicia`, `misericordya` → `misericordia`), aplica lematización española (`coronas de justicia` encuentra también «corona de justicia») y, como último recurso, muestra coincidencias parciales ordenadas por relevancia (por ejemplo, una frase recordada de forma incompleta como `corona de justicia que le dara el juez justo` encuentra 2 Timoteo 4:8). Muestra avisos claros de corrección o aproximación, filtros por testamento, libro, capítulo y versículo (también sin texto, para abrir un versículo o capítulo por filtros), un índice de **libros con coincidencias** para saltar directamente a un libro, resaltado, paginación de 25 resultados y enlace interno «Leer en contexto» al lector bíblico. Los resultados se ordenan por relevancia: primero los versículos citados en las fichas de personajes (por ejemplo, al buscar `corona` aparece entre los primeros 2 Timoteo 4:8, «la corona de justicia») y después el resto en orden bíblico.
- **Etiquetas populares** y filtro por etiqueta en el directorio (`/personajes?tag=rey`).
- **Historial local de búsquedas** (últimas 8, guardado en el dispositivo, con opción de borrarlo).
- **Enlaces cruzados** entre resultados de personajes y de texto bíblico.

### Calidad técnica

- **TypeScript estricto**, Drizzle ORM + postgres.js, Zod en servidor y Tailwind CSS v4.
- **Validador de datos** (`npm run data:validate`): comprueba IDs únicos, referencias bíblicas válidas, padres/madres existentes, fechas coherentes, citas de lugares y planes.
- **Pruebas unitarias** con Vitest (cronología, parentesco, árbol genealógico, resaltado, referencias y enlaces bíblicos, integridad de los 66 libros, y utilidades).
- **Pruebas de extremo a extremo** con Playwright (46 pruebas): portada, navegación y menú móvil, responsive de 320 a 414 px, búsqueda de personajes y versículos con filtros y paginación, historial, temas, ficha, árbol, árbol unificado, parentesco, cronología, genealogías, lector de la Biblia interna, lugares con mapa real, planes, colecciones, imagen OG, flujo multiusuario, PWA, accesibilidad, 404, robots, sitemaps y JSON-LD.
- **Migración inicial Drizzle** en `drizzle/0000_init_toledot.sql` (11 tablas + extensión `pg_trgm` e índice de búsqueda).
- **Integración continua** en `.github/workflows/ci.yml`: tipos, validación, tests, base de datos PostgreSQL 17, build y E2E.
- **Copias de seguridad** con `scripts/backup.sh` y `scripts/restore.sh`.
- **Endurecimiento**: limitación de peticiones en memoria (API de búsqueda y acciones de autenticación), cabeceras de seguridad, CSP y `poweredByHeader: false`.

### PWA, accesibilidad, SEO e i18n

- **PWA instalable**: manifiesto con accesos directos (Biblia, buscar, linajes, genealogías, cronología, lugares, parentesco, planes), iconos, service worker v12 con precarga de la página offline, del índice de personajes y del índice bíblico.
- **Sin conexión**: navegaciones con red primero y respaldo cacheado; `/offline.html` permite buscar en el índice local de 541 personajes; el buscador rápido (`⌘K`) también usa ese índice si la API no responde.
- **Diseño responsive**: verificado de 320 a 414 px sin desbordamiento horizontal; en móvil la cabecera compacta el logotipo, el menú lateral, el buscador y la Biblia funcionan al toque (el selector de versículos admite toque simple, arrastre horizontal del dedo para marcar varios, deslizamiento vertical para desplazar y pulsación prolongada + arrastre para marcar en cualquier dirección; con ratón o lápiz el arrastre marca directamente), y genealogías, mapa esquemático y árbol interactivo se desplazan dentro de su propio panel.
- **Accesibilidad**: enlace «Saltar al contenido principal», foco visible, trampa de foco y cierre con Escape en el menú móvil y el buscador, `aria-current` en la navegación activa, regiones `status`/`alert` y respeto a `prefers-reduced-motion`.
- **Tres temas**: claro, pergamino (sepia) y oscuro, con detección de preferencia del sistema y persistencia local.
- **SEO**: metadatos y canonical por página, Open Graph/Twitter, imagen OG dinámica, JSON-LD (`WebSite`, `WebApplication`, `Person`, `BreadcrumbList`), `robots.txt` y sitemap dividido (`/sitemap.xml` → `/sitemaps/personas.xml`, `linajes.xml`, `biblia.xml`, `estaticas.xml`, `planes.xml`).
- **i18n parcial**: interfaz y datos en español; introducción en inglés en `/en` con enlaces directos y diccionario ligero (`src/lib/i18n.ts`).

---

## Stack

| Capa | Tecnología |
| --- | --- |
| Framework | Next.js 16.5.1 (App Router, React 19, Server Components y Server Actions) |
| Lenguaje | TypeScript estricto |
| Estilos | Tailwind CSS v4 + sistema de diseño propio |
| Base de datos | PostgreSQL 17 (Docker) |
| ORM | Drizzle ORM + postgres.js |
| Validación | Zod |
| Autenticación | JWT firmado con `jose` + contraseñas con `bcryptjs` |
| Iconos | lucide-react |
| Pruebas | Vitest + Playwright |
| Contenedores | Docker + Docker Compose |
| CI | GitHub Actions |

---

## Puesta en marcha local

### 1. Requisitos

- Node.js 22+
- Docker (para la base de datos)

### 2. Instalar dependencias

```bash
npm install
```

Para las pruebas E2E, instala el navegador una sola vez:

```bash
npx playwright install chromium
```

### 3. Variables de entorno

Copia `.env.example` a `.env.local` y ajusta si hace falta:

```env
DATABASE_URL=postgres://toledot:toledot@localhost:5433/toledot
DATABASE_POOL_MAX=10
AUTH_SECRET=un-secreto-largo-y-aleatorio
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Opcional:

- `ADMIN_EMAILS=correo1@ejemplo.com,correo2@ejemplo.com`: correos que reciben rol `admin` al registrarse (además del primer usuario registrado).
- `TOLEDOT_BIBLE_PATH`: ruta alternativa al archivo bíblico comprimido (`rvr1960.json.gz` o `rv-sdv.json.gz`).

### 4. Levantar PostgreSQL

```bash
sudo docker compose up -d db
```

El contenedor se llama `toledot-db` y expone PostgreSQL en `localhost:5433`.

> Si tu usuario forma parte del grupo `docker`, puedes omitir `sudo`.

### 5. Crear el esquema y sembrar los datos

```bash
npm run db:push
npm run db:seed
```

El sembrado es idempotente: actualiza personajes, citas, matrimonios, acontecimientos y versículos sin borrar usuarios, favoritos, notas, colecciones ni progreso.

Alternativa con migraciones (entorno limpio):

```bash
DATABASE_URL=postgres://toledot:toledot@localhost:5433/toledot npm run db:migrate
npm run db:seed
```

### 6. Desarrollo

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

### 7. Producción local

```bash
npm run build
npm start
```

`prebuild` genera automáticamente `public/offline-people.json` (índice de búsqueda sin conexión).

---

## Despliegue completo con Docker

`docker-compose.yml` define tres servicios:

1. **db** — PostgreSQL 17 con volumen persistente y healthcheck.
2. **seed** — crea el esquema (`drizzle-kit push --force`) y siembra los datos; se ejecuta hasta completar.
3. **app** — imagen standalone de Next.js; espera a que `db` esté sana y `seed` termine correctamente.

```bash
export AUTH_SECRET="$(openssl rand -base64 48)"
sudo docker compose up -d --build
```

La aplicación queda en [http://localhost:3000](http://localhost:3000).

> El servicio `seed` vuelve a ejecutarse cada vez que se recrea el contenedor y es seguro hacerlo: no duplica datos ni elimina cuentas.

Para actualizar solo la aplicación tras cambiar código:

```bash
sudo docker compose up -d --build app
```

---

## Aplicación Android (APK) autónoma

La carpeta `android/` contiene una app nativa mínima (WebView + Java, sin Gradle ni dependencias externas) que **lleva Toledot completa dentro de la APK**: interfaz, 541 personajes, linajes, cronología, lugares (mapa esquemático), planes de estudio, buscador y los 31.104 versículos de la Biblia RVR1960. Funciona **sin la computadora, sin servidor y sin conexión a Internet**, y no solicita permisos de red.

```bash
./android/build-apk.sh
# 1) compila la app web offline (offline/ → android/app/src/main/assets/www)
# 2) empaqueta, alinea y firma la APK
# Salida por defecto: dist/Toledot-1.4.0.apk
```

- **Requisitos del teléfono**: Android 7.0 o superior (API 24). No necesita Wi-Fi ni el servidor encendido.
- **Instalación**: copia `dist/Toledot-1.4.0.apk` al teléfono (cable USB, Bluetooth o carpeta de descargas), ábrela y acepta la instalación de aplicaciones desconocidas. Aparece como **Toledot** con su propio icono. Si tenías la 1.3.0 instalada, la 1.4.0 se instala encima y conserva la misma firma.
- **Contenido**: la app sirve sus archivos locales desde `https://appassets.androidplatform.net` mediante `shouldInterceptRequest`, leyendo `assets/www` (incluido `data/bible.json`) sin salir del teléfono.
- **Mi espacio en el teléfono**: favoritos, notas, colecciones, progreso de planes e historial de búsquedas se guardan solo en el almacenamiento local del dispositivo (sin cuentas ni servidor). Desde «Mi espacio → Copia de seguridad» se pueden exportar y restaurar como JSON.
- **Buscador**: referencias bíblicas («Juan 3:16», «Génesis 5»), palabras y frases con corrección de erratas, y personajes con filtros; réplica offline de la búsqueda web.
- **Menú de la app**: `⋮` → «Recargar», «Ir al inicio» y «Acerca de Toledot».
- **Navegación y lectura (1.4.0)**: el botón físico «Atrás» de Android recorre el historial de la app; sin botón extra en la cabecera. La lectura de la Biblia va primero y el selector de versículos queda integrado y plegado dentro del capítulo, con salto automático al versículo filtrado. Los libros del navegador bíblico empiezan plegados y solo se despliegan al pulsarlos. Tarjetas y títulos con tipografía compacta y halo sutil del cursor en equipos con ratón.
- **Compilación**: requiere Node.js (para `npm run android:web`), el SDK de Android (`platforms/android-35`, `build-tools/35.0.0`) y un JDK. El script busca el SDK en `ANDROID_HOME`, `~/Android/Sdk` o `/tmp/opencode/android-sdk`. También acepta `VERSION_NAME` y `VERSION_CODE`:
  ```bash
  VERSION_NAME=1.4.0 VERSION_CODE=5 ./android/build-apk.sh
  ```
- **App web offline**: `npm run android:web` ejecuta `scripts/build-android-web.ts` (descomprime `src/data/bible/rvr1960.json.gz` si existe, o `rv-sdv.json.gz` como respaldo, a `offline/public/data/bible.json`) y compila la SPA React/Vite de `offline/` en `android/app/src/main/assets/www`. Usa rutas con hash (`#/biblia/juan/3`, `#/persona/david`, `#/buscar?q=...`), reutiliza componentes de `src/` y no hace ninguna petición externa.
- **Firma**: la primera compilación crea `android/keystore/toledot-release.p12` y `keystore.properties` (ignorados por Git). Conserva esa carpeta: Android exige la misma clave para actualizar una APK ya instalada; si se pierde, habrá que desinstalar antes de instalar la nueva.

---

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compilación de producción (genera antes el índice offline) |
| `npm start` | Servidor de producción |
| `npm run typecheck` | Verificación de TypeScript |
| `npm run data:validate` | Valida todo el dataset bíblico |
| `npm test` | Pruebas unitarias con Vitest |
| `npm run test:watch` | Vitest en modo vigilancia |
| `npm run test:e2e` | Pruebas E2E con Playwright |
| `npm run verify` | `typecheck` + `data:validate` + `test` |
| `npm run db:push` | Aplica el esquema Drizzle a PostgreSQL |
| `npm run db:migrate` | Aplica las migraciones SQL de `drizzle/` |
| `npm run db:generate` | Genera una nueva migración SQL |
| `npm run db:seed` | Siembra/actualiza los datos bíblicos y versículos |
| `npm run db:studio` | Interfaz visual de la base de datos |
| `npm run db:backup` | Copia de seguridad comprimida en `backups/` |
| `npm run db:restore -- backups/archivo.sql.gz` | Restaura una copia de seguridad |
| `npm run pwa:index` | Regenera `public/offline-people.json` |
| `npm run android:data` | Descomprime la Biblia RVR1960 (o RV-SDV de respaldo) para la app Android (`offline/public/data/bible.json`) |
| `npm run android:web` | Compila la SPA offline de `offline/` en `android/app/src/main/assets/www` |

### Copias de seguridad

```bash
npm run db:backup
# Copia en backups/toledot-AAAAMMDD-HHMMSS.sql.gz (conserva las 10 últimas)

npm run db:restore -- backups/toledot-AAAAMMDD-HHMMSS.sql.gz
```

Los scripts usan `sudo docker` automáticamente si tu usuario no tiene acceso al demonio de Docker. Los archivos se guardan en `backups/` (ignorado por git).

### Pruebas

```bash
npm run verify          # tipos + datos + unitarias (sin base de datos)
npm run test:e2e        # requiere la app en http://localhost:3000
```

`playwright.config.ts` reutiliza un servidor ya levantado en el puerto 3000 (`reuseExistingServer: true`). Si el navegador instalado por Playwright está en otra ruta, define `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Contra otra URL: `PLAYWRIGHT_BASE_URL=https://… npm run test:e2e`.

---

## Rutas principales

| Ruta | Descripción |
| --- | --- |
| `/` | Portada con buscador, personaje destacado, linajes y accesos |
| `/buscar` | Búsqueda unificada (todo), personajes (con ordenación) o texto bíblico (referencias, frase exacta o todas las palabras, filtros por testamento/libro/capítulo/versículo, resaltado y paginación), etiquetas e historial |
| `/personajes` | Directorio paginado con filtros por letra, testamento, género, edad y etiqueta |
| `/persona/[slug]` | Ficha completa con árbol interactivo, coetáneos, notas y colecciones |
| `/linajes`, `/linaje/[slug]` | Índice y cadena genealógica de un linaje |
| `/genealogias` | Comparador de genealogías en paralelo |
| `/cronologia` | Línea de tiempo con selector de sistema cronológico |
| `/lugares` | Mapa geográfico real (Leaflet/OSM), vista esquemática y fichas de lugares |
| `/arbol` | Árbol genealógico unificado con filtros por linaje y ruta destacada |
| `/parentesco` | Calculadora de parentesco entre dos personajes |
| `/planes`, `/planes/[slug]` | Planes de estudio y progreso |
| `/colecciones`, `/colecciones/[id]` | Colecciones propias y públicas |
| `/mi-espacio` | Favoritos, notas, colecciones, planes y ajustes de cuenta |
| `/admin` | Administración de usuarios (solo rol `admin`) |
| `/estadisticas` | Récords y agregados |
| `/entrar`, `/registro` | Autenticación |
| `/en` | Introducción en inglés |
| `/offline.html` | Página de respaldo sin conexión con búsqueda local |
| `/sitemap.xml`, `/sitemaps/[sección].xml`, `/robots.txt` | SEO |
| `/api/search?q=…` | Sugerencias de personajes (limitada por IP) |
| `/persona/[slug]/opengraph-image` | Imagen Open Graph dinámica |

---

## Estructura del proyecto

```
src/
├── app/                      # Rutas (App Router)
│   ├── page.tsx              # Inicio (JSON-LD, destacados)
│   ├── buscar/               # Búsqueda de personajes y texto bíblico
│   ├── personajes/           # Directorio con filtros y etiquetas
│   ├── persona/[slug]/       # Ficha + opengraph-image + árbol + notas
│   ├── linajes/ linaje/[slug]/
│   ├── genealogias/          # Comparador en paralelo
│   ├── cronologia/           # Línea de tiempo con sistemas
│   ├── lugares/              # Mapa geográfico real + vista esquemática y fichas
│   ├── arbol/                # Árbol genealógico unificado y rutas
│   ├── parentesco/           # Calculadora de parentesco
│   ├── planes/               # Planes de estudio
│   ├── colecciones/          # Colecciones del usuario
│   ├── mi-espacio/           # Espacio personal
│   ├── admin/                # Administración
│   ├── entrar/ registro/     # Autenticación
│   ├── en/                   # Introducción en inglés
│   ├── api/search/           # Sugerencias de búsqueda
│   ├── sitemap.xml/          # Índice de sitemaps
│   ├── sitemaps/[section]/   # Sitemaps divididos
│   ├── robots.ts             # robots.txt
│   └── globals.css           # Tema (claro/pergamino/oscuro), impresión, a11y
├── components/               # UI (árbol interactivo, coetáneos, buscador, editor…)
├── data/                     # Dataset bíblico curado y tipado
│   ├── bible/                # Texto bíblico: rvr1960.json.gz local (ignorado) y rv-sdv.json.gz de respaldo
│   ├── primeval.ts           # Génesis 4–5
│   ├── nations.ts            # Génesis 10
│   ├── patriarchs.ts         # Génesis 11–36
│   ├── israel.ts             # Tribus, Leví, Judá→David, Saúl
│   ├── kings.ts              # Hijos de David, reyes de Judá, postexílicos
│   ├── newTestament.ts       # Mateo 1, Lucas 3, familias del NT
│   ├── judges.ts, ruth.ts, prophets.ts, exile.ts, apostles.ts, kings-israel.ts
│   ├── places.ts             # 37 lugares con coordenadas esquemáticas
│   ├── lineages.ts           # 8 linajes curados
│   ├── events.ts             # 26 hitos cronológicos
│   ├── study-plans.ts        # 3 planes de estudio
│   └── index.ts              # Agregado y texto de búsqueda
├── db/
│   ├── schema.ts             # Tablas Drizzle
│   └── index.ts              # Cliente de base de datos
├── lib/
│   ├── queries.ts            # Repositorio, agregados y búsquedas
│   ├── actions.ts            # Server Actions (auth, favoritos, notas, colecciones…)
│   ├── auth.ts               # Sesiones JWT y roles
│   ├── rate-limit.ts         # Limitador en memoria por IP
│   ├── chronology.ts         # Sistemas cronológicos
│   ├── kinship.ts            # Parentesco (BFS) y descripción
│   ├── family-tree.ts        # Construcción de árboles
│   ├── highlight.ts          # Resaltado de coincidencias sin acentos
│   ├── bible-reference.ts    # Parser de referencias bíblicas y abreviaturas
│   ├── i18n.ts               # Diccionario parcial es/en
│   └── utils.ts              # Formato de citas, edades y fechas
├── scripts/
│   ├── seed.ts               # Sembrado, validación y propagación de años
│   ├── validate-data.ts      # Validador permanente del dataset
│   └── build-offline-index.ts# Índice offline de personajes
offline/                      # App Android autónoma (SPA React/Vite con rutas hash)
├── index.html                # Punto de entrada de la SPA
├── vite.config.ts            # Alias a src/ y salida a android/app/src/main/assets/www
└── src/
    ├── lib/                  # Router hash, datos en memoria, Biblia, búsqueda, localStorage
    ├── components/           # Shell, favoritos, notas, filtros, historial local
    ├── pages/                # Inicio, Biblia, buscar, personajes, ficha, linajes…
    └── shims/                # Sustitutos de next/link, next/navigation y enlaces bíblicos
scripts/
├── backup.sh                 # Copia de seguridad PostgreSQL
├── restore.sh                # Restauración
└── build-android-web.ts      # Genera offline/public/data/bible.json desde rvr1960.json.gz (o rv-sdv.json.gz)
e2e/                          # Pruebas Playwright
drizzle/                      # Migraciones SQL
.github/workflows/ci.yml      # Integración continua
```

### Modelo de datos

- `people` — personajes, con `fatherId` y `motherId` autorreferentes, años AM, edades, `ageEstimated`, `disambiguation`, `tags`, nación, tribu, generación, `sortOrder`, línea mesiánica y `searchText` normalizado.
- `citations` — referencia bíblica por personaje (`book`, `chapter`, `verseStart`, `verseEnd`, notas).
- `marriages` — uniones registradas, con nota y orden.
- `events` — cronología con año, era, categoría y referencia.
- `verses` — texto bíblico RVR1960 con índice para búsqueda por texto y referencia.
- `users` — cuentas, hash de contraseña, rol (`user`/`admin`), nombre y correo.
- `favorites` — favoritos por usuario y personaje.
- `notes` — notas por usuario y personaje, con marca `isPublic`.
- `collections`, `collection_items` — colecciones propias (públicas o privadas) y sus personajes.
- `plan_progress` — pasos completados por usuario y plan.

Todas las relaciones por usuario usan borrado en cascada.

---

## Decisiones de datos

- **Cronología AM (Anno Mundi)**: los años de nacimiento y muerte se calculan a partir de las edades de Génesis 5 y 11. Las fechas monárquicas y del Nuevo Testamento son aproximaciones históricas y se presentan como referencia.
- **Sistemas cronológicos comparativos**: Ussher (`4005 − AM`), Septuaginta (`AM + 1386`) y cronología arqueológica son conversiones aproximadas y se etiquetan como tales.
- **Edades no reveladas**: se muestran como «No revelado». Nunca se rellenan con suposiciones silenciosas.
- **Edades deducidas**: se marcan explícitamente con `ageEstimated` y el prefijo «≈».
- **Mateo 1 frente a Lucas 3**: se presentan como linajes separados y curados. No se fuerzan parentescos duplicados para armonizar ambas genealogías; la página de Lucas explica las diferencias (Cainán, Natán, Admin/Arni…).
- **Nombres y referencias en español**: por ejemplo, «Matusalén» y «Génesis 5:25-27».
- **Texto bíblico**: Reina-Valera 1960 (RVR1960), © 1960 Sociedades Bíblicas en América Latina; renovado © 1988 Sociedades Bíblicas Unidas. Uso estrictamente privado y personal, sin publicación ni distribución. La Biblia completa está integrada en `/biblia` y todas las citas enlazan al lector interno con el pasaje resaltado; no se enlaza a sitios externos con publicidad.

  > **Sobre la RVR1960 en el repositorio:** el texto RVR1960 tiene derechos de autor y **no se versiona ni se publica en GitHub**. Los archivos locales `src/data/bible/rvr1960.json.gz`, `src/data/bible/rvr1960-overrides.local.json`, `ios/shared/data/bible/rvr1960.json.gz` y `ios/shared/data/bible/rvr1960-overrides.local.json` están ignorados por Git y solo existen en esta copia privada. El código, las etiquetas y los metadatos apuntan a RVR1960; en una copia pública sin esos archivos, el cargador y `scripts/build-android-web.ts` usan automáticamente `rv-sdv.json.gz` (Reina-Valera 1909, edición Sonido de Vida, CC BY 4.0) como respaldo. Para regenerar el archivo local privado desde `memorizer-data-main`: `node ios/scripts/import-memorizer-rvr1960.mjs <ruta-a-memorizer-data-main> src/data/bible/rvr1960.json.gz` (iOS por defecto escribe en `ios/shared/data/bible/rvr1960.json.gz`). El importador restaura Génesis 33:11-12 desde `rvr1960-overrides.local.json`, porque el origen omite el versículo 12; el total local es de 31 104 versículos.

---

## PWA e instalación

- Manifiesto en `/manifest.webmanifest` con accesos directos a las secciones principales.
- Iconos en `/icons` (192, 512, maskable y Apple Touch).
- Service worker `public/sw.js` (versión `toledot-v3`): red primero para navegación, caché para estáticos, exclusión de API/privados/`/mi-espacio` y del HTML de sesión, y caché del índice `/offline-people.json` y de `/biblia`.
- Página de respaldo `/offline.html` con búsqueda de personajes en el índice local.
- El registro del service worker solo se activa en producción (`npm run build && npm start` o Docker).

---

## Seguridad

- Contraseñas con bcrypt (coste 12).
- Sesiones JWT HS256 firmadas con `AUTH_SECRET`, en cookie `httpOnly`, `sameSite=lax` y `secure` en producción.
- Favoritos, notas, colecciones y progreso siempre filtrados por `userId` en el servidor.
- Consultas parametrizadas mediante Drizzle/postgres.js.
- Validación de formularios con Zod en el servidor.
- Limitación de peticiones en memoria por IP: 60 req/min en `/api/search`, 20 registros/hora y 30 inicios de sesión/10 min por IP.
- Cabeceras de seguridad en todas las respuestas: `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` y `Permissions-Policy`; `poweredByHeader: false`.

En producción, define un `AUTH_SECRET` largo y aleatorio y sirve la aplicación detrás de HTTPS. Si despliegas varias instancias, mueve el limitador de `/api/search` y autenticación a Redis o al proxy inverso.

---

## Integración continua

`.github/workflows/ci.yml` levanta PostgreSQL 17 como servicio y ejecuta, en cada push a `main` y en cada pull request:

1. `npm ci`
2. `npm run typecheck`
3. `npm run data:validate`
4. `npm test`
5. `npm run db:push -- --force && npm run db:seed`
6. `npm run build`
7. Instalación de Chromium y `npm run test:e2e`

Si las pruebas E2E fallan, se publica el informe de Playwright como artefacto.

---

## Verificación manual rápida

```bash
npm run verify
npm run build
sudo docker compose up -d --build app
npm run test:e2e
```

---

## Fuentes bíblicas

Génesis, Éxodo, Levítico, Números, Deuteronomio, Josué, Jueces, Rut, 1–2 Samuel, 1–2 Reyes, 1–2 Crónicas, Esdras, Nehemías, Ester, Job, Salmos, Proverbios, Isaías, Jeremías, Ezequiel, Daniel, los profetas menores, Mateo, Marcos, Lucas, Juan, Hechos, las epístolas y Apocalipsis. Las referencias siguen la numeración estándar de capítulos y versículos.
