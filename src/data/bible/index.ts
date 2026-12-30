import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { gunzipSync } from "node:zlib";

import { BIBLE_VERSION } from "@/lib/bible-meta";
import { redLetterKey, type RedLetterRange } from "@/lib/red-letter";

export { BIBLE_VERSION } from "@/lib/bible-meta";

export type BibleBook = {
  order: number;
  id: string;
  name: string;
  slug: string;
  testament: "AT" | "NT";
  chapters: string[][];
};

export type BibleVerseRow = {
  book: string;
  bookId: string;
  testament: "AT" | "NT";
  chapter: number;
  verse: number;
  text: string;
  version: string;
};

type RawBible = {
  nombre: string;
  abreviatura: string;
  libros: {
    orden: number;
    id: string;
    nombre: string;
    slug: string;
    testamento: "AT" | "NT";
    capitulos: string[][];
  }[];
};

let cached: RawBible | null = null;
let cachedBiblePath: string | null = null;
let cachedRedLetter: Record<string, RedLetterRange[]> | null = null;

function loadRaw(): RawBible {
  if (cached) return cached;
  // En producción standalone el archivo se copia gracias a
  // outputFileTracingIncludes (ver next.config.ts).
  const candidates = [
    process.env.TOLEDOT_BIBLE_PATH,
    resolve(process.cwd(), "src/data/bible/rvr1960.json.gz"),
    resolve(process.cwd(), "src/data/bible/rv-sdv.json.gz"),
    resolve(process.cwd(), ".next/standalone/src/data/bible/rvr1960.json.gz"),
    resolve(process.cwd(), ".next/standalone/src/data/bible/rv-sdv.json.gz"),
  ].filter((candidate): candidate is string => Boolean(candidate));
  const biblePath = candidates.find((candidate) => existsSync(candidate));
  if (!biblePath) {
    throw new Error(
      `No se encontró el texto bíblico embebido (rvr1960.json.gz o rv-sdv.json.gz). Rutas probadas: ${candidates.join(", ")}`,
    );
  }
  const compressed = readFileSync(biblePath);
  cachedBiblePath = biblePath;
  cached = JSON.parse(gunzipSync(compressed).toString("utf8")) as RawBible;
  return cached;
}

type RedLetterFile = {
  version?: string;
  source?: string;
  ranges: Record<string, RedLetterRange[]>;
};

/**
 * Carga los rangos de letras rojas que corresponden a la versión bíblica
 * activa: RVR1960 usa la anotación local (ignorada por git) y RV-SDV usa los
 * rangos públicos derivados de RV1865.
 */
function loadRedLetterRanges(): Record<string, RedLetterRange[]> {
  if (cachedRedLetter) return cachedRedLetter;
  loadRaw();
  const biblePath = cachedBiblePath ?? "";
  const isRvr = /(^|[\\/])rvr1960\.json\.gz$/.test(biblePath);
  const dir = biblePath.replace(/[\\/][^\\/]*$/, "");
  const candidates = isRvr
    ? [
        process.env.TOLEDOT_RED_LETTER_PATH,
        resolve(dir, "red-letter.rvr1960.local.json"),
        resolve(process.cwd(), "src/data/bible/red-letter.rvr1960.local.json"),
        resolve(process.cwd(), ".next/standalone/src/data/bible/red-letter.rvr1960.local.json"),
      ]
    : [
        process.env.TOLEDOT_RED_LETTER_PATH,
        resolve(dir, "red-letter.rv-sdv.json"),
        resolve(process.cwd(), "src/data/bible/red-letter.rv-sdv.json"),
        resolve(process.cwd(), ".next/standalone/src/data/bible/red-letter.rv-sdv.json"),
      ];
  const rangePath = candidates
    .filter((candidate): candidate is string => Boolean(candidate))
    .find((candidate) => existsSync(candidate));
  if (!rangePath) {
    cachedRedLetter = {};
    return cachedRedLetter;
  }
  try {
    const parsed = JSON.parse(readFileSync(rangePath, "utf8")) as RedLetterFile;
    cachedRedLetter = parsed.ranges ?? {};
  } catch {
    cachedRedLetter = {};
  }
  return cachedRedLetter;
}

/** Devuelve los rangos rojos del capítulo indexados por número de versículo. */
export function getRedLetterChapter(
  bookOrder: number,
  chapter: number,
): Record<number, RedLetterRange[]> {
  const ranges = loadRedLetterRanges();
  const result: Record<number, RedLetterRange[]> = {};
  const prefix = `${bookOrder}:${chapter}:`;
  for (const [key, value] of Object.entries(ranges)) {
    if (!key.startsWith(prefix)) continue;
    const verse = Number(key.slice(prefix.length));
    if (Number.isInteger(verse) && verse > 0 && Array.isArray(value)) result[verse] = value;
  }
  return result;
}

export function getRedLetterVerseRanges(
  bookOrder: number,
  chapter: number,
  verse: number,
): RedLetterRange[] {
  return loadRedLetterRanges()[redLetterKey(bookOrder, chapter, verse)] ?? [];
}

export function getBibleBooks(): BibleBook[] {
  return loadRaw().libros.map((book) => ({
    order: book.orden,
    id: book.id,
    name: book.nombre,
    slug: book.slug,
    testament: book.testamento,
    chapters: book.capitulos,
  }));
}

export function getBibleVerseRows(): BibleVerseRow[] {
  const rows: BibleVerseRow[] = [];
  for (const book of loadRaw().libros) {
    book.capitulos.forEach((chapter, chapterIndex) => {
      chapter.forEach((text, verseIndex) => {
        rows.push({
          book: book.nombre,
          bookId: book.id,
          testament: book.testamento,
          chapter: chapterIndex + 1,
          verse: verseIndex + 1,
          text,
          version: BIBLE_VERSION,
        });
      });
    });
  }
  return rows;
}

export function bookSlugToName(): Map<string, string> {
  return new Map(getBibleBooks().map((book) => [book.slug, book.name]));
}
