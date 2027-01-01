"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpenText, CornerDownLeft, Loader2, Search, UserRound, X } from "lucide-react";
import type { QuickBibleBook } from "@/components/bible-quick-combo";

type PersonHit = { id: string; name: string; title: string | null };
type VerseHit = { book: string; chapter: number; verse: number; text: string };

const EMPTY_RESULTS = { people: [] as PersonHit[], verses: [] as VerseHit[] };

/**
 * Buscador avanzado del lector: envía a /buscar y, mientras se escribe,
 * muestra personas y versículos encontrados en tiempo real.
 */
export function BibleReaderSearch({ books }: { books: QuickBibleBook[] }) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(EMPTY_RESULTS);
  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) {
      setResults(EMPTY_RESULTS);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("búsqueda fallida");
        const data = (await response.json()) as {
          results?: Array<{ id: string; name: string; title: string | null }>;
          verses?: VerseHit[];
        };
        if (controller.signal.aborted) return;
        setResults({
          people: (data.results ?? []).slice(0, 4),
          verses: (data.verses ?? []).slice(0, 5),
        });
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        setResults(EMPTY_RESULTS);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!term) return;
    setOpen(false);
    router.push(`/buscar?q=${encodeURIComponent(term)}`);
  }

  const slugByName = new Map(books.map((item) => [item.name, item.slug]));
  const hasResults = results.people.length > 0 || results.verses.length > 0;
  const showPanel = open && term.length >= 2;

  return (
    <div ref={rootRef} className="relative mb-2">
      <form
        action="/buscar"
        method="get"
        role="search"
        onSubmit={submit}
        className="flex items-center gap-1.5 rounded-xl border border-line bg-surface/90 p-1 shadow-sm transition focus-within:border-accent/60"
      >
        <Search className="ml-1.5 size-4 shrink-0 text-accent" aria-hidden />
        <input
          type="search"
          name="q"
          value={query}
          onChange={(event) => {
            const next = event.target.value;
            setQuery(next);
            setOpen(next.trim().length >= 2);
          }}
          onFocus={() => {
            if (term.length >= 2) setOpen(true);
          }}
          placeholder="Busca un personaje, una referencia o una palabra…"
          aria-label="Buscar en la Biblia"
          autoComplete="off"
          enterKeyHint="search"
          className="h-9 min-w-0 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted/70"
        />
        {loading && (
          <Loader2 className="size-3.5 shrink-0 animate-spin text-muted" aria-hidden />
        )}
        {query.length > 0 && (
          <button
            type="button"
            aria-label="Limpiar búsqueda"
            onClick={() => {
              setQuery("");
              setOpen(false);
            }}
            className="grid size-7 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg"
          >
            <X className="size-3.5" />
          </button>
        )}
        <button
          type="submit"
          aria-label="Buscar"
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-accent px-2.5 text-xs font-semibold text-white transition hover:brightness-110 sm:px-3"
        >
          <span className="hidden sm:inline">Buscar</span>
          <CornerDownLeft className="size-3.5 sm:hidden" />
        </button>
      </form>

      {showPanel && (
        <div
          role="region"
          aria-label="Sugerencias de búsqueda"
          className="absolute inset-x-0 top-full z-50 mt-1 overflow-hidden rounded-xl border border-line bg-surface shadow-xl"
        >
          <div className="max-h-[min(60vh,22rem)] overflow-y-auto overscroll-contain p-1.5">
            {results.people.length > 0 && (
              <div>
                <p className="px-2 pb-1 pt-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-accent">
                  Personajes
                </p>
                {results.people.map((person) => (
                  <Link
                    key={person.id}
                    href={`/persona/${encodeURIComponent(person.id)}`}
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-xs transition hover:bg-surface-2"
                  >
                    <UserRound className="mt-0.5 size-3.5 shrink-0 text-muted" aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-fg">{person.name}</span>
                      {person.title && (
                        <span className="block truncate text-[11px] text-muted">
                          {person.title}
                        </span>
                      )}
                    </span>
                  </Link>
                ))}
              </div>
            )}

            {results.verses.length > 0 && (
              <div>
                <p className="px-2 pb-1 pt-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-accent">
                  Versículos
                </p>
                {results.verses.map((verse) => {
                  const slug = slugByName.get(verse.book);
                  const href = slug
                    ? `/biblia/${slug}/${verse.chapter}?v=${verse.verse}#v${verse.verse}`
                    : `/buscar?tipo=versiculos&q=${encodeURIComponent(
                        `${verse.book} ${verse.chapter}:${verse.verse}`,
                      )}`;
                  return (
                    <Link
                      key={`${verse.book}-${verse.chapter}-${verse.verse}`}
                      href={href}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-xs transition hover:bg-surface-2"
                    >
                      <BookOpenText className="mt-0.5 size-3.5 shrink-0 text-muted" aria-hidden />
                      <span className="min-w-0">
                        <span className="block font-semibold text-accent">
                          {verse.book} {verse.chapter}:{verse.verse}
                        </span>
                        <span className="line-clamp-2 block text-[11px] leading-snug text-muted">
                          {verse.text}
                        </span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}

            {!loading && !hasResults && (
              <p className="px-2 py-3 text-xs text-muted">
                Sin coincidencias para «{term}». Prueba con otra palabra o una referencia.
              </p>
            )}
            {loading && !hasResults && (
              <p className="px-2 py-3 text-xs text-muted">Buscando…</p>
            )}
          </div>
          <Link
            href={`/buscar?q=${encodeURIComponent(term)}`}
            onClick={() => setOpen(false)}
            className="flex items-center justify-between gap-2 border-t border-line/70 px-3 py-2 text-[11px] font-semibold text-accent transition hover:bg-accent-soft/40"
          >
            Ver todos los resultados de «{term}»
            <CornerDownLeft className="size-3.5 shrink-0" aria-hidden />
          </Link>
        </div>
      )}
    </div>
  );
}
