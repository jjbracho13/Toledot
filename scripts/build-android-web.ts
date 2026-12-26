import { mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";

/**
 * Prepara los datos que necesita la app offline incluida en la APK:
 * descomprime el texto bíblico RV-SDV embebido y lo deja como JSON estático
 * en `offline/public/data/bible.json`, que Vite copia al bundle de la APK.
 */
const root = resolve(__dirname, "..");
const source = resolve(root, "src/data/bible/rv-sdv.json.gz");
const targetDir = resolve(root, "offline/public/data");
const target = resolve(targetDir, "bible.json");

const parsed = JSON.parse(gunzipSync(readFileSync(source)).toString("utf8")) as {
  libros: { capitulos: string[][] }[];
};
const verses = parsed.libros.reduce(
  (total, book) => total + book.capitulos.reduce((sum, chapter) => sum + chapter.length, 0),
  0,
);

mkdirSync(targetDir, { recursive: true });
writeFileSync(target, JSON.stringify(parsed));
const size = statSync(target).size;
console.log(
  `Datos offline: ${parsed.libros.length} libros, ${verses.toLocaleString("es-ES")} versículos (${(size / 1048576).toFixed(2)} MB).`,
);
