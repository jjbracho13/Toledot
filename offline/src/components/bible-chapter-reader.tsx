import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BIBLE_ATTRIBUTION, BIBLE_LICENSE_URL, BIBLE_VERSION } from "@/lib/bible-meta";
import {
  formatVerseSelectionLabel,
  normalizeVerseSelection,
  serializeVerseSelection,
} from "@/lib/verse-selection";
import { splitRedLetter, type RedLetterRange } from "@/lib/red-letter";
import { ShareTextButtons } from "@/components/share-text-buttons";
import { BibleReaderSearch } from "./bible-reader-search";
import { BibleQuickCombo, type QuickBibleBook } from "@/components/bible-quick-combo";
import { formatPassageText } from "@/lib/share-text";
import { ChapterNav, type ChapterNavTarget } from "@/components/chapter-nav";

export type ReaderBook = { id: string; slug: string; name: string };

export type ReaderProps = {
  books: QuickBibleBook[];
};

type Props = {
  books: QuickBibleBook[];
  book: ReaderBook;
  chapter: number;
  verses: string[];
  redLetter?: Record<number, RedLetterRange[]>;
  initialSelected: number[];
  initialFilter: boolean;
  previous: ChapterNavTarget | null;
  next: ChapterNavTarget | null;
};

/** Lector offline de un capítulo con selector de versículos y URL por hash. */
export function BibleChapterReader({
  books,
  book,
  chapter,
  verses,
  redLetter,
  initialSelected,
  initialFilter,
  previous,
  next,
}: Props) {
  const [selected, setSelected] = useState<number[]>(() =>
    initialFilter ? normalizeVerseSelection(initialSelected) : [],
  );
  const mountedRef = useRef(false);
  const skipInitialScrollRef = useRef(true);
  const interactingRef = useRef(false);
  const baseHref = `/biblia/${book.slug}/${chapter}`;
  const bookChapterCount = books.find((item) => item.slug === book.slug)?.chapterCount ?? 1;

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const initialHighlightSet = useMemo(
    () => new Set(normalizeVerseSelection(initialSelected)),
    [initialSelected],
  );
  const isFiltering = selected.length > 0;

  const visibleVerses = useMemo(
    () =>
      verses
        .map((text, index) => ({ verse: index + 1, text }))
        .filter((row) => !isFiltering || selectedSet.has(row.verse)),
    [verses, isFiltering, selectedSet],
  );

  const firstSelected = selected[0] ?? 1;
  const lastSelected = selected[selected.length - 1] ?? firstSelected;

  const shareVerses = useMemo(
    () =>
      verses
        .map((text, index) => ({ verse: index + 1, text }))
        .filter((row) => !isFiltering || selectedSet.has(row.verse)),
    [verses, isFiltering, selectedSet],
  );
  const shareText = formatPassageText({
    bookName: book.name,
    chapter,
    verses: shareVerses,
  });
  const sharePassage = {
    bookName: book.name,
    chapter,
    verses: shareVerses.map((row) => ({
      ...row,
      red: redLetter?.[row.verse],
    })),
  };

  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    const target = isFiltering
      ? `${baseHref}?v=${serializeVerseSelection(selected)}&filtrar=1`
      : baseHref;
    // Mantiene la URL del hash sincronizada sin recargar ni perder la selección.
    const nextHash = `#${target}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, "", nextHash);
    }
  }, [baseHref, isFiltering, selected]);

  // Si el versículo elegido queda fuera de la pantalla, lo acercamos sin
  // sacar al usuario de la lectura.
  useEffect(() => {
    if (skipInitialScrollRef.current) {
      skipInitialScrollRef.current = false;
      return;
    }
    if (!isFiltering || interactingRef.current) return;
    const frame = window.requestAnimationFrame(() => {
      if (interactingRef.current) return;
      const target = document.getElementById(`v${selected[0]}`);
      if (!target) return;
      const rect = target.getBoundingClientRect();
      if (rect.top < 200 || rect.top > window.innerHeight - 120) {
        target.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "auto"
            : "smooth",
          block: "center",
        });
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [isFiltering, selected]);

  function goToVerse(verse: number) {
    const element = document.getElementById(`v${verse}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
    } else if (isFiltering) {
      setSelected([verse]);
    }
  }

  return (
    <>
      <article
        aria-label={`${book.name} ${chapter}`}
        className="card p-5 md:p-9"
      >
        <header className="mb-6 flex flex-wrap items-center gap-2 border-b border-line/70 pb-4 lg:justify-between">
          <p className="ornament w-full lg:w-auto">
            Libro de {book.name} · capítulo {chapter}
          </p>
          <div className="flex min-w-0 flex-1 items-center gap-2 lg:flex-none">
            <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              {BIBLE_VERSION}
            </span>
            <div className="min-w-0 flex-1 lg:hidden">
              <ChapterNav compact previous={previous} next={next} />
            </div>
          </div>
        </header>

        <div className="no-print sticky top-16 z-30 -mx-5 mb-5 border-b border-line/70 bg-surface/95 px-5 py-3 backdrop-blur md:-mx-9 md:px-9">
          <BibleReaderSearch books={books} />
          <BibleQuickCombo
            books={books}
            bookSlug={book.slug}
            bookName={book.name}
            chapter={chapter}
            chapterCount={bookChapterCount}
            verseCount={verses.length}
            selected={selected}
            onSelectionChange={setSelected}
            onInteractingChange={(active) => {
              interactingRef.current = active;
            }}
          />
        </div>

        {isFiltering && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent-soft/30 px-3 py-2 text-xs text-muted">
            <p>
              <strong className="text-fg">Filtro activo:</strong> mostrando solo{" "}
              {formatVerseSelectionLabel(selected)} de {book.name} {chapter}.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {firstSelected > 1 && (
                <button
                  type="button"
                  onClick={() => setSelected([firstSelected - 1])}
                  className="font-semibold text-accent hover:underline"
                >
                  ← Versículo {firstSelected - 1}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelected([])}
                className="font-semibold text-accent hover:underline"
              >
                Ver capítulo completo
              </button>
              {lastSelected < verses.length && (
                <button
                  type="button"
                  onClick={() => setSelected([lastSelected + 1])}
                  className="font-semibold text-accent hover:underline"
                >
                  Versículo {lastSelected + 1} →
                </button>
              )}
            </div>
          </div>
        )}

        <div className="space-y-1">
          {visibleVerses.map(({ verse, text }) => {
            const highlighted = isFiltering
              ? selectedSet.has(verse)
              : initialHighlightSet.has(verse);
            const verseShareText = formatPassageText({
              bookName: book.name,
              chapter,
              verses: [{ verse, text }],
            });
            return (
              <p
                key={verse}
                id={`v${verse}`}
                data-verse={verse}
                data-highlighted={highlighted ? "true" : undefined}
                className={`verse -mx-2 scroll-mt-48 rounded-lg px-2 py-1.5 font-display text-[1.08rem] leading-8 text-fg/95 md:text-lg md:leading-9 ${
                  highlighted ? "bg-accent-soft ring-1 ring-accent/30" : ""
                }`}
              >
                <sup className="mr-2 select-none font-sans text-[10px] font-bold text-accent">
                  <button
                    type="button"
                    onClick={() => goToVerse(verse)}
                    aria-label={`Enlazar al versículo ${verse}`}
                    className="hover:underline"
                  >
                    {verse}
                  </button>
                </sup>
                {splitRedLetter(text, redLetter?.[verse]).map((part, index) =>
                  part.red ? (
                    <span key={index} className="jesus-words">
                      {part.text}
                    </span>
                  ) : (
                    <Fragment key={index}>{part.text}</Fragment>
                  ),
                )}
                <ShareTextButtons
                  text={verseShareText}
                  passage={{
                    bookName: book.name,
                    chapter,
                    verses: [{ verse, text, red: redLetter?.[verse] }],
                  }}
                  copyLabel={`Copiar ${book.name} ${chapter}:${verse}`}
                  whatsappLabel={`Compartir ${book.name} ${chapter}:${verse} por WhatsApp`}
                  compact
                  iconOnly
                  className="no-print ml-2 inline-flex align-middle"
                />
              </p>
            );
          })}
        </div>

        <footer className="mt-8 border-t border-line/70 pt-5">
          <p className="text-[11px] leading-relaxed text-muted/80">
            Texto bíblico:{" "}
            <a
              href={BIBLE_LICENSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-accent"
            >
              {BIBLE_ATTRIBUTION}
            </a>
            .{" "}
            <Link href="/biblia" className="underline hover:text-accent">
              Ver todos los libros
            </Link>
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-line/70 bg-surface-2/30 px-3 py-2">
            <ShareTextButtons
              text={shareText}
              passage={sharePassage}
              copyLabel={
                isFiltering
                  ? selected.length === 1
                    ? "Copiar versículo"
                    : "Copiar versículos"
                  : "Copiar capítulo"
              }
              whatsappLabel="Compartir por WhatsApp"
              compact
              className="no-print"
            />
            <span className="text-[11px] leading-snug text-muted">
              {isFiltering
                ? `Se comparte ${formatVerseSelectionLabel(selected)} de ${book.name} ${chapter}.`
                : `Se comparte ${book.name} ${chapter} completo; elige versículos para compartir solo una selección.`}
            </span>
          </div>
        </footer>
      </article>
    </>
  );
}
