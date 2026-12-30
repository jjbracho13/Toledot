import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

/**
 * Prepara el texto bíblico RVR1960 para la app iOS: descomprime
 * shared/data/bible/rvr1960.json.gz en public/data/bible.json, que Vite copia
 * a dist/web/data/bible.json y termina dentro del bundle de la app.
 *
 * El archivo rvr1960.json.gz no se versiona (texto con derechos de autor, solo
 * uso privado). En compilaciones públicas donde no exista se usa RV-SDV como
 * relleno; el IPA final debe sustituir web/data/bible.json por el texto RVR1960.
 */
const root = fileURLToPath(new URL("..", import.meta.url));
const candidates = [
  process.env.TOLEDOT_BIBLE_SOURCE,
  resolve(root, "shared/data/bible/rvr1960.json.gz"),
  resolve(root, "shared/data/bible/rv-sdv.json.gz"),
].filter(Boolean);

const source = candidates.find((candidate) => existsSync(resolve(candidate)));
if (!source) {
  console.error(`No se encontró texto bíblico. Rutas probadas: ${candidates.join(", ")}`);
  process.exit(1);
}
const sourcePath = resolve(source);
const targetDir = resolve(root, "public/data");
const target = resolve(targetDir, "bible.json");

const parsed = JSON.parse(gunzipSync(readFileSync(sourcePath)).toString("utf8"));
const isRvr = /rvr1960\.json\.gz$/.test(sourcePath);
const redLetterCandidates = [
  process.env.TOLEDOT_RED_LETTER_PATH,
  isRvr
    ? resolve(root, "shared/data/bible/red-letter.rvr1960.local.json")
    : resolve(root, "shared/data/bible/red-letter.rv-sdv.json"),
].filter(Boolean);
const redLetterPath = redLetterCandidates.find((candidate) => existsSync(resolve(candidate)));
if (redLetterPath) {
  const redLetter = JSON.parse(readFileSync(resolve(redLetterPath), "utf8"));
  if (redLetter.ranges) parsed.redLetter = redLetter.ranges;
}
const verses = parsed.libros.reduce(
  (total, book) => total + book.capitulos.reduce((sum, chapter) => sum + chapter.length, 0),
  0,
);

mkdirSync(targetDir, { recursive: true });
writeFileSync(target, JSON.stringify(parsed));
const size = statSync(target).size;
console.log(
  `Datos iOS (${parsed.abreviatura ?? "?"}): ${parsed.libros.length} libros, ${verses.toLocaleString("es-ES")} versículos (${(size / 1048576).toFixed(2)} MB) desde ${sourcePath}.`,
);
console.log(
  redLetterPath
    ? `Letras rojas iOS: ${Object.keys(parsed.redLetter ?? {}).length} versículos desde ${resolve(redLetterPath)}.`
    : "Aviso: no se encontró anotación de letras rojas para el texto iOS.",
);
