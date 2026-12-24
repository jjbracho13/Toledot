import { getBibleBooks } from "@/data/bible";
import { parseBibleReference } from "@/lib/bible-reference";
import { normalizeText } from "@/lib/utils";

export type VerseHighlight = { start: number; end: number };

/** Devuelve el libro cuyo slug coincide con el de la URL. */
export function findBibleBookBySlug(slug: string) {
  return getBibleBooks().find((book) => book.slug === slug);
}

/** Busca un libro por su nombre español, sin distinguir mayúsculas ni acentos. */
export function findBibleBookByName(name: string) {
  const target = normalizeText(name);
  return getBibleBooks().find((book) => normalizeText(book.name) === target);
}

/** Enlace interno al capítulo (y, opcionalmente, a un versículo o rango). */
export function bibleChapterHref(
  book: { slug: string },
  chapter: number,
  verseStart?: number,
  verseEnd?: number,
): string {
  const base = `/biblia/${book.slug}/${chapter}`;
  if (!verseStart) return base;
  const end = verseEnd != null && verseEnd > verseStart ? verseEnd : undefined;
  const range = end ? `${verseStart}-${end}` : `${verseStart}`;
  return `${base}?v=${range}#v${verseStart}`;
}

/**
 * Enlace que abre un capítulo mostrando solo un versículo (o rango) concreto.
 * Se usa en el selector de versículos del lector para filtrar la lectura.
 */
export function bibleVerseFilterHref(
  book: { slug: string },
  chapter: number,
  verseStart: number,
  verseEnd?: number,
): string {
  const end = verseEnd != null && verseEnd > verseStart ? verseEnd : undefined;
  const range = end ? `${verseStart}-${end}` : `${verseStart}`;
  return `/biblia/${book.slug}/${chapter}?v=${range}&filtrar=1#v${verseStart}`;
}

/** Enlace interno a la Biblia para una cita de personaje, lugar, evento o plan. */
export function bibleHref(
  bookName: string,
  chapter: number,
  verseStart?: number,
  verseEnd?: number,
): string {
  const book = findBibleBookByName(bookName);
  if (!book) {
    return `/buscar?tipo=versiculos&q=${encodeURIComponent(`${bookName} ${chapter}`)}`;
  }
  return bibleChapterHref(book, chapter, verseStart, verseEnd);
}

/**
 * Enlace interno para referencias legibles como «Génesis 2:7», «Apocalipsis 1:7»
 * o citas compuestas como «Rut 4:18-22; 1 Crónicas 2:1-15». En citas compuestas
 * se abre la primera referencia, que es la que da contexto al pasaje.
 */
export function bibleHrefForReference(reference: string): string {
  const books = getBibleBooks();
  const first = reference.split(";")[0]?.trim() ?? reference.trim();
  const parsed = parseBibleReference(first, books);
  if (parsed) {
    if (parsed.chapter > parsed.book.chapters.length) return "/biblia";
    return bibleChapterHref(parsed.book, parsed.chapter, parsed.verseStart, parsed.verseEnd);
  }

  // Referencias compuestas o rangos amplios (p. ej. «Génesis 21:1-35:29»).
  const fallback = first.match(/^(.+?)\s+(\d+)(?:\s*[:.,]\s*(\d+))?/);
  if (fallback) {
    const book = findBibleBookByName(fallback[1]);
    const chapter = Number(fallback[2]);
    const verse = fallback[3] ? Number(fallback[3]) : undefined;
    if (book && chapter >= 1 && chapter <= book.chapters.length) {
      return bibleChapterHref(book, chapter, verse);
    }
  }

  return "/biblia";
}

/** Interpreta el parámetro `?v=7` o `?v=7-10` y lo limita al capítulo actual. */
export function parseVerseHighlight(
  raw: string | undefined | null,
  maxVerse: number,
): VerseHighlight | null {
  if (!raw || maxVerse < 1) return null;
  const match = /^([1-9]\d*)(?:-([1-9]\d*))?$/.exec(raw.trim());
  if (!match) return null;
  const start = Number(match[1]);
  if (start > maxVerse) return null;
  const requestedEnd = match[2] ? Number(match[2]) : start;
  const end = Math.min(Math.max(requestedEnd, start), maxVerse);
  return { start, end };
}
