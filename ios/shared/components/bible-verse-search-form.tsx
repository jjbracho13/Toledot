"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpenText, ChevronDown, X } from "lucide-react";
import { formatNumberList } from "@/lib/verse-filters";

export type SearchBibleBook = {
  id: string;
  name: string;
  testament: "AT" | "NT";
  /** Cantidad de versículos por capítulo (índice 0 = capítulo 1). */
  chapters: number[];
};

type Filters = {
  testamento: "" | "AT" | "NT";
  libro: string;
  capitulos: number[];
  versiculos: number[];
};

function uniqueSorted(values: number[]): number[] {
  return [...new Set(values)]
    .filter((value) => Number.isInteger(value) && value >= 1)
    .sort((a, b) => a - b);
}

function sameNumbers(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function buildHref(q: string, filters: Filters, includeFilters = true): string {
  const params = new URLSearchParams({ tipo: "versiculos" });
  const text = q.trim();
  if (text) params.set("q", text);
  if (includeFilters) {
    if (filters.testamento) params.set("testamento", filters.testamento);
    if (filters.libro) params.set("libro", filters.libro);
    if (filters.capitulos.length) params.set("capitulo", filters.capitulos.join(","));
    if (filters.versiculos.length) params.set("versiculo", filters.versiculos.join(","));
  }
  return `/buscar?${params.toString()}`;
}

const selectClass =
  "h-10 rounded-xl border border-line bg-surface px-2.5 text-sm outline-none focus:border-accent/50 disabled:cursor-not-allowed disabled:opacity-60";

function NumberMultiSelect({
  values,
  max,
  disabled,
  disabledLabel,
  placeholder,
  ariaLabel,
  optionLabel,
  unitPlural,
  gridClass,
  onChange,
}: {
  values: number[];
  max: number;
  disabled: boolean;
  disabledLabel: string;
  placeholder: string;
  ariaLabel: string;
  optionLabel: string;
  unitPlural: string;
  gridClass: string;
  onChange: (values: number[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<number[]>(values);
  const draftRef = useRef<number[]>(values);
  const valuesRef = useRef(values);
  const onChangeRef = useRef(onChange);
  const dragRef = useRef<{ anchor: number; current: number; target: boolean } | null>(
    null,
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [alignRight, setAlignRight] = useState(false);

  valuesRef.current = values;
  onChangeRef.current = onChange;
  const valuesKey = values.join(",");

  useEffect(() => {
    if (valuesKey === draftRef.current.join(",")) return;
    const next = uniqueSorted(valuesRef.current);
    draftRef.current = next;
    setDraft(next);
  }, [valuesKey]);

  function updateDraft(next: number[]) {
    draftRef.current = next;
    setDraft(next);
  }

  function applyRange(anchor: number, current: number, target: boolean) {
    const start = Math.min(anchor, current);
    const end = Math.max(anchor, current);
    // El 1 inicial es solo el valor por defecto: al elegir otro número se
    // reemplaza para poder seleccionar, por ejemplo, solo el capítulo 3.
    const isOnlyDefault =
      draftRef.current.length === 1 && draftRef.current[0] === 1;
    const selected = new Set(target && isOnlyDefault ? [] : draftRef.current);
    for (let number = start; number <= end; number++) {
      if (target) selected.add(number);
      else selected.delete(number);
    }
    const next = [...selected].sort((a, b) => a - b);
    updateDraft(next.length > 0 ? next : [1]);
  }

  function commitDrag() {
    if (!dragRef.current) return;
    dragRef.current = null;
    const next = draftRef.current;
    if (!sameNumbers(next, valuesRef.current)) onChangeRef.current(next);
  }

  function handleGridPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const element = document.elementFromPoint(event.clientX, event.clientY);
    const button = element?.closest<HTMLElement>("[data-number]");
    if (!button || !event.currentTarget.contains(button)) return;
    const number = Number(button.dataset.number);
    if (!Number.isInteger(number) || number < 1 || number > max) return;
    if (drag.current === number) return;
    drag.current = number;
    applyRange(drag.anchor, number, drag.target);
  }

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function handleUp() {
      commitDrag();
    }
    window.addEventListener("pointerdown", handleOutside);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointerdown", handleOutside);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
    // commitDrag solo usa refs; el listener se registra mientras el panel está abierto.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const display = disabled
    ? disabledLabel
    : draft.length === 0
      ? placeholder
      : formatNumberList(draft);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => {
          const next = !open;
          if (next && triggerRef.current) {
            const rect = triggerRef.current.getBoundingClientRect();
            const panelWidth = Math.min(240, window.innerWidth - 24);
            setAlignRight(rect.left + panelWidth > window.innerWidth - 12);
          }
          setOpen(next);
        }}
        aria-label={ariaLabel}
        aria-haspopup="true"
        aria-expanded={open}
        className={`${selectClass} flex min-w-36 max-w-56 items-center justify-between gap-2 text-left ${
          open ? "border-accent/50" : ""
        }`}
      >
        <span className={`truncate ${draft.length === 0 && !disabled ? "text-muted" : ""}`}>
          {display}
        </span>
        <ChevronDown
          className={`size-3.5 shrink-0 text-muted transition ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && !disabled && (
        <div className={`absolute z-30 mt-1 w-60 max-w-[calc(100vw-1.5rem)] rounded-xl border border-line bg-surface p-2 shadow-xl ${alignRight ? "right-0" : "left-0"}`}>
          <div className="mb-1.5 flex items-center justify-between gap-2 px-1 text-[11px] text-muted">
            <span>Arrastra para seleccionar varios</span>
            {draft.length > 0 && !(draft.length === 1 && draft[0] === 1) && (
              <button
                type="button"
                onClick={() => {
                  updateDraft([1]);
                  onChangeRef.current([1]);
                }}
                className="font-semibold text-accent hover:underline"
              >
                Volver a 1
              </button>
            )}
          </div>
          <div
            role="group"
            aria-label={`Opciones de ${unitPlural}`}
            onPointerMove={handleGridPointerMove}
            className={`grid max-h-56 touch-none gap-1 overflow-y-auto overscroll-contain p-0.5 ${gridClass}`}
          >
            {Array.from({ length: max }, (_, index) => index + 1).map((number) => {
              const selected = draft.includes(number);
              return (
                <button
                  key={number}
                  type="button"
                  data-number={number}
                  draggable={false}
                  aria-pressed={selected}
                  aria-label={`${optionLabel} ${number}`}
                  onPointerDown={(event) => {
                    if (event.pointerType === "mouse" && event.button !== 0) return;
                    event.preventDefault();
                    const target = !draftRef.current.includes(number);
                    dragRef.current = { anchor: number, current: number, target };
                    applyRange(number, number, target);
                  }}
                  onClick={(event) => {
                    // Activación con teclado (Enter/Espacio): el puntero ya se
                    // gestiona con pointerdown/pointerup para permitir arrastrar.
                    if (event.detail !== 0) return;
                    const target = !draftRef.current.includes(number);
                    applyRange(number, number, target);
                    onChangeRef.current(draftRef.current);
                  }}
                  className={`h-8 touch-none select-none rounded-lg border text-xs font-semibold transition ${
                    selected
                      ? "border-accent bg-accent text-white shadow-sm"
                      : "border-line/70 bg-bg/40 text-muted hover:border-accent/40 hover:text-fg"
                  }`}
                >
                  {number}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Filtros del texto bíblico en cascada: testamento → libro → capítulos →
 * versículos. Capítulos y versículos admiten selección múltiple (arrastrando
 * el cursor sobre los números). Los resultados se cargan automáticamente.
 */
export function BibleVerseSearchForm({
  books,
  q: initialQ = "",
  testament = "",
  bookId = "",
  chapters = [],
  verses = [],
  filtersExplicit = false,
  activeFilters,
  resetHref,
  showReset = false,
}: {
  books: SearchBibleBook[];
  q?: string;
  testament?: "" | "AT" | "NT";
  bookId?: string;
  chapters?: number[];
  verses?: number[];
  /** Si la URL trae filtros elegidos por el usuario (no solo los valores por defecto). */
  filtersExplicit?: boolean;
  activeFilters?: string[];
  resetHref?: string;
  showReset?: boolean;
}) {
  const router = useRouter();
  const [q, setQ] = useState(initialQ);
  const [filtersTouched, setFiltersTouched] = useState(filtersExplicit);
  const [filters, setFilters] = useState<Filters>(() => ({
    testamento: testament,
    libro: bookId,
    capitulos: uniqueSorted(chapters),
    versiculos: uniqueSorted(verses),
  }));

  useEffect(() => {
    setQ(initialQ);
  }, [initialQ]);

  useEffect(() => {
    setFiltersTouched(filtersExplicit);
  }, [filtersExplicit]);

  const chaptersKey = uniqueSorted(chapters).join(",");
  const versesKey = uniqueSorted(verses).join(",");

  useEffect(() => {
    const next: Filters = {
      testamento: testament,
      libro: bookId,
      capitulos: uniqueSorted(chapters),
      versiculos: uniqueSorted(verses),
    };
    setFilters((current) =>
      current.testamento === next.testamento &&
      current.libro === next.libro &&
      sameNumbers(current.capitulos, next.capitulos) &&
      sameNumbers(current.versiculos, next.versiculos)
        ? current
        : next,
    );
    // Los arrays se comparan mediante sus claves estables.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testament, bookId, chaptersKey, versesKey]);

  const visibleBooks = filters.testamento
    ? books.filter((book) => book.testament === filters.testamento)
    : books;
  const selectedBook = books.find(
    (book) =>
      book.id === filters.libro &&
      (!filters.testamento || book.testament === filters.testamento),
  );
  const chapterCount = selectedBook?.chapters.length ?? 0;
  const maxVerseCount =
    selectedBook && filters.capitulos.length > 0
      ? Math.max(
          ...filters.capitulos.map(
            (chapter) => selectedBook.chapters[chapter - 1] ?? 0,
          ),
        )
      : 0;

  function apply(next: Filters) {
    const allowedBooks = next.testamento
      ? books.filter((book) => book.testament === next.testamento)
      : books;
    // Nunca dejamos los combos vacíos: si el libro no pertenece al testamento
    // elegido se toma el primero de ese testamento (Génesis o Mateo).
    const book =
      allowedBooks.find((item) => item.id === next.libro) ?? allowedBooks[0];
    let chaptersToKeep = uniqueSorted(next.capitulos).filter(
      (chapter) => chapter <= book.chapters.length,
    );
    if (chaptersToKeep.length === 0) chaptersToKeep = [1];
    const maxVerses = Math.max(
      ...chaptersToKeep.map((chapter) => book.chapters[chapter - 1] ?? 0),
    );
    let versesToKeep = uniqueSorted(next.versiculos).filter(
      (verse) => verse <= maxVerses,
    );
    if (versesToKeep.length === 0) versesToKeep = [1];

    const normalized: Filters = {
      testamento: next.testamento,
      libro: book.id,
      capitulos: chaptersToKeep,
      versiculos: versesToKeep,
    };
    setFilters(normalized);
    setFiltersTouched(true);
    router.push(buildHref(q, normalized));
  }

  function submitText() {
    // Si el usuario aún no ha tocado los filtros, una búsqueda por texto se
    // hace en toda la Biblia aunque los combos muestren Génesis 1:1.
    router.push(buildHref(q, filters, filtersTouched));
  }

  function handleInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      submitText();
    }
  }

  const hasFilters = Boolean(
    filters.testamento ||
      filters.libro ||
      filters.capitulos.length ||
      filters.versiculos.length,
  );
  const showClear = showReset || Boolean(q) || hasFilters;

  return (
    <form
      action="/buscar"
      method="get"
      onSubmit={(event) => {
        event.preventDefault();
        submitText();
      }}
      className="card space-y-2 p-3"
    >
      <input type="hidden" name="tipo" value="versiculos" />
      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-bg/60 px-3">
          <BookOpenText className="size-4 shrink-0 text-accent" />
          <input
            type="search"
            name="q"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Referencia o frase: «Juan 3:16», «pastor», «misericordia»…"
            className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
            aria-label="Buscar en el texto bíblico"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            name="testamento"
            value={filters.testamento}
            onChange={(event) =>
              apply({
                testamento: event.target.value as Filters["testamento"],
                libro: "",
                capitulos: [1],
                versiculos: [1],
              })
            }
            className={selectClass}
            aria-label="Filtrar por testamento"
          >
            <option value="">Toda la Biblia</option>
            <option value="AT">Antiguo Testamento</option>
            <option value="NT">Nuevo Testamento</option>
          </select>
          <select
            name="libro"
            value={filters.libro}
            onChange={(event) =>
              apply({
                testamento: filters.testamento,
                libro: event.target.value,
                capitulos: [1],
                versiculos: [1],
              })
            }
            className={`${selectClass} max-w-44`}
            aria-label="Filtrar por libro"
          >
            {visibleBooks.map((book) => (
              <option key={book.id} value={book.id}>
                {book.name}
              </option>
            ))}
          </select>
          <NumberMultiSelect
            values={filters.capitulos}
            max={chapterCount}
            disabled={!selectedBook}
            disabledLabel={selectedBook ? "Elige capítulos" : "Elige un libro"}
            placeholder="Elige capítulos"
            ariaLabel="Filtrar por capítulo"
            optionLabel="Capítulo"
            unitPlural="capítulos"
            gridClass="grid-cols-6"
            onChange={(nextChapters) =>
              apply({
                ...filters,
                capitulos: nextChapters,
              })
            }
          />
          <NumberMultiSelect
            values={filters.versiculos}
            max={maxVerseCount}
            disabled={!selectedBook || filters.capitulos.length === 0}
            disabledLabel={
              !selectedBook ? "Elige un libro" : "Elige capítulos"
            }
            placeholder="Elige versículos"
            ariaLabel="Filtrar por versículo"
            optionLabel="Versículo"
            unitPlural="versículos"
            gridClass="grid-cols-6"
            onChange={(nextVerses) =>
              apply({
                ...filters,
                versiculos: nextVerses,
              })
            }
          />
          {showClear && (
            <Link
              href={resetHref ?? "/buscar?tipo=versiculos"}
              className="grid size-10 place-items-center rounded-xl border border-line text-muted transition hover:text-brick"
              aria-label="Limpiar búsqueda y filtros"
            >
              <X className="size-4" />
            </Link>
          )}
        </div>
      </div>
      {activeFilters && activeFilters.length > 0 && (
        <p className="px-1 text-[11px] text-muted">
          Filtros activos:{" "}
          <span className="font-semibold text-fg">{activeFilters.join(" · ")}</span>
          {" · "}
          <Link href={resetHref ?? "/buscar?tipo=versiculos"} className="font-semibold text-accent hover:underline">
            quitar filtros
          </Link>
        </p>
      )}
      <p className="px-1 text-[11px] text-muted">
        Elige <strong className="text-fg">testamento</strong>,{" "}
        <strong className="text-fg">libro</strong>,{" "}
        <strong className="text-fg">capítulos</strong> y{" "}
        <strong className="text-fg">versículos</strong>: los resultados se cargan
        automáticamente. En capítulos y versículos puedes arrastrar el cursor para
        seleccionar varios. También puedes escribir una palabra o referencia y pulsar Enter.
      </p>
    </form>
  );
}
