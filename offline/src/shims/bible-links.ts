/**
 * Sustituto de `@/lib/bible-links` para el bundle offline. El componente
 * CitationList (reutilizado de la web) llama a `bibleHref` sin recibir la
 * Biblia; aquí se resuelve contra la Biblia ya cargada en memoria.
 */
import { parseBibleReference } from "@/lib/bible-reference";
import { normalizeText } from "@/lib/utils";
import { getActiveBible } from "../lib/bible";
import { bibleChapterHref, bibleHrefWithBible } from "../lib/links";

export function bibleHref(
  bookName: string,
  chapter: number,
  verseStart?: number,
  verseEnd?: number,
): string {
  const bible = getActiveBible();
  if (!bible) return "/biblia";
  return bibleHrefWithBible(bible, bookName, chapter, verseStart, verseEnd);
}

export function bibleHrefForReference(reference: string): string {
  const bible = getActiveBible();
  if (!bible) return "/biblia";
  const first = reference.split(";")[0]?.trim() ?? reference.trim();
  const parsed = parseBibleReference(first, bible.books);
  if (parsed) {
    if (parsed.chapter > parsed.book.chapters.length) return "/biblia";
    return bibleChapterHref(parsed.book, parsed.chapter, parsed.verseStart, parsed.verseEnd);
  }
  const fallback = first.match(/^(.+?)\s+(\d+)(?:\s*[:.,]\s*(\d+))?/);
  if (fallback) {
    const book = bible.byName.get(normalizeText(fallback[1]));
    const chapter = Number(fallback[2]);
    const verse = fallback[3] ? Number(fallback[3]) : undefined;
    if (book && chapter >= 1 && chapter <= book.chapters.length) {
      return bibleChapterHref(book, chapter, verse);
    }
  }
  return "/biblia";
}

export { bibleChapterHref };
