"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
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

/** Mantener pulsado un versículo inicia la selección múltiple sin cerrar el panel. */
const LONG_PRESS_MS = 350;

type VerseGesture = {
  pointerId: number;
  kind: "mouse" | "touch";
  anchor: number;
  last: number;
  mode: "add" | "remove" | "scroll";
  working: Set<number>;
  visited: Set<number>;
  moved: boolean;
  pending: boolean;
  startX: number;
  startY: number;
  lastY: number;
  scroller: HTMLElement | null;
  timer: number | null;
};

function applyGestureRange(gesture: VerseGesture, verse: number): number[] {
  const from = Math.min(gesture.last, verse);
  const to = Math.max(gesture.last, verse);
  for (let number = from; number <= to; number++) {
    if (gesture.visited.has(number)) continue;
    gesture.visited.add(number);
    if (gesture.mode === "add") gesture.working.add(number);
    else gesture.working.delete(number);
  }
  gesture.last = verse;
  return gesture.working.size === 0
    ? []
    : normalizeVerseSelection([...gesture.working]);
}

function triggerClass(open: boolean) {
  return `flex w-full items-center justify-between gap-1 rounded-xl border px-2.5 py-2 text-left transition sm:px-3 ${
    open
      ? "border-accent/60 bg-accent-soft/40 text-fg"
      : "border-line bg-surface text-fg hover:border-accent/45"
  }`;
}

/**
 * Navegación rápida con tres combos horizontales (libro, capítulo y
 * versículos). Libro y capítulo navegan al instante; los versículos son un
 * combo numérico de selección múltiple que filtra la lectura automáticamente.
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
  onInteractingChange,
}: {
  books: QuickBibleBook[];
  bookSlug: string;
  bookName: string;
  chapter: number;
  chapterCount: number;
  verseCount: number;
  selected: number[];
  onSelectionChange: (verses: number[]) => void;
  /** Avisa mientras hay un puntero o toque activo sobre el combo de versículos. */
  onInteractingChange?: (interacting: boolean) => void;
}) {
  const [open, setOpen] = useState<OpenPanel>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<VerseGesture | null>(null);
  /** Tras una pulsación larga, el panel sigue abierto hasta otra pulsación larga. */
  const multiModeRef = useRef(false);
  const onSelectionChangeRef = useRef(onSelectionChange);
  onSelectionChangeRef.current = onSelectionChange;
  const onInteractingChangeRef = useRef(onInteractingChange);
  onInteractingChangeRef.current = onInteractingChange;

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const isFiltering = selected.length > 0;
  const allVerses = useMemo(
    () => Array.from({ length: verseCount }, (_, index) => index + 1),
    [verseCount],
  );

  useEffect(() => {
    if (open !== "verses") multiModeRef.current = false;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(null);
    }
    function onPointerUp(event: PointerEvent) {
      const gesture = dragRef.current;
      if (!gesture || gesture.pointerId !== event.pointerId) return;
      if (gesture.timer != null) {
        window.clearTimeout(gesture.timer);
        gesture.timer = null;
      }
      if (gesture.pending && event.type === "pointerup") {
        // Toque corto: selecciona o quita ese versículo y cierra el panel.
        gesture.pending = false;
        onSelectionChangeRef.current(applyGestureRange(gesture, gesture.anchor));
        if (!multiModeRef.current) setOpen(null);
      } else if (
        gesture.kind === "mouse" &&
        !gesture.moved &&
        event.type === "pointerup"
      ) {
        // Clic corto con ratón: selecciona o quita y cierra salvo que ya
        // estemos encadenando varios versículos tras una pulsación larga.
        onSelectionChangeRef.current(applyGestureRange(gesture, gesture.anchor));
        if (!multiModeRef.current) setOpen(null);
      }
      dragRef.current = null;
      // Se libera en el siguiente tick para que el lector no desplace la
      // página mientras el dedo o el cursor aún están sobre el combo.
      window.setTimeout(() => onInteractingChangeRef.current?.(false), 0);
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      const gesture = dragRef.current;
      if (gesture?.timer != null) window.clearTimeout(gesture.timer);
      dragRef.current = null;
      onInteractingChangeRef.current?.(false);
    };
  }, [open]);

  function togglePanel(panel: Exclude<OpenPanel, null>) {
    setOpen((current) => (current === panel ? null : panel));
  }

  function verseAtPoint(clientX: number, clientY: number): number | null {
    const element = document.elementFromPoint(clientX, clientY);
    const button = element?.closest<HTMLElement>("[data-quick-verse]");
    if (!button || !gridRef.current?.contains(button)) return null;
    const verse = Number(button.dataset.quickVerse);
    return Number.isInteger(verse) && verse >= 1 && verse <= verseCount ? verse : null;
  }

  function createGesture(
    event: ReactPointerEvent<HTMLButtonElement>,
    verse: number,
    kind: VerseGesture["kind"],
  ): VerseGesture {
    const active = isFiltering && selectedSet.has(verse);
    const grid = gridRef.current;
    return {
      pointerId: event.pointerId,
      kind,
      anchor: verse,
      last: verse,
      mode: active ? "remove" : "add",
      working: new Set(isFiltering ? selected : []),
      visited: new Set(),
      moved: false,
      pending: kind === "touch",
      startX: event.clientX,
      startY: event.clientY,
      lastY: event.clientY,
      scroller: grid && grid.scrollHeight > grid.clientHeight + 1 ? grid : null,
      timer: null,
    };
  }

  function scrollByGesture(gesture: VerseGesture, deltaY: number) {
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

  function scheduleLongPress(gesture: VerseGesture) {
    gesture.timer = window.setTimeout(() => {
      if (dragRef.current !== gesture) return;
      gesture.timer = null;
      if (multiModeRef.current) {
        // Segunda pulsación larga: termina la selección y cierra el panel.
        dragRef.current = null;
        onInteractingChangeRef.current?.(false);
        setOpen(null);
        return;
      }
      // Primera pulsación larga: selecciona el versículo y deja el panel
      // abierto para seguir eligiendo; otra pulsación larga lo cerrará.
      multiModeRef.current = true;
      gesture.pending = false;
      gesture.moved = true;
      onSelectionChangeRef.current(applyGestureRange(gesture, gesture.anchor));
    }, LONG_PRESS_MS);
  }

  function handleVersePointerDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    verse: number,
  ) {
    if (event.pointerType === "touch") {
      if (!event.isPrimary) return;
      onInteractingChangeRef.current?.(true);
      const gesture = createGesture(event, verse, "touch");
      scheduleLongPress(gesture);
      dragRef.current = gesture;
      return;
    }
    if (event.button !== 0) return;
    event.preventDefault();
    onInteractingChangeRef.current?.(true);
    const gesture = createGesture(event, verse, "mouse");
    scheduleLongPress(gesture);
    dragRef.current = gesture;
  }

  function handleGridPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const gesture = dragRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;

    if (gesture.pending) {
      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;
      if (Math.hypot(dx, dy) < 7) return;
      if (gesture.timer != null) {
        window.clearTimeout(gesture.timer);
        gesture.timer = null;
      }
      if (Math.abs(dx) <= Math.abs(dy)) {
        // Desplazamiento vertical: desplaza la rejilla o la página sin marcar.
        gesture.pending = false;
        gesture.moved = true;
        gesture.mode = "scroll";
        scrollByGesture(gesture, gesture.startY - event.clientY);
        gesture.lastY = event.clientY;
        return;
      }
      gesture.pending = false;
      gesture.moved = true;
      const verse = verseAtPoint(event.clientX, event.clientY) ?? gesture.anchor;
      onSelectionChangeRef.current(applyGestureRange(gesture, verse));
      return;
    }

    if (gesture.mode === "scroll") {
      const deltaY = gesture.lastY - event.clientY;
      gesture.lastY = event.clientY;
      scrollByGesture(gesture, deltaY);
      return;
    }

    const verse = verseAtPoint(event.clientX, event.clientY);
    if (verse == null || verse === gesture.last) return;
    if (gesture.timer != null) {
      // Al arrastrar ya no es una pulsación larga: es selección por arrastre.
      window.clearTimeout(gesture.timer);
      gesture.timer = null;
    }
    gesture.moved = true;
    onSelectionChangeRef.current(applyGestureRange(gesture, verse));
  }

  function toggleVerse(verse: number) {
    // Sin filtro activo (todo el capítulo): el primer toque inicia una selección
    // con ese versículo. Después cada toque añade o quita versículos.
    if (!isFiltering) {
      onSelectionChange([verse]);
      return;
    }
    const next = new Set(selectedSet);
    if (next.has(verse)) next.delete(verse);
    else next.add(verse);
    onSelectionChange(next.size === 0 ? [] : normalizeVerseSelection([...next]));
  }

  const versesSummary = isFiltering
    ? `${selected.length} de ${verseCount}`
    : `Todos (${verseCount})`;

  return (
    <div
      ref={rootRef}
      className="no-print grid grid-cols-3 gap-2"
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
                          <span className="min-w-0 flex-1 truncate">{item.name}</span>
                          {active && <Check className="size-3.5 shrink-0" />}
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

      {/* Versículos (selección múltiple) */}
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
              <button
                type="button"
                aria-label={`Todos los versículos de ${bookName} ${chapter}`}
                aria-pressed={!isFiltering}
                onClick={() => {
                  multiModeRef.current = false;
                  onSelectionChange([]);
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-[11px] font-semibold transition ${
                  !isFiltering
                    ? "bg-accent-soft text-accent"
                    : "text-muted hover:text-accent"
                }`}
              >
                <Check
                  className={`size-3 shrink-0 ${!isFiltering ? "opacity-100" : "opacity-0"}`}
                />
                Todos ({verseCount})
              </button>
              <span className="truncate text-[10px] text-muted">
                {isFiltering ? formatVerseSelectionLabel(selected) : `${bookName} ${chapter}`}
              </span>
            </div>
            <div
              ref={gridRef}
              role="group"
              aria-label={`Versículos de ${bookName} ${chapter}`}
              onPointerMove={handleGridPointerMove}
              className="mt-1.5 grid max-h-56 touch-none select-none grid-cols-6 gap-1 overflow-y-auto overscroll-contain pr-1"
            >
              {allVerses.map((verse) => {
                const active = isFiltering && selectedSet.has(verse);
                return (
                  <button
                    key={verse}
                    type="button"
                    draggable={false}
                    data-quick-verse={verse}
                    aria-label={`Versículo ${verse} de ${bookName} ${chapter}`}
                    aria-pressed={active}
                    title={`${active ? "Quitar" : "Seleccionar"} versículo ${verse} (arrastra para seleccionar varios)`}
                    onPointerDown={(event) => handleVersePointerDown(event, verse)}
                    onContextMenu={(event) => event.preventDefault()}
                    onClick={(event) => {
                      // El puntero ya se gestiona con pointerdown/up; aquí solo teclado.
                      if (event.detail !== 0) return;
                      toggleVerse(verse);
                      if (!multiModeRef.current) setOpen(null);
                    }}
                    className={`grid h-8 cursor-pointer touch-none select-none place-items-center rounded-lg text-xs font-semibold tabular-nums transition ${
                      active
                        ? "bg-accent text-white shadow-sm"
                        : "bg-surface-2/70 text-muted hover:bg-accent-soft hover:text-accent"
                    }`}
                  >
                    {verse}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
