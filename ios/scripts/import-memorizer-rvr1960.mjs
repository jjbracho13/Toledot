#!/usr/bin/env node
/**
 * Convierte el dataset «memorizer-data» de Reina-Valera 1960 (carpeta rvr1960)
 * al esquema de datos bíblicos que consume Toledot (iOS, web y Android).
 *
 * Uso:
 *   node ios/scripts/import-memorizer-rvr1960.mjs <ruta-a-memorizer-data-main> [salida]
 *
 * Salidas locales (ignoradas por git):
 *   - iOS:          ios/shared/data/bible/rvr1960.json.gz (por defecto)
 *   - Web/Android:  src/data/bible/rvr1960.json.gz
 *
 * Por defecto lee `shared/data/bible/rv-sdv.json.gz` solo para reutilizar el
 * orden, identificadores, nombres y slugs canónicos de los 66 libros de Toledot
 * (el texto bíblico resultante es exclusivamente el de rvr1960).
 *
 * El archivo generado contiene texto con derechos de autor (RVR1960) y está
 * destinado únicamente a uso privado y personal. No debe publicarse ni
 * distribuirse. Por eso la salida está ignorada por git.
 *
 * Si existe `shared/data/bible/rvr1960-overrides.local.json`, se aplica para
 * corregir erratas conocidas del origen (por ejemplo, versículos ausentes).
 * Ese archivo también está ignorado por git.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync, gunzipSync } from "node:zlib";

const root = fileURLToPath(new URL("..", import.meta.url));
const sourceDir = process.argv[2];
const target = resolve(process.argv[3] ?? resolve(root, "shared/data/bible/rvr1960.json.gz"));

if (!sourceDir) {
  console.error(
    "Falta la ruta a memorizer-data-main (carpeta que contiene rvr1960/books.json).",
  );
  process.exit(1);
}

const rvrDir = resolve(sourceDir, "rvr1960");
const booksManifestPath = resolve(rvrDir, "books.json");
if (!existsSync(booksManifestPath)) {
  console.error(`No se encontró ${booksManifestPath}`);
  process.exit(1);
}

const baseBible = JSON.parse(
  gunzipSync(readFileSync(resolve(root, "shared/data/bible/rv-sdv.json.gz"))).toString("utf8"),
);
const manifest = JSON.parse(readFileSync(booksManifestPath, "utf8"));

const overridesPath = resolve(root, "shared/data/bible/rvr1960-overrides.local.json");
const overrides = existsSync(overridesPath)
  ? JSON.parse(readFileSync(overridesPath, "utf8"))
  : {};

if (manifest.length !== baseBible.libros.length || manifest.length !== 66) {
  console.error(`Se esperaban 66 libros y el manifiesto trae ${manifest.length}.`);
  process.exit(1);
}

const normalize = (text) => String(text ?? "").replace(/\s+/g, " ").trim();

let chapterCount = 0;
let verseCount = 0;
let placeholderCount = 0;
const observedGaps = [];

const libros = baseBible.libros.map((baseBook, bookIndex) => {
  const meta = manifest[bookIndex];
  if (!meta || meta.index !== baseBook.orden) {
    console.error(`Desalineación de libros en el índice ${bookIndex + 1}.`);
    process.exit(1);
  }
  if (meta.chapters !== baseBook.capitulos.length) {
    console.error(
      `El libro ${baseBook.nombre} tiene ${baseBook.capitulos.length} capítulos en Toledot y ${meta.chapters} en RVR1960.`,
    );
    process.exit(1);
  }

  const capitulos = [];
  for (let chapter = 1; chapter <= meta.chapters; chapter += 1) {
    const chapterPath = resolve(rvrDir, String(meta.index), `${chapter}.json`);
    if (!existsSync(chapterPath)) {
      console.error(`Falta ${chapterPath}`);
      process.exit(1);
    }
    const raw = JSON.parse(readFileSync(chapterPath, "utf8"));
    const verseKeys = Object.keys(raw)
      .filter((key) => /^\d+$/.test(key))
      .map(Number)
      .filter((number) => Number.isInteger(number) && number > 0)
      .sort((a, b) => a - b);

    if (verseKeys.length === 0) {
      console.error(`Capítulo vacío: ${meta.index}:${chapter}`);
      process.exit(1);
    }

    const maxVerse = verseKeys[verseKeys.length - 1];
    const chapterOverrides = overrides?.[String(meta.index)]?.[String(chapter)] ?? {};
    const verses = [];
    let missing = [];
    for (let verse = 1; verse <= maxVerse; verse += 1) {
      const override = chapterOverrides[String(verse)];
      const sourceText = raw[String(verse)];
      if (override !== undefined) {
        verses.push(normalize(override));
        verseCount += 1;
        continue;
      }
      if (typeof sourceText !== "string") {
        missing.push(verse);
        verses.push("");
        verseCount += 1;
        placeholderCount += 1;
        continue;
      }
      verses.push(normalize(sourceText));
      verseCount += 1;
    }
    if (missing.length > 0) {
      observedGaps.push({ book: baseBook.nombre, chapter, missing });
    }
    capitulos.push(verses);
    chapterCount += 1;
  }

  return {
    orden: baseBook.orden,
    id: baseBook.id,
    nombre: baseBook.nombre,
    slug: baseBook.slug,
    testamento: baseBook.testamento,
    capitulos,
  };
});

const payload = {
  nombre: "Reina-Valera 1960 (RVR1960)",
  abreviatura: "RVR1960",
  idioma: "es",
  autor: "Sociedades Bíblicas en América Latina",
  editor: "Sociedades Bíblicas Unidas",
  web: "https://www.bible.com/es/bible/149/RVR1960",
  licencia: "Texto con derechos de autor — uso privado y personal",
  cita:
    "Reina-Valera 1960 (RVR1960). © 1960 Sociedades Bíblicas en América Latina; renovado © 1988 Sociedades Bíblicas Unidas. Uso estrictamente privado y personal, sin distribución.",
  libros,
};

mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, gzipSync(Buffer.from(JSON.stringify(payload), "utf8"), { level: 9 }));

console.log(`Escrito ${target}`);
console.log(`Libros: ${libros.length} · capítulos: ${chapterCount} · versículos: ${verseCount}`);
console.log(`Marcadores vacíos insertados: ${placeholderCount}`);
if (observedGaps.length > 0) {
  console.log("Huecos de numeración detectados:", JSON.stringify(observedGaps));
}
