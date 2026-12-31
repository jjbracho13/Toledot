"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { formatVerseSelectionLabel, normalizeVerseSelection } from "@/lib/verse-selection";

export type QuickBibleBook = {
  slug: string;
  name: string;
  testament: "AT" | "NT";
  chapterCount: number;
};

type OpenPanel = "book" | "chapter" | "verses" | null;

const GROUPS: { testament: "AT" | "NT"; title: string }[] = [
  { testament: "AT", title: "Antiguo Testamento" },
  { testament: "NT", title: "Nuevo Testamento" },
];

function triggerClass(open: boolean) {
  return `flex w-full items-center justify-between gap-1 rounded-xl border px-2.5 py-2 text-left transition sm:px-3 ${
    open
      ? "border-accent/60 bg-accent-soft/40 text-fg"
      : "border-line bg-surface text-fg hover:border-accent/45"
  }`;
}

function checkboxClass() {
  return "size-3.5 shrink-0 accent-[var(--accent)]";
}

/**
 * Navegación rápida con tres combos horizontales (libro, capítulo y
 * versículos). Libro y capítulo navegan al instante; los versículos son un
 * multicombo con casillas que filtra la lectura automáticamente.
 */
export function BibleQuickCombo({
  books,
  bookSlug,
  bookName,
  chapter,
  chapterCount,
  verseCount,
  selected,
  onSelectionChange,
}: {
  books: QuickBibleBook[];
  bookSlug: string;
  bookName: string;
  chapter: number;
  chapterCount: number;
  verseCount: number;
  selected: number[];
  onSelectionChange: (verses: number[]) => void;
}) {
  const [open, setOpen] = useState<OpenPanel>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const isFiltering = selected.length > 0;
  const allVerses = useMemo(
    () => Array.from({ length: verseCount }, (_, index) => index + 1),
    [verseCount],
  );
  const checkedVerses = useMemo(
    () => (isFiltering ? selectedSet : new Set(allVerses)),
    [allVerses, isFiltering, selectedSet],
  );

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function togglePanel(panel: Exclude<OpenPanel, null>) {
    setOpen((current) => (current === panel ? null : panel));
  }

  function toggleVerse(verse: number) {
    const next = new Set(checkedVerses);
    if (next.has(verse)) next.delete(verse);
    else next.add(verse);
    // El capítulo completo (sin filtro) equivale a todas las casillas marcadas.
    if (next.size === 0) return;
    if (next.size === verseCount) {
      onSelectionChange([]);
      return;
    }
    onSelectionChange(normalizeVerseSelection([...next]));
  }

  function toggleAllVerses() {
    if (isFiltering) onSelectionChange([]);
  }

  const versesSummary = isFiltering
    ? `${selected.length} de ${verseCount}`
    : `Todos (${verseCount})`;

  return (
    <div
      ref={rootRef}
      className="no-print mb-4 grid grid-cols-3 gap-2"
      aria-label="Búsqueda rápida en la Biblia"
    >
      {/* Libro */}
      <div className="relative min-w-0">
        <button
          type="button"
          aria-label={`Libro: ${bookName}`}
          aria-expanded={open === "book"}
          aria-haspopup="listbox"
          onClick={() => togglePanel("book")}
          className={triggerClass(open === "book")}
        >
          <span className="min-w-0">
            <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
              Libro
            </span>
            <span className="block truncate text-[11px] font-semibold sm:text-xs">{bookName}</span>
          </span>
          <ChevronDown
            className={`size-3.5 shrink-0 text-muted transition ${open === "book" ? "rotate-180 text-accent" : ""}`}
          />
        </button>
        {open === "book" && (
          <div className="absolute left-0 top-full z-40 mt-1 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface p-1.5 shadow-xl">
            <div className="max-h-72 overflow-y-auto overscroll-contain pr-1" role="listbox" aria-label="Elegir libro">
              {GROUPS.map((group) => (
                <div key={group.testament}>
                  <p className="px-2 pb-1 pt-2 text-[9px] font-bold uppercase tracking-[0.16em] text-accent">
                    {group.title}
                  </p>
                  {books
                    .filter((item) => item.testament === group.testament)
                    .map((item) => {
                      const active = item.slug === bookSlug;
                      return (
                        <Link
                          key={item.slug}
                          href={`/biblia/${item.slug}/1`}
                          aria-label={`Elegir ${item.name}`}
                          aria-current={active ? "page" : undefined}
                          onClick={() => setOpen(null)}
                          className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition ${
                            active
                              ? "bg-accent-soft font-semibold text-accent"
                              : "text-fg hover:bg-surface-2"
                          }`}
                        >
                          <input
                            type="checkbox"
                            readOnly
                            checked={active}
                            tabIndex={-1}
                            aria-hidden="true"
                            className={`pointer-events-none ${checkboxClass()}`}
                          />
                          <span className="min-w-0 flex-1 truncate">{item.name}</span>
                          <span className="shrink-0 text-[10px] tabular-nums text-muted/70">
                            {item.chapterCount}
                          </span>
                        </Link>
                      );
                    })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Capítulo */}
      <div className="relative min-w-0">
        <button
          type="button"
          aria-label={`Capítulo: ${chapter}`}
          aria-expanded={open === "chapter"}
          aria-haspopup="listbox"
          onClick={() => togglePanel("chapter")}
          className={triggerClass(open === "chapter")}
        >
          <span className="min-w-0">
            <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
              Capítulo
            </span>
            <span className="block truncate text-[11px] font-semibold sm:text-xs">
              {chapter} de {chapterCount}
            </span>
          </span>
          <ChevronDown
            className={`size-3.5 shrink-0 text-muted transition ${open === "chapter" ? "rotate-180 text-accent" : ""}`}
          />
        </button>
        {open === "chapter" && (
          <div className="absolute left-0 top-full z-40 mt-1 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface p-1.5 shadow-xl">
            <p className="px-2 pb-1 pt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-accent">
              Capítulos de {bookName}
            </p>
            <div
              className="grid max-h-64 grid-cols-5 gap-1 overflow-y-auto overscroll-contain p-1"
              role="listbox"
              aria-label={`Capítulos de ${bookName}`}
            >
              {Array.from({ length: chapterCount }, (_, index) => index + 1).map((number) => {
                const active = number === chapter;
                return (
                  <Link
                    key={number}
                    href={`/biblia/${bookSlug}/${number}`}
                    aria-label={`Elegir capítulo ${number} de ${bookName}`}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(null)}
                    className={`grid h-8 place-items-center gap-0 rounded-lg text-xs font-semibold tabular-nums transition ${
                      active
                        ? "bg-accent text-white shadow-sm"
                        : "bg-surface-2/70 text-muted hover:bg-accent-soft hover:text-accent"
                    }`}
                  >
                    {number}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Versículos (multicombo) */}
      <div className="relative min-w-0">
        <button
          type="button"
          aria-label={`Versículos: ${versesSummary}`}
          aria-expanded={open === "verses"}
          aria-haspopup="listbox"
          onClick={() => togglePanel("verses")}
          className={triggerClass(open === "verses")}
        >
          <span className="min-w-0">
            <span className="block text-[9px] font-bold uppercase tracking-[0.14em] text-muted">
              Versículos
            </span>
            <span className="block truncate text-[11px] font-semibold sm:text-xs">{versesSummary}</span>
          </span>
          <ChevronDown
            className={`size-3.5 shrink-0 text-muted transition ${open === "verses" ? "rotate-180 text-accent" : ""}`}
          />
        </button>
        {open === "verses" && (
          <div className="absolute right-0 top-full z-40 mt-1 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface p-2 shadow-xl">
            <div className="flex items-center justify-between gap-2 border-b border-line/70 pb-1.5">
              <label className="flex cursor-pointer items-center gap-2 text-[11px] font-semibold text-fg">
                <input
                  type="checkbox"
                  checked={!isFiltering}
                  onChange={toggleAllVerses}
                  aria-label={`Todos los versículos de ${bookName} ${chapter}`}
                  className={checkboxClass()}
                />
                Todos ({verseCount})
              </label>
              <span className="text-[10px] text-muted">
                {isFiltering ? formatVerseSelectionLabel(selected) : `${bookName} ${chapter}`}
              </span>
            </div>
            <div
              role="group"
              aria-label={`Versículos de ${bookName} ${chapter}`}
              className="mt-1.5 grid max-h-56 grid-cols-4 gap-1 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-5"
            >
              {allVerses.map((verse) => {
                const checked = checkedVerses.has(verse);
                return (
                  <label
                    key={verse}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-1.5 py-1 text-[11px] font-semibold tabular-nums transition ${
                      checked
                        ? "border-accent/40 bg-accent-soft/40 text-accent"
                        : "border-line/70 bg-surface-2/40 text-muted hover:border-accent/40"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleVerse(verse)}
                      aria-label={`Versículo ${verse} de ${bookName} ${chapter}`}
                      className={checkboxClass()}
                    />
                    {verse}
                    {checked && <Check className="ml-auto size-3 shrink-0 opacity-60" />}
                  </label>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
