"use client";

import { useMemo, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { Eye, Search } from "lucide-react";
import {
  bibleVerseSelectionHref,
  formatVerseSelectionLabel,
  normalizeVerseSelection,
  toggleVerseSelection,
} from "@/lib/verse-selection";

type VerseSelectorProps = {
  bookSlug: string;
  bookId: string;
  bookName: string;
  chapter: number;
  verseCount: number;
  /** Versículos que llegan en la URL (`?v=...`): filtro activo o pasaje resaltado. */
  initialSelected: number[];
};

/**
 * Rejilla de versículos con selección múltiple: permite marcar versículos
 * continuos (22, 23, 24) o alternados (22 y 25) antes de filtrar la lectura.
 */
export function VerseSelector({
  bookSlug,
  bookId,
  bookName,
  chapter,
  verseCount,
  initialSelected,
}: VerseSelectorProps) {
  const [selected, setSelected] = useState<number[]>(() =>
    normalizeVerseSelection(initialSelected),
  );
  const anchorRef = useRef<number | null>(null);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const hasSelection = selected.length > 0;
  const href = bibleVerseSelectionHref({ slug: bookSlug }, chapter, selected);

  function handleToggle(event: MouseEvent<HTMLButtonElement>, verse: number) {
    if (event.shiftKey && anchorRef.current != null) {
      const from = Math.min(anchorRef.current, verse);
      const to = Math.max(anchorRef.current, verse);
      setSelected((current) => {
        const next = new Set(current);
        for (let item = from; item <= to; item++) next.add(item);
        return normalizeVerseSelection([...next]);
      });
      return;
    }
    anchorRef.current = verse;
    setSelected((current) => toggleVerseSelection(current, verse));
  }

  function clearSelection() {
    anchorRef.current = null;
    setSelected([]);
  }

  return (
    <div className="mt-3">
      <p className="text-[11px] leading-relaxed text-muted">
        Pulsa uno o varios números para seleccionarlos; vuelve a pulsar para quitarlos. Con{" "}
        <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 font-sans text-[10px] font-semibold text-fg">
          Mayús
        </kbd>{" "}
        + clic marcas un rango continuo.
      </p>

      <nav
        aria-label={`Versículos de ${bookName} ${chapter}`}
        className="mt-2 grid max-h-64 grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1.5 overflow-y-auto pr-1"
      >
        {Array.from({ length: verseCount }, (_, index) => index + 1).map((verse) => {
          const active = selectedSet.has(verse);
          return (
            <button
              key={verse}
              type="button"
              onClick={(event) => handleToggle(event, verse)}
              aria-pressed={active}
              aria-label={`Versículo ${verse} de ${bookName} ${chapter}`}
              title={`${active ? "Quitar" : "Seleccionar"} versículo ${verse} (Mayús + clic para un rango)`}
              className={`grid h-8 place-items-center rounded-lg text-xs font-semibold tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
                active
                  ? "bg-accent text-white shadow-sm ring-2 ring-accent/30"
                  : "bg-surface-2/70 text-muted hover:bg-accent-soft hover:text-accent"
              }`}
            >
              {verse}
            </button>
          );
        })}
      </nav>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-3 text-[11px] text-muted">
        <p aria-live="polite" className="min-w-0">
          {hasSelection ? (
            <>
              <strong className="font-semibold text-fg">
                {selected.length === 1
                  ? "1 versículo seleccionado"
                  : `${selected.length} versículos seleccionados`}
                :
              </strong>{" "}
              {formatVerseSelectionLabel(selected)}.
            </>
          ) : (
            "Ningún versículo seleccionado. Puedes elegir continuos (22, 23, 24) o alternados (22 y 25)."
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {hasSelection && (
            <button
              type="button"
              onClick={clearSelection}
              className="rounded-lg border border-line px-2.5 py-1.5 font-semibold text-muted transition hover:border-accent/45 hover:text-accent"
            >
              Limpiar selección
            </button>
          )}
          {hasSelection ? (
            <Link
              href={href}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 font-semibold text-white shadow-sm transition hover:bg-accent/90"
            >
              <Eye className="size-3.5" />
              Mostrar selección
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="inline-flex items-center gap-1.5 rounded-lg bg-surface-2 px-3 py-1.5 font-semibold text-muted/60"
            >
              <Eye className="size-3.5" />
              Mostrar selección
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
        <span>Filtra la lectura a los versículos que elijas.</span>
        <div className="flex flex-wrap items-center gap-3">
          {initialSelected.length > 0 && (
            <Link
              href={`/biblia/${bookSlug}/${chapter}`}
              className="font-semibold text-accent hover:underline"
            >
              Ver capítulo completo
            </Link>
          )}
          <Link
            href={`/buscar?tipo=versiculos&libro=${bookId}&capitulo=${chapter}`}
            className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
          >
            <Search className="size-3" />
            Buscar en este capítulo
          </Link>
        </div>
      </div>
    </div>
  );
}
