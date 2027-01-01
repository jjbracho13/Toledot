import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { BIBLE_ATTRIBUTION, BIBLE_LICENSE_URL, BIBLE_VERSION } from "@/lib/bible-meta";
import {
  formatVerseSelectionLabel,
  normalizeVerseSelection,
  serializeVerseSelection,
} from "@/lib/verse-selection";
import { splitRedLetter, type RedLetterRange } from "@/lib/red-letter";
import { ShareTextButtons } from "@/components/share-text-buttons";
import { BibleQuickCombo, type QuickBibleBook } from "@/components/bible-quick-combo";
import { formatPassageText } from "@/lib/share-text";
import { ChapterNav, type ChapterNavTarget } from "@/components/chapter-nav";
import { VerseSelector } from "@/components/verse-selector";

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
  const articleRef = useRef<HTMLElement>(null);
  const [lockedHeight, setLockedHeight] = useState<number | null>(null);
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
      if (rect.top < 72 || rect.top > window.innerHeight - 120) {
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
        ref={articleRef}
        aria-label={`${book.name} ${chapter}`}
        className="card p-5 md:p-9"
        style={lockedHeight != null ? { minHeight: lockedHeight } : undefined}
      >
        <header className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-4">
          <p className="ornament">
            Libro de {book.name} · capítulo {chapter}
          </p>
          <span className="rounded-full border border-line px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            {BIBLE_VERSION}
          </span>
        </header>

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

        <details
          className="group mb-5 rounded-xl border border-line/70 bg-surface-2/30 px-3.5 py-3"
          open={initialFilter ? true : undefined}
        >
          <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg text-sm transition [&::-webkit-details-marker]:hidden">
            <ChevronRight className="size-3.5 shrink-0 text-accent transition group-open:rotate-90" />
            <span className="min-w-0 flex-1 truncate font-semibold text-accent">
              {isFiltering
                ? `Versículos seleccionados (${selected.length})`
                : `Elegir versículos de ${book.name} ${chapter}`}
            </span>
            <span className="shrink-0 text-[10px] tabular-nums text-muted/70">
              {verses.length}
            </span>
          </summary>
          <VerseSelector
            bookId={book.id}
            bookName={book.name}
            chapter={chapter}
            verseCount={verses.length}
            selected={selected}
            onSelectionChange={setSelected}
            onInteractingChange={(active) => {
              interactingRef.current = active;
              // Evita que el capítulo se encoja bajo el dedo y desplace la rejilla
              // mientras se arrastra para seleccionar varios versículos.
              setLockedHeight(active ? (articleRef.current?.offsetHeight ?? null) : null);
            }}
          />
        </details>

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

        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-line/70 bg-surface-2/30 px-3 py-2">
          <ShareTextButtons
            text={shareText}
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
                className={`verse -mx-2 scroll-mt-24 rounded-lg px-2 py-1.5 font-display text-[1.08rem] leading-8 text-fg/95 md:text-lg md:leading-9 ${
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
          <ChapterNav previous={previous} next={next} />
          <p className="mt-5 text-[11px] leading-relaxed text-muted/80">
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
        </footer>
      </article>
    </>
  );
}
