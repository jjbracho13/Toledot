"use client";

import {
  useEffect,
  useMemo,
  useRef,
  type Dispatch,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  type SetStateAction,
} from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import {
  formatVerseSelectionLabel,
  normalizeVerseSelection,
  toggleVerseSelection,
} from "@/lib/verse-selection";

type VerseSelectorProps = {
  bookId: string;
  bookName: string;
  chapter: number;
  verseCount: number;
  selected: number[];
  onSelectionChange: Dispatch<SetStateAction<number[]>>;
};

type DragState = {
  pointerId: number;
  mode: "add" | "remove";
  lastVerse: number;
  visited: Set<number>;
  moved: boolean;
};

/**
 * Rejilla de versículos con selección múltiple: permite marcar versículos
 * continuos (22, 23, 24) o alternados (22 y 25), pulsando, con Mayús + clic o
 * arrastrando el cursor sobre la rejilla. El filtro se aplica al instante.
 */
export function VerseSelector({
  bookId,
  bookName,
  chapter,
  verseCount,
  selected,
  onSelectionChange,
}: VerseSelectorProps) {
  const anchorRef = useRef<number | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const suppressClickRef = useRef(false);
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const hasSelection = selected.length > 0;

  useEffect(() => {
    function finishDrag(event: PointerEvent) {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      dragRef.current = null;
      if (drag.moved) {
        // Evita que el clic que sigue al arrastre quite el último versículo.
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
    }

    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
    return () => {
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);
    };
  }, []);

  function handleClick(event: MouseEvent<HTMLButtonElement>, verse: number) {
    if (suppressClickRef.current) {
      event.preventDefault();
      return;
    }

    if (event.shiftKey && anchorRef.current != null) {
      const from = Math.min(anchorRef.current, verse);
      const to = Math.max(anchorRef.current, verse);
      onSelectionChange((current) => {
        const next = new Set(current);
        for (let item = from; item <= to; item++) next.add(item);
        return normalizeVerseSelection([...next]);
      });
      return;
    }

    anchorRef.current = verse;
    onSelectionChange((current) => toggleVerseSelection(current, verse));
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>, verse: number) {
    // En pantallas táctiles se mantiene el toque simple para no impedir el desplazamiento.
    if (event.pointerType === "touch" || event.button !== 0) return;
    // Mayús + clic usa la selección de rango del manejador de clic.
    if (event.shiftKey) return;

    dragRef.current = {
      pointerId: event.pointerId,
      mode: selectedSet.has(verse) ? "remove" : "add",
      lastVerse: verse,
      visited: new Set(),
      moved: false,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLButtonElement>("button[data-verse]");
    if (!button) return;

    const verse = Number(button.dataset.verse);
    if (!Number.isInteger(verse) || verse < 1 || verse > verseCount) return;

    if (!drag.moved) {
      if (verse === drag.lastVerse) return;
      drag.moved = true;
    }

    // Rellena también los números intermedios por si el cursor salta alguno.
    const from = Math.min(drag.lastVerse, verse);
    const to = Math.max(drag.lastVerse, verse);
    const toApply: number[] = [];
    for (let item = from; item <= to; item++) {
      if (drag.visited.has(item)) continue;
      drag.visited.add(item);
      toApply.push(item);
    }
    drag.lastVerse = verse;

    if (toApply.length === 0) return;

    onSelectionChange((current) => {
      const next = new Set(current);
      for (const item of toApply) {
        if (drag.mode === "add") next.add(item);
        else next.delete(item);
      }
      return normalizeVerseSelection([...next]);
    });
  }

  function clearSelection() {
    anchorRef.current = null;
    dragRef.current = null;
    onSelectionChange([]);
  }

  return (
    <div className="mt-3">
      <p className="text-[11px] leading-relaxed text-muted">
        Pulsa uno o varios números para seleccionarlos; vuelve a pulsar para quitarlos. También
        puedes <strong className="font-semibold text-fg">arrastrar el cursor</strong> sobre la
        rejilla para marcar varios seguidos. Con{" "}
        <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 font-sans text-[10px] font-semibold text-fg">
          Mayús
        </kbd>{" "}
        + clic marcas un rango continuo.
      </p>

      <nav
        aria-label={`Versículos de ${bookName} ${chapter}`}
        onPointerMove={handlePointerMove}
        className="mt-2 grid max-h-64 touch-pan-y grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1.5 overflow-y-auto pr-1"
      >
        {Array.from({ length: verseCount }, (_, index) => index + 1).map((verse) => {
          const active = selectedSet.has(verse);
          return (
            <button
              key={verse}
              type="button"
              data-verse={verse}
              draggable={false}
              onPointerDown={(event) => handlePointerDown(event, verse)}
              onClick={(event) => handleClick(event, verse)}
              aria-pressed={active}
              aria-label={`Versículo ${verse} de ${bookName} ${chapter}`}
              title={`${active ? "Quitar" : "Seleccionar"} versículo ${verse} (arrastra para seleccionar varios o usa Mayús + clic para un rango)`}
              className={`grid h-8 cursor-pointer select-none place-items-center rounded-lg text-xs font-semibold tabular-nums transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 ${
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
              {formatVerseSelectionLabel(selected)}. El filtro ya está aplicado.
            </>
          ) : (
            "Ningún versículo seleccionado. La lectura muestra el capítulo completo."
          )}
        </p>
        {hasSelection && (
          <button
            type="button"
            onClick={clearSelection}
            className="rounded-lg border border-line px-2.5 py-1.5 font-semibold text-muted transition hover:border-accent/45 hover:text-accent"
          >
            Limpiar selección
          </button>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
        <span>
          {hasSelection
            ? "La lectura se actualiza al instante."
            : "Elige versículos continuos (22, 23, 24) o alternados (22 y 25)."}
        </span>
        <Link
          href={`/buscar?tipo=versiculos&libro=${bookId}&capitulo=${chapter}`}
          className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
        >
          <Search className="size-3" />
          Buscar en este capítulo
        </Link>
      </div>
    </div>
  );
}
