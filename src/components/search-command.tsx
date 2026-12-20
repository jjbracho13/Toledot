"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Loader2, Search, UserRound, X } from "lucide-react";
import { formatYear, lifespanLabel, normalizeText } from "@/lib/utils";
import { useFocusTrap } from "./use-focus-trap";

type Suggestion = {
  id: string;
  name: string;
  title: string | null;
  birthYear: number | null;
  deathYear: number | null;
  ageAtDeath: number | null;
  ageEstimated: boolean;
};

type OfflinePerson = Suggestion & { searchText: string };

let offlineIndexPromise: Promise<OfflinePerson[]> | null = null;

/** Índice local para que la búsqueda rápida siga funcionando sin conexión. */
async function loadOfflineIndex(): Promise<OfflinePerson[]> {
  if (!offlineIndexPromise) {
    offlineIndexPromise = (async () => {
      try {
        if ("caches" in window) {
          const cached = await caches.match("/offline-people.json");
          if (cached) return (await cached.json()) as OfflinePerson[];
        }
      } catch {
        /* continuar con la red */
      }
      const response = await fetch("/offline-people.json");
      if (!response.ok) throw new Error("índice offline no disponible");
      return (await response.json()) as OfflinePerson[];
    })().catch((error) => {
      offlineIndexPromise = null;
      throw error;
    });
  }
  return offlineIndexPromise;
}

function searchOffline(index: OfflinePerson[], query: string): Suggestion[] {
  const needle = normalizeText(query);
  const tokens = needle.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  return index
    .filter((person) => tokens.every((token) => person.searchText.includes(token)))
    .sort((a, b) => {
      const aName = normalizeText(a.name).startsWith(needle) ? 0 : 1;
      const bName = normalizeText(b.name).startsWith(needle) ? 0 : 1;
      return aName - bName || a.name.localeCompare(b.name, "es");
    })
    .slice(0, 10)
    .map(({ searchText: _searchText, ...person }) => person);
}

export function SearchCommand() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const [offlineMode, setOfflineMode] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(open, dialogRef, () => setOpen(false));

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const typing =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      } else if (event.key === "/" && !typing) {
        event.preventDefault();
        setOpen(true);
      } else if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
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
        const data = (await response.json()) as { results: Suggestion[] };
        setResults(data.results ?? []);
        setOfflineMode(false);
        setActive(0);
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        // Sin red o API caída: búsqueda local con el índice de la PWA.
        try {
          const index = await loadOfflineIndex();
          if (controller.signal.aborted) return;
          setResults(searchOffline(index, term));
          setOfflineMode(true);
          setActive(0);
        } catch {
          setResults([]);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 180);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open]);

  function go(id: string) {
    setOpen(false);
    setQuery("");
    router.push(`/persona/${id}`);
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((index) => Math.min(index + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (results[active]) go(results[active].id);
      else if (query.trim()) {
        setOpen(false);
        router.push(`/buscar?q=${encodeURIComponent(query.trim())}`);
      }
    }
  }

  useEffect(() => {
    const element = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    element?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buscar personaje bíblico"
        aria-haspopup="dialog"
        className="hidden h-9 items-center gap-2 rounded-lg border border-line bg-surface/70 px-3 text-sm text-muted shadow-sm transition hover:border-accent/40 hover:text-fg sm:flex"
      >
        <Search className="size-4" />
        <span className="hidden md:inline">Buscar personaje…</span>
        <span className="kbd ml-2 hidden md:inline-flex">⌘K</span>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buscar personaje bíblico"
        aria-haspopup="dialog"
        className="grid size-9 place-items-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-fg sm:hidden"
      >
        <Search className="size-4.5" />
      </button>

      {open &&
        createPortal(
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh]">
          <button
            type="button"
            aria-label="Cerrar búsqueda"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-black/45 backdrop-blur-sm"
          />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Buscar en la Biblia"
            className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Search className="size-4 shrink-0 text-accent" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="Matusalén, Noé, David, Rut…"
                className="h-14 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-muted/70"
                aria-label="Buscar personaje bíblico"
                aria-controls="search-command-results"
                aria-activedescendant={results[active] ? `search-result-${results[active].id}` : undefined}
                autoComplete="off"
                spellCheck={false}
              />
              {loading ? (
                <Loader2 className="size-4 animate-spin text-muted" />
              ) : (
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Cerrar"
                  className="grid size-7 place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-fg"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            <div
              ref={listRef}
              id="search-command-results"
              className="max-h-[52vh] overflow-y-auto p-2"
              role="listbox"
              aria-label="Resultados de búsqueda"
            >
              <span className="sr-only" role="status" aria-live="polite">
                {loading
                  ? "Buscando…"
                  : offlineMode
                    ? `${results.length} resultados encontrados sin conexión`
                    : `${results.length} resultados`}
              </span>
              {query.trim().length < 2 ? (
                <div className="px-3 py-8 text-center text-sm text-muted">
                  Escribe al menos dos letras para buscar entre todos los personajes.
                  <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                    {["Matusalén", "Noé", "Abraham", "David", "Jesús"].map((name) => (
                      <button
                        key={name}
                        type="button"
                        onClick={() => setQuery(name)}
                        className="chip hover:border-accent/40 hover:text-accent"
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : results.length === 0 && !loading ? (
                <div className="px-3 py-8 text-center text-sm text-muted">
                  No se encontraron personajes para «{query}».
                  {offlineMode && (
                    <span className="mt-1 block text-[11px]">
                      Búsqueda sin conexión con el índice local.
                    </span>
                  )}
                </div>
              ) : (
                results.map((result, index) => (
                  <button
                    key={result.id}
                    id={`search-result-${result.id}`}
                    type="button"
                    role="option"
                    aria-selected={active === index}
                    data-index={index}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(result.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      active === index ? "bg-accent-soft/80" : "hover:bg-surface-2"
                    }`}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-accent">
                      <UserRound className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-fg">{result.name}</span>
                      <span className="block truncate text-xs text-muted">
                        {result.title ?? "Personaje bíblico"}
                        {" · "}
                        {result.ageAtDeath != null
                          ? `${lifespanLabel(result.ageAtDeath, result.ageEstimated)}`
                          : result.birthYear != null
                            ? formatYear(result.birthYear)
                            : "Fechas no reveladas"}
                      </span>
                    </span>
                    <CornerDownLeft
                      className={`size-3.5 shrink-0 ${
                        active === index ? "text-accent" : "text-transparent"
                      }`}
                    />
                  </button>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[11px] text-muted">
              <span>
                <span className="kbd">↑</span> <span className="kbd">↓</span> navegar ·{" "}
                <span className="kbd">↵</span> abrir
              </span>
              <span>{offlineMode ? "Modo sin conexión · " : ""}Esc para cerrar</span>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
