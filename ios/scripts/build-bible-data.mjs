import { mkdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

/**
 * Prepara el texto bíblico RV-SDV para la app iOS: descomprime
 * shared/data/bible/rv-sdv.json.gz en public/data/bible.json, que Vite copia
 * a dist/web/data/bible.json y termina dentro del bundle de la app.
 */
const root = fileURLToPath(new URL("..", import.meta.url));
const source = resolve(root, "shared/data/bible/rv-sdv.json.gz");
const targetDir = resolve(root, "public/data");
const target = resolve(targetDir, "bible.json");

const parsed = JSON.parse(gunzipSync(readFileSync(source)).toString("utf8"));
const verses = parsed.libros.reduce(
  (total, book) => total + book.capitulos.reduce((sum, chapter) => sum + chapter.length, 0),
  0,
);

mkdirSync(targetDir, { recursive: true });
writeFileSync(target, JSON.stringify(parsed));
const size = statSync(target).size;
console.log(
  `Datos iOS: ${parsed.libros.length} libros, ${verses.toLocaleString("es-ES")} versículos (${(size / 1048576).toFixed(2)} MB).`,
);
