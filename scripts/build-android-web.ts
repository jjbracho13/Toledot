import { existsSync, mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";

/**
 * Prepara los datos que necesita la app offline incluida en la APK:
 * descomprime el texto bíblico RVR1960 local (o RV-SDV como respaldo si no
 * existe) y lo deja como JSON estático en `offline/public/data/bible.json`,
 * que Vite copia al bundle de la APK.
 *
 * `rvr1960.json.gz` no se versiona (texto con derechos de autor, solo uso
 * privado). En compilaciones públicas sin ese archivo se usa RV-SDV.
 */
const root = resolve(__dirname, "..");
const candidates = [
  process.env.TOLEDOT_BIBLE_SOURCE,
  resolve(root, "src/data/bible/rvr1960.json.gz"),
  resolve(root, "src/data/bible/rv-sdv.json.gz"),
].filter((candidate): candidate is string => Boolean(candidate));
const source = candidates.find((candidate) => existsSync(candidate));
if (!source) {
  console.error(`No se encontró texto bíblico. Rutas probadas: ${candidates.join(", ")}`);
  process.exit(1);
}
const targetDir = resolve(root, "offline/public/data");
const target = resolve(targetDir, "bible.json");

const parsed = JSON.parse(gunzipSync(readFileSync(source)).toString("utf8")) as {
  abreviatura?: string;
  libros: { capitulos: string[][] }[];
  redLetter?: Record<string, [number, number][]>;
};
const isRvr = /rvr1960\.json\.gz$/.test(source);
const redLetterCandidates = [
  process.env.TOLEDOT_RED_LETTER_PATH,
  isRvr
    ? resolve(root, "src/data/bible/red-letter.rvr1960.local.json")
    : resolve(root, "src/data/bible/red-letter.rv-sdv.json"),
].filter((candidate): candidate is string => Boolean(candidate));
const redLetterPath = redLetterCandidates.find((candidate) => existsSync(candidate));
if (redLetterPath) {
  const redLetter = JSON.parse(readFileSync(redLetterPath, "utf8")) as {
    ranges?: Record<string, [number, number][]>;
  };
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
  `Datos offline (${parsed.abreviatura ?? "?"}): ${parsed.libros.length} libros, ${verses.toLocaleString("es-ES")} versículos (${(size / 1048576).toFixed(2)} MB) desde ${source}.`,
);
console.log(
  redLetterPath
    ? `Letras rojas offline: ${Object.keys(parsed.redLetter ?? {}).length} versículos desde ${redLetterPath}.`
    : "Aviso: no se encontró anotación de letras rojas para el texto offline.",
);
