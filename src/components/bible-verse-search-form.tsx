"use client";

import { useState, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpenText, X } from "lucide-react";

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
  capitulo: string;
  versiculo: string;
};

function buildHref(q: string, filters: Filters): string {
  const params = new URLSearchParams({ tipo: "versiculos" });
  const text = q.trim();
  if (text) params.set("q", text);
  if (filters.testamento) params.set("testamento", filters.testamento);
  if (filters.libro) params.set("libro", filters.libro);
  if (filters.capitulo) params.set("capitulo", filters.capitulo);
  if (filters.versiculo) params.set("versiculo", filters.versiculo);
  return `/buscar?${params.toString()}`;
}

/**
 * Filtros del texto bíblico con combos en cascada: testamento → libro →
 * capítulo → versículo. Al elegir cualquier opción los resultados se cargan
 * automáticamente, sin botón de búsqueda.
 */
export function BibleVerseSearchForm({
  books,
  q: initialQ = "",
  testament = "",
  bookId = "",
  chapter = "",
  verse = "",
  activeFilters,
  resetHref,
  showReset = false,
}: {
  books: SearchBibleBook[];
  q?: string;
  testament?: "" | "AT" | "NT";
  bookId?: string;
  chapter?: number | "";
  verse?: number | "";
  activeFilters?: string[];
  resetHref?: string;
  showReset?: boolean;
}) {
  const router = useRouter();
  const [q, setQ] = useState(initialQ);
  const [filters, setFilters] = useState<Filters>({
    testamento: testament,
    libro: bookId,
    capitulo: chapter ? String(chapter) : "",
    versiculo: verse ? String(verse) : "",
  });

  const visibleBooks = filters.testamento
    ? books.filter((book) => book.testament === filters.testamento)
    : books;
  const selectedBook = books.find(
    (book) =>
      book.id === filters.libro &&
      (!filters.testamento || book.testament === filters.testamento),
  );
  const chapterCount = selectedBook?.chapters.length ?? 0;
  const verseCount =
    selectedBook && filters.capitulo
      ? (selectedBook.chapters[Number(filters.capitulo) - 1] ?? 0)
      : 0;

  function apply(next: Filters) {
    // Si el testamento cambia y el libro ya no pertenece a él, se limpia la cascada.
    const allowedBooks = next.testamento
      ? books.filter((book) => book.testament === next.testamento)
      : books;
    const bookStillValid =
      !next.libro || allowedBooks.some((book) => book.id === next.libro);
    let normalized = next;
    if (!bookStillValid) {
      normalized = { ...next, libro: "", capitulo: "", versiculo: "" };
    } else if (next.libro && next.capitulo) {
      const book = allowedBooks.find((item) => item.id === next.libro);
      const chapterNumber = Number(next.capitulo);
      const maxVerses = book?.chapters[chapterNumber - 1] ?? 0;
      if (!book || chapterNumber < 1 || chapterNumber > book.chapters.length) {
        normalized = { ...next, capitulo: "", versiculo: "" };
      } else if (next.versiculo && Number(next.versiculo) > maxVerses) {
        normalized = { ...next, versiculo: "" };
      }
    } else if (!next.libro) {
      normalized = { ...next, capitulo: "", versiculo: "" };
    } else if (!next.capitulo) {
      normalized = { ...next, versiculo: "" };
    }
    setFilters(normalized);
    router.push(buildHref(q, normalized));
  }

  function submitText() {
    router.push(buildHref(q, filters));
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      submitText();
    }
  }

  const selectClass =
    "h-10 rounded-xl border border-line bg-surface px-2.5 text-sm outline-none focus:border-accent/50 disabled:cursor-not-allowed disabled:opacity-60";
  const hasFilters = Boolean(
    filters.testamento || filters.libro || filters.capitulo || filters.versiculo,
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
                libro: filters.libro,
                capitulo: filters.capitulo,
                versiculo: filters.versiculo,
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
                capitulo: "",
                versiculo: "",
              })
            }
            className={`${selectClass} max-w-44`}
            aria-label="Filtrar por libro"
          >
            <option value="">Todos los libros</option>
            {filters.testamento ? (
              <optgroup
                label={
                  filters.testamento === "AT" ? "Antiguo Testamento" : "Nuevo Testamento"
                }
              >
                {visibleBooks.map((book) => (
                  <option key={book.id} value={book.id}>
                    {book.name}
                  </option>
                ))}
              </optgroup>
            ) : (
              <>
                <optgroup label="Antiguo Testamento">
                  {books
                    .filter((book) => book.testament === "AT")
                    .map((book) => (
                      <option key={book.id} value={book.id}>
                        {book.name}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Nuevo Testamento">
                  {books
                    .filter((book) => book.testament === "NT")
                    .map((book) => (
                      <option key={book.id} value={book.id}>
                        {book.name}
                      </option>
                    ))}
                </optgroup>
              </>
            )}
          </select>
          <select
            name="capitulo"
            value={filters.capitulo}
            disabled={!selectedBook}
            onChange={(event) =>
              apply({
                ...filters,
                capitulo: event.target.value,
                versiculo: "",
              })
            }
            className={selectClass}
            aria-label="Filtrar por capítulo"
          >
            <option value="">
              {selectedBook ? "Todos los capítulos" : "Elige un libro"}
            </option>
            {selectedBook &&
              Array.from({ length: chapterCount }, (_, index) => index + 1).map((number) => (
                <option key={number} value={String(number)}>
                  {number}
                </option>
              ))}
          </select>
          <select
            name="versiculo"
            value={filters.versiculo}
            disabled={!selectedBook || !filters.capitulo}
            onChange={(event) =>
              apply({
                ...filters,
                versiculo: event.target.value,
              })
            }
            className={selectClass}
            aria-label="Filtrar por versículo"
          >
            <option value="">
              {!selectedBook
                ? "Elige un libro"
                : !filters.capitulo
                  ? "Elige un capítulo"
                  : "Todos los versículos"}
            </option>
            {selectedBook &&
              filters.capitulo &&
              Array.from({ length: verseCount }, (_, index) => index + 1).map((number) => (
                <option key={number} value={String(number)}>
                  {number}
                </option>
              ))}
          </select>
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
        <strong className="text-fg">capítulo</strong> y{" "}
        <strong className="text-fg">versículo</strong>: los resultados se cargan
        automáticamente. También puedes escribir una palabra o referencia y pulsar Enter.
      </p>
    </form>
  );
}
