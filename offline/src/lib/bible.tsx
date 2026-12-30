import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { BIBLE_VERSION } from "@/lib/bible-meta";
import { normalizeText } from "@/lib/utils";
import { redLetterKey, type RedLetterRange } from "@/lib/red-letter";
import { allPeople } from "@/data";

export type BibleBook = {
  order: number;
  id: string;
  name: string;
  slug: string;
  testament: "AT" | "NT";
  chapters: string[][];
};

export type BibleVerseIndex = {
  order: number;
  book: BibleBook;
  chapter: number;
  verse: number;
  text: string;
  /** Texto normalizado (sin acentos, minúsculas) para búsquedas. */
  norm: string;
};

type RawBible = {
  nombre: string;
  abreviatura: string;
  idioma?: string;
  autor?: string;
  editor?: string;
  web?: string;
  licencia?: string;
  cita?: string;
  redLetter?: Record<string, RedLetterRange[]>;
  libros: {
    orden: number;
    id: string;
    nombre: string;
    slug: string;
    testamento: "AT" | "NT";
    capitulos: string[][];
  }[];
};

let activeBible: Bible | null = null;

export function getActiveBible(): Bible | null {
  return activeBible;
}

export type Bible = {
  version: string;
  nombre: string;
  books: BibleBook[];
  bySlug: Map<string, BibleBook>;
  byName: Map<string, BibleBook>;
  verses: BibleVerseIndex[];
  totalVerses: number;
  totalChapters: number;
  vocabulary: Map<string, number>;
  citedRefs: Set<string>;
  redLetter: Map<string, RedLetterRange[]>;
};

export function verseKey(bookName: string, chapter: number, verse: number): string {
  return `${normalizeText(bookName)}|${chapter}|${verse}`;
}

export function buildBible(raw: RawBible): Bible {
  const books: BibleBook[] = raw.libros.map((book) => ({
    order: book.orden,
    id: book.id,
    name: book.nombre,
    slug: book.slug,
    testament: book.testamento,
    chapters: book.capitulos,
  }));
  const bySlug = new Map(books.map((book) => [book.slug, book]));
  const byName = new Map(books.map((book) => [normalizeText(book.name), book]));

  const verses: BibleVerseIndex[] = [];
  const vocabulary = new Map<string, number>();
  let totalChapters = 0;
  let order = 0;
  for (const book of books) {
    totalChapters += book.chapters.length;
    book.chapters.forEach((chapter, chapterIndex) => {
      chapter.forEach((text, verseIndex) => {
        const norm = normalizeText(text);
        verses.push({
          order: order++,
          book,
          chapter: chapterIndex + 1,
          verse: verseIndex + 1,
          text,
          norm,
        });
        const tokens = new Set(norm.match(/[a-z0-9]+/g) ?? []);
        for (const token of tokens) {
          vocabulary.set(token, (vocabulary.get(token) ?? 0) + 1);
        }
      });
    });
  }

  const citedRefs = new Set<string>();
  for (const person of allPeople) {
    for (const citation of person.citations) {
      const end = citation.verseEnd ?? citation.verseStart;
      for (let verse = citation.verseStart; verse <= end; verse++) {
        citedRefs.add(verseKey(citation.book, citation.chapter, verse));
      }
    }
  }

  const redLetter = new Map<string, RedLetterRange[]>();
  for (const [key, ranges] of Object.entries(raw.redLetter ?? {})) {
    if (Array.isArray(ranges) && ranges.length > 0) redLetter.set(key, ranges);
  }

  const built: Bible = {
    version: BIBLE_VERSION,
    nombre: raw.nombre,
    books,
    bySlug,
    byName,
    verses,
    totalVerses: verses.length,
    totalChapters,
    vocabulary,
    citedRefs,
    redLetter,
  };
  activeBible = built;
  return built;
}

/** Rangos de letras rojas del capítulo indexados por número de versículo. */
export function redLetterForChapter(
  bible: Bible,
  bookOrder: number,
  chapter: number,
): Record<number, RedLetterRange[]> {
  const result: Record<number, RedLetterRange[]> = {};
  for (let verse = 1; verse <= 200; verse++) {
    const ranges = bible.redLetter.get(redLetterKey(bookOrder, chapter, verse));
    if (ranges) result[verse] = ranges;
  }
  return result;
}

export function findBookByName(bible: Bible, name: string): BibleBook | undefined {
  return bible.byName.get(normalizeText(name));
}

export function findBookBySlug(bible: Bible, slug: string): BibleBook | undefined {
  return bible.bySlug.get(slug);
}

/** Devuelve el texto de una cita (libro, capítulo y rango de versículos). */
export function versesForCitation(
  bible: Bible,
  citation: {
    book: string;
    chapter: number;
    verseStart: number;
    verseEnd?: number | null;
  },
): { verse: number; text: string }[] {
  const book = findBookByName(bible, citation.book);
  if (!book) return [];
  const chapter = book.chapters[citation.chapter - 1];
  if (!chapter) return [];
  const start = Math.max(1, citation.verseStart);
  const end = Math.min(chapter.length, citation.verseEnd ?? citation.verseStart);
  if (start > end) return [];
  const result: { verse: number; text: string }[] = [];
  for (let verse = start; verse <= end; verse++) {
    result.push({ verse, text: chapter[verse - 1] });
  }
  return result;
}

type BibleContextValue = {
  bible: Bible | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
};

const BibleContext = createContext<BibleContextValue | null>(null);

/** Carga una sola vez el texto bíblico empaquetado con la aplicación. */
export function BibleProvider({ children }: { children: ReactNode }) {
  const [bible, setBible] = useState<Bible | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch("./data/bible.json", { cache: "force-cache" })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<RawBible>;
      })
      .then((raw) => {
        if (cancelled) return;
        setBible(buildBible(raw));
      })
      .catch((reason: unknown) => {
        if (cancelled) return;
        setError(reason instanceof Error ? reason.message : "No se pudo leer el texto bíblico.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const value = useMemo(
    () => ({ bible, loading, error, retry }),
    [bible, loading, error, retry],
  );

  return <BibleContext.Provider value={value}>{children}</BibleContext.Provider>;
}

export function useBible(): BibleContextValue {
  const context = useContext(BibleContext);
  if (!context) throw new Error("useBible debe usarse dentro de BibleProvider");
  return context;
}
