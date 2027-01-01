import { parseBibleReference } from "@/lib/bible-reference";
import { stripQuoteWrappers, verseSearchTokens } from "@/lib/search-query";
import { formatNumberList } from "@/lib/verse-filters";
import type { Bible, BibleBook, BibleVerseIndex } from "./bible";
import { searchBible } from "./search";

export type VerseSearchResult = {
  book: string;
  bookId: string;
  testament: string;
  chapter: number;
  verse: number;
  text: string;
};

export type VerseSearchMode = "referencia" | "texto" | "filtro";
export type VerseMatchKind = "referencia" | "exacta" | "palabras" | "aproximada" | "filtro";
export type VerseCorrection = { from: string; to: string };
export type VerseBookFacet = { bookId: string; book: string; count: number };

export type VerseSearchOptions = {
  limit?: number;
  offset?: number;
  testament?: "AT" | "NT";
  bookId?: string;
  chapters?: number[];
  verses?: number[];
};

export type VerseSearchResponse = {
  mode: VerseSearchMode;
  matchKind: VerseMatchKind;
  tokens: string[];
  correctedQuery?: string;
  corrections?: VerseCorrection[];
  bookFacets?: VerseBookFacet[];
  reference?: string;
  results: VerseSearchResult[];
  total: number;
  limit: number;
  offset: number;
};

function toResult(verse: BibleVerseIndex): VerseSearchResult {
  return {
    book: verse.book.name,
    bookId: verse.book.id,
    testament: verse.book.testament,
    chapter: verse.chapter,
    verse: verse.verse,
    text: verse.text,
  };
}

function matchesFilters(verse: BibleVerseIndex, opts: VerseSearchOptions): boolean {
  if (opts.testament && verse.book.testament !== opts.testament) return false;
  if (opts.bookId && verse.book.id !== opts.bookId) return false;
  if (opts.chapters?.length && !opts.chapters.includes(verse.chapter)) return false;
  if (opts.verses?.length && !opts.verses.includes(verse.verse)) return false;
  return true;
}

function bookFacets(bible: Bible, verses: BibleVerseIndex[]): VerseBookFacet[] {
  const counts = new Map<string, { bookId: string; book: string; count: number; order: number }>();
  for (const verse of verses) {
    const current = counts.get(verse.book.id);
    if (current) current.count += 1;
    else {
      counts.set(verse.book.id, {
        bookId: verse.book.id,
        book: verse.book.name,
        count: 1,
        order: verse.book.order,
      });
    }
  }
  return [...counts.values()]
    .sort((a, b) => a.order - b.order)
    .map(({ bookId, book, count }) => ({ bookId, book, count }));
}

function positiveInteger(value: number | undefined): number | undefined {
  return value != null && Number.isInteger(value) && value > 0 ? value : undefined;
}

/**
 * Equivalente offline de `searchVerses` de la web: referencias, filtros por
 * libro/capítulo/versículo, frase exacta, palabras, erratas y coincidencias
 * aproximadas, todo sobre los 31.104 versículos en memoria.
 */
export function searchVersesOffline(
  bible: Bible,
  query: string,
  options: VerseSearchOptions = {},
): VerseSearchResponse {
  const limit = Math.min(100, Math.max(1, options.limit ?? 40));
  const offset = Math.max(0, options.offset ?? 0);
  const cleanQuery = stripQuoteWrappers(query);
  const tokens = verseSearchTokens(cleanQuery);
  const chapters = (options.chapters ?? []).filter((value) => positiveInteger(value));
  const verses = (options.verses ?? []).filter((value) => positiveInteger(value));
  const opts: VerseSearchOptions = {
    testament: options.testament,
    bookId: options.bookId || undefined,
    chapters,
    verses,
  };
  const hasFilters = Boolean(
    opts.testament ||
      opts.bookId ||
      chapters.length > 0 ||
      verses.length > 0,
  );
  const hasQuery = cleanQuery.length >= 2 && tokens.length > 0;
  const empty = (): VerseSearchResponse => ({
    mode: "texto",
    matchKind: "exacta",
    tokens,
    results: [],
    total: 0,
    limit,
    offset,
  });

  if (!hasQuery && !hasFilters) return empty();

  // 1) Referencia bíblica («Juan 3:16», «Génesis 5», «1 Samuel 17:4-7»…).
  if (hasQuery) {
    const parsed = parseBibleReference<BibleBook>(cleanQuery, bible.books);
    if (parsed) {
      const book = parsed.book;
      const chapterNumber = Math.min(parsed.chapter, book.chapters.length);
      const chapterText = book.chapters[parsed.chapter - 1];
      if (chapterText) {
        const start = parsed.verseStart ?? 1;
        const end = parsed.verseEnd
          ? Math.min(chapterText.length, parsed.verseEnd)
          : parsed.verseStart != null
            ? Math.min(chapterText.length, parsed.verseStart + 8)
            : chapterText.length;
        const all: VerseSearchResult[] = [];
        for (let verseNumber = start; verseNumber <= end; verseNumber++) {
          const text = chapterText[verseNumber - 1];
          if (text == null) continue;
          all.push({
            book: book.name,
            bookId: book.id,
            testament: book.testament,
            chapter: parsed.chapter,
            verse: verseNumber,
            text,
          });
        }
        const filtered = all.filter(
          (row) =>
            (!opts.testament || row.testament === opts.testament) &&
            (!opts.bookId || row.bookId === opts.bookId) &&
            (chapters.length === 0 || chapters.includes(row.chapter)) &&
            (verses.length === 0 || verses.includes(row.verse)),
        );
        const reference =
          parsed.verseStart != null
            ? `${book.name} ${parsed.chapter}:${start}${end > start ? `-${end}` : ""}`
            : `${book.name} ${chapterNumber}`;
        return {
          mode: "referencia",
          matchKind: "referencia",
          tokens: [],
          reference,
          results: filtered.slice(offset, offset + limit),
          total: filtered.length,
          limit,
          offset,
        };
      }
    }
  }

  // 2) Sin texto: listar los versículos que cumplen los filtros.
  if (!hasQuery) {
    const filtered = bible.verses.filter((item) => matchesFilters(item, opts));
    const filteredBook = opts.bookId
      ? bible.books.find((book) => book.id === opts.bookId)
      : undefined;
    const reference = filteredBook
      ? `${filteredBook.name}${chapters.length > 0 ? ` ${formatNumberList(chapters)}` : ""}${verses.length > 0 ? `:${formatNumberList(verses)}` : ""}`
      : chapters.length > 0
        ? `${chapters.length === 1 ? "Capítulo" : "Capítulos"} ${formatNumberList(chapters)}${verses.length > 0 ? `, ${verses.length === 1 ? "versículo" : "versículos"} ${formatNumberList(verses)}` : ""}`
        : verses.length > 0
          ? `${verses.length === 1 ? "Versículo" : "Versículos"} ${formatNumberList(verses)}`
          : undefined;
    return {
      mode: "filtro",
      matchKind: "filtro",
      tokens: [],
      reference,
      results: filtered.slice(offset, offset + limit).map(toResult),
      total: filtered.length,
      limit,
      offset,
    };
  }

  // 3) Texto libre: frase exacta, palabras, correcciones y coincidencias aproximadas.
  const outcome = searchBible(
    bible,
    cleanQuery,
    {
      testament: opts.testament,
      bookId: opts.bookId,
      chapters,
      verses,
      limit: 100000,
      offset: 0,
    },
    null,
  );
  const matchKind: VerseMatchKind =
    outcome.mode === "aproximada"
      ? "aproximada"
      : outcome.mode === "palabras"
        ? "palabras"
        : "exacta";
  const corrections = outcome.corrections;
  const correctedQuery =
    corrections.length > 0 ? outcome.tokens.join(" ") : undefined;
  // `searchBible` ya aplicó los filtros y devuelve todos los resultados
  // (limit 100000) ordenados por relevancia; las facetas se calculan sobre ellos.
  const allMatched = outcome.results;

  return {
    mode: "texto",
    matchKind,
    tokens: outcome.tokens,
    correctedQuery,
    corrections: corrections.length > 0 ? corrections : undefined,
    bookFacets: bookFacets(bible, allMatched),
    results: allMatched.slice(offset, offset + limit).map(toResult),
    total: outcome.total,
    limit,
    offset,
  };
}
