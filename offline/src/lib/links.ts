import type { ParsedBibleReference } from "@/lib/bible-reference";
import { findBookByName, findBookBySlug, type Bible, type BibleBook } from "./bible";

/** Enlace al lector bíblico offline. */
export function bibleHrefWithBible(
  bible: Bible,
  bookName: string,
  chapter: number,
  verseStart?: number,
  verseEnd?: number,
): string {
  const book = findBookByName(bible, bookName);
  if (!book) return "/biblia";
  return bibleChapterHref(book, chapter, verseStart, verseEnd);
}

export function bibleChapterHref(
  book: Pick<BibleBook, "slug">,
  chapter: number,
  verseStart?: number,
  verseEnd?: number,
  filter = false,
): string {
  const base = `/biblia/${book.slug}/${chapter}`;
  if (!verseStart) return base;
  const end = verseEnd != null && verseEnd > verseStart ? verseEnd : undefined;
  const range = end ? `${verseStart}-${end}` : `${verseStart}`;
  return filter ? `${base}?v=${range}&filtrar=1#v${verseStart}` : `${base}?v=${range}#v${verseStart}`;
}

export function parsedReferenceHref(parsed: ParsedBibleReference<BibleBook>): string {
  return bibleChapterHref(parsed.book, parsed.chapter, parsed.verseStart, parsed.verseEnd);
}

export function lineageHref(id: string): string {
  return `/linaje/${id}`;
}

export function personHref(id: string): string {
  return `/persona/${id}`;
}

export { findBookBySlug };
