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
  /** Avisa mientras hay un puntero o toque activo sobre la rejilla. */
  onInteractingChange?: (interacting: boolean) => void;
};

type DragState = {
  pointerId: number;
  mode: "add" | "remove";
  lastVerse: number;
  visited: Set<number>;
  moved: boolean;
};

type TouchGesture = {
  pointerId: number;
  startX: number;
  startY: number;
  lastY: number;
  startVerse: number;
  /** pending: aún es un toque; paint: marcando; scroll: desplazando la página o la rejilla. */
  mode: "pending" | "paint" | "scroll";
  paintMode: "add" | "remove";
  lastVerse: number;
  visited: Set<number>;
  moved: boolean;
  timer: number | null;
  scroller: HTMLElement | null;
};

/** Mantener pulsado un número inicia el arrastre en cualquier dirección. */
const TOUCH_HOLD_MS = 350;
const TOUCH_THRESHOLD_PX = 7;

/**
 * Rejilla de versículos con selección múltiple: permite marcar versículos
 * continuos (22, 23, 24) o alternados (22 y 25), pulsando, con Mayús + clic o
 * arrastrando el cursor sobre la rejilla (también con el dedo en pantalla
 * táctil). El filtro se aplica al instante.
 */
export function VerseSelector({
  bookId,
  bookName,
  chapter,
  verseCount,
  selected,
  onSelectionChange,
  onInteractingChange,
}: VerseSelectorProps) {
  const anchorRef = useRef<number | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const touchRef = useRef<TouchGesture | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const suppressClickRef = useRef(false);
  const onInteractingChangeRef = useRef(onInteractingChange);
  onInteractingChangeRef.current = onInteractingChange;
  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const hasSelection = selected.length > 0;

  useEffect(() => {
    function finishPointer(event: PointerEvent) {
      const touch = touchRef.current;
      if (touch && touch.pointerId === event.pointerId) {
        if (touch.timer != null) window.clearTimeout(touch.timer);
        touch.timer = null;
        touchRef.current = null;
        onInteractingChangeRef.current?.(false);
        if (touch.moved || event.type === "pointercancel") {
          // Evita que el clic posterior al arrastre o desplazamiento quite la selección.
          suppressClickRef.current = true;
          window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 0);
        }
        return;
      }

      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      dragRef.current = null;
      onInteractingChangeRef.current?.(false);
      if (drag.moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 0);
      }
    }

    window.addEventListener("pointerup", finishPointer);
    window.addEventListener("pointercancel", finishPointer);
    return () => {
      window.removeEventListener("pointerup", finishPointer);
      window.removeEventListener("pointercancel", finishPointer);
      const touch = touchRef.current;
      if (touch?.timer != null) window.clearTimeout(touch.timer);
      touchRef.current = null;
      dragRef.current = null;
      onInteractingChangeRef.current?.(false);
    };
  }, []);

  function verseAtPoint(clientX: number, clientY: number): number | null {
    const element = document.elementFromPoint(clientX, clientY);
    const button = element?.closest<HTMLButtonElement>("button[data-verse]");
    if (!button || !navRef.current?.contains(button)) return null;
    const verse = Number(button.dataset.verse);
    return Number.isInteger(verse) && verse >= 1 && verse <= verseCount ? verse : null;
  }

  function applyVersesToGesture(gesture: TouchGesture, verse: number) {
    if (gesture.mode !== "paint") return;
    const from = Math.min(gesture.lastVerse, verse);
    const to = Math.max(gesture.lastVerse, verse);
    const toApply: number[] = [];
    for (let item = from; item <= to; item++) {
      if (gesture.visited.has(item)) continue;
      gesture.visited.add(item);
      toApply.push(item);
    }
    gesture.lastVerse = verse;
    if (toApply.length === 0) return;

    onSelectionChange((current) => {
      const next = new Set(current);
      for (const item of toApply) {
        if (gesture.paintMode === "add") next.add(item);
        else next.delete(item);
      }
      return normalizeVerseSelection([...next]);
    });
  }

  function startTouchGesture(event: ReactPointerEvent<HTMLButtonElement>, verse: number) {
    const nav = navRef.current;
    const gesture: TouchGesture = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastY: event.clientY,
      startVerse: verse,
      mode: "pending",
      paintMode: selectedSet.has(verse) ? "remove" : "add",
      lastVerse: verse,
      visited: new Set(),
      moved: false,
      timer: null,
      scroller: nav && nav.scrollHeight > nav.clientHeight + 1 ? nav : null,
    };
    gesture.timer = window.setTimeout(() => {
      gesture.timer = null;
      if (touchRef.current !== gesture || gesture.mode !== "pending") return;
      // Mantener pulsado inicia el arrastre: marca el número inicial y permite
      // continuar en cualquier dirección sin que la página se desplace.
      gesture.mode = "paint";
      gesture.moved = true;
      applyVersesToGesture(gesture, gesture.startVerse);
    }, TOUCH_HOLD_MS);
    touchRef.current = gesture;
  }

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
    if (event.pointerType === "touch") {
      if (!event.isPrimary) return;
      onInteractingChangeRef.current?.(true);
      startTouchGesture(event, verse);
      return;
    }
    if (event.button !== 0) return;
    // Mayús + clic usa la selección de rango del manejador de clic.
    if (event.shiftKey) return;

    onInteractingChangeRef.current?.(true);
    dragRef.current = {
      pointerId: event.pointerId,
      mode: selectedSet.has(verse) ? "remove" : "add",
      lastVerse: verse,
      visited: new Set(),
      moved: false,
    };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") {
      const gesture = touchRef.current;
      if (!gesture || gesture.pointerId !== event.pointerId) return;

      if (gesture.mode === "pending") {
        const dx = event.clientX - gesture.startX;
        const dy = event.clientY - gesture.startY;
        if (Math.hypot(dx, dy) < TOUCH_THRESHOLD_PX) return;
        gesture.moved = true;
        if (gesture.timer != null) {
          window.clearTimeout(gesture.timer);
          gesture.timer = null;
        }
        if (Math.abs(dx) > Math.abs(dy)) {
          // Arrastre horizontal inmediato: marca del número inicial al actual.
          gesture.mode = "paint";
          const verse = verseAtPoint(event.clientX, event.clientY) ?? gesture.startVerse;
          applyVersesToGesture(gesture, verse);
          return;
        }
        // Deslizamiento vertical: desplaza la rejilla (si tiene scroll propio)
        // o la página, sin marcar versículos.
        gesture.mode = "scroll";
        gesture.lastY = gesture.startY;
      }

      if (gesture.mode === "paint") {
        const verse = verseAtPoint(event.clientX, event.clientY);
        if (verse != null) applyVersesToGesture(gesture, verse);
        return;
      }

      if (gesture.mode === "scroll") {
        const deltaY = gesture.lastY - event.clientY;
        gesture.lastY = event.clientY;
        if (deltaY === 0) return;
        if (gesture.scroller) {
          const before = gesture.scroller.scrollTop;
          const max = gesture.scroller.scrollHeight - gesture.scroller.clientHeight;
          gesture.scroller.scrollTop = Math.max(0, Math.min(max, before + deltaY));
          const applied = gesture.scroller.scrollTop - before;
          if (Math.abs(applied) < Math.abs(deltaY)) {
            window.scrollBy(0, deltaY - applied);
          }
        } else {
          window.scrollBy(0, deltaY);
        }
      }
      return;
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const verse = verseAtPoint(event.clientX, event.clientY);
    if (verse == null) return;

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
    const gesture = touchRef.current;
    if (gesture?.timer != null) window.clearTimeout(gesture.timer);
    touchRef.current = null;
    onSelectionChange([]);
  }

  return (
    <div className="mt-3">
      <p className="text-[11px] leading-relaxed text-muted">
        Toca uno o varios números para filtrar la lectura; vuelve a tocarlos para quitarlos. La
        lectura se actualiza al instante.
      </p>
      <details className="group mt-1.5 text-[11px] text-muted">
        <summary className="inline-flex cursor-pointer list-none items-center gap-1 font-semibold text-accent [&::-webkit-details-marker]:hidden">
          <span className="transition group-open:rotate-90">›</span>
          Cómo seleccionar varios
        </summary>
        <p className="mt-1.5 rounded-lg border border-line/70 bg-surface-2/50 px-3 py-2 leading-relaxed">
          Arrastra el cursor sobre la rejilla para marcar varios seguidos. En pantalla táctil,
          desliza en horizontal para marcar, en vertical para desplazar o mantén pulsado un
          número y arrastra para seleccionar en cualquier dirección. Con{" "}
          <kbd className="rounded border border-line bg-surface-2 px-1 py-0.5 font-sans text-[10px] font-semibold text-fg">
            Mayús
          </kbd>{" "}
          + clic marcas un rango continuo.
        </p>
      </details>

      <nav
        ref={navRef}
        aria-label={`Versículos de ${bookName} ${chapter}`}
        onPointerMove={handlePointerMove}
        className="mt-2 grid max-h-44 touch-none grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1.5 overflow-y-auto overscroll-contain pr-1 sm:max-h-56"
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

      <div className="mt-2.5 flex flex-col gap-2 border-t border-line/60 pt-2.5 text-[11px] text-muted sm:flex-row sm:items-center sm:justify-between">
        <p aria-live="polite" className="w-full leading-relaxed sm:min-w-0 sm:flex-1">
          {hasSelection ? (
            <>
              <strong className="font-semibold text-fg">
                {selected.length === 1 ? "1 versículo" : `${selected.length} versículos`}:
              </strong>{" "}
              {formatVerseSelectionLabel(selected)}. Mostrando solo esta selección.
            </>
          ) : (
            "Ningún versículo seleccionado: se muestra el capítulo completo."
          )}
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {hasSelection && (
            <button
              type="button"
              onClick={clearSelection}
              className="rounded-lg border border-line px-2.5 py-1.5 font-semibold text-muted transition hover:border-accent/45 hover:text-accent"
            >
              Limpiar selección
            </button>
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
