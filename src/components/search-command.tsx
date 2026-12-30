"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { BookOpenText, CornerDownLeft, Loader2, Search, UserRound, X } from "lucide-react";
import { formatYear, lifespanLabel, normalizeText } from "@/lib/utils";
import { HighlightedText } from "./highlighted-text";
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

type VerseSuggestion = {
  book: string;
  bookId: string;
  testament: string;
  chapter: number;
  verse: number;
  text: string;
  redLetter?: [number, number][];
};

type OfflinePerson = Suggestion & { searchText: string };

type FlatItem =
  | { key: string; kind: "person"; person: Suggestion }
  | { key: string; kind: "verse"; verse: VerseSuggestion };

let offlineIndexPromise: Promise<OfflinePerson[]> | null = null;

/** Índice local para que la búsqueda rápida de personajes siga funcionando sin conexión. */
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
  const [people, setPeople] = useState<Suggestion[]>([]);
  const [verses, setVerses] = useState<VerseSuggestion[]>([]);
  const [verseTotal, setVerseTotal] = useState(0);
  const [verseMode, setVerseMode] = useState<"referencia" | "texto">("texto");
  const [verseMatchKind, setVerseMatchKind] = useState<
    "referencia" | "exacta" | "palabras" | "aproximada"
  >("exacta");
  const [verseTokens, setVerseTokens] = useState<string[]>([]);
  const [verseCorrectedQuery, setVerseCorrectedQuery] = useState<string | null>(null);
  const [verseReference, setVerseReference] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const [offlineMode, setOfflineMode] = useState(false);
  const [errorText, setErrorText] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(open, dialogRef, () => setOpen(false));

  const flat: FlatItem[] = [
    ...people.map((person) => ({
      key: `search-result-person-${person.id}`,
      kind: "person" as const,
      person,
    })),
    ...verses.map((verse) => ({
      key: `search-result-verse-${verse.bookId}-${verse.chapter}-${verse.verse}`,
      kind: "verse" as const,
      verse,
    })),
  ];
  const indexByKey = new Map(flat.map((item, index) => [item.key, index]));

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
      setPeople([]);
      setVerses([]);
      setVerseTotal(0);
      setVerseReference(null);
      setVerseTokens([]);
      setVerseCorrectedQuery(null);
      setVerseMatchKind("exacta");
      setLoading(false);
      setActive(0);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setOfflineMode(false);
    setErrorText("");
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(term)}`, {
          signal: controller.signal,
        });
        if (response.status === 429) {
          setPeople([]);
          setVerses([]);
          setVerseTotal(0);
          setVerseReference(null);
          setVerseTokens([]);
          setVerseCorrectedQuery(null);
          setErrorText(
            "Demasiadas búsquedas seguidas. Espera unos segundos e inténtalo de nuevo.",
          );
          return;
        }
        if (!response.ok) throw new Error("búsqueda fallida");
        const data = (await response.json()) as {
          results?: Suggestion[];
          verses?: VerseSuggestion[];
          verseTotal?: number;
          verseMode?: "referencia" | "texto";
          verseMatchKind?: "referencia" | "exacta" | "palabras" | "aproximada";
          verseTokens?: string[];
          verseCorrectedQuery?: string | null;
          verseReference?: string | null;
        };
        if (controller.signal.aborted) return;
        setPeople(data.results ?? []);
        setVerses(data.verses ?? []);
        setVerseTotal(data.verseTotal ?? data.verses?.length ?? 0);
        setVerseMode(data.verseMode ?? "texto");
        setVerseMatchKind(data.verseMatchKind ?? "exacta");
        setVerseTokens(data.verseTokens ?? []);
        setVerseCorrectedQuery(data.verseCorrectedQuery ?? null);
        setVerseReference(data.verseReference ?? null);
        setOfflineMode(false);
        setErrorText("");
        setActive(0);
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        // Sin red o API caída: búsqueda local con el índice de la PWA.
        try {
          const index = await loadOfflineIndex();
          if (controller.signal.aborted) return;
          setPeople(searchOffline(index, term));
          setVerses([]);
          setVerseTotal(0);
          setVerseReference(null);
          setVerseTokens([]);
          setVerseCorrectedQuery(null);
          setVerseMatchKind("exacta");
          setOfflineMode(true);
          setActive(0);
        } catch {
          setPeople([]);
          setVerses([]);
          setVerseTotal(0);
          setVerseTokens([]);
          setVerseCorrectedQuery(null);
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

  useEffect(() => {
    if (active >= flat.length) setActive(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flat.length]);

  function close() {
    setOpen(false);
    setQuery("");
    setPeople([]);
    setVerses([]);
    setVerseTotal(0);
    setVerseReference(null);
    setVerseTokens([]);
    setVerseCorrectedQuery(null);
    setVerseMatchKind("exacta");
    setActive(0);
  }

  function goPerson(id: string) {
    close();
    router.push(`/persona/${id}`);
  }

  function goVerse(verse: VerseSuggestion) {
    close();
    router.push(
      `/buscar?tipo=versiculos&q=${encodeURIComponent(
        `${verse.book} ${verse.chapter}:${verse.verse}`,
      )}`,
    );
  }

  function goAll() {
    const term = query.trim();
    if (!term) return;
    close();
    if (verseMode === "referencia" && verseReference) {
      router.push(`/buscar?tipo=versiculos&q=${encodeURIComponent(verseReference)}`);
    } else {
      router.push(`/buscar?q=${encodeURIComponent(term)}`);
    }
  }

  function activateItem(item: FlatItem | undefined) {
    if (!item) return;
    if (item.kind === "person") goPerson(item.person.id);
    else goVerse(item.verse);
  }

  function onInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (flat.length > 0) setActive((index) => Math.min(index + 1, flat.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (flat.length > 0) setActive((index) => Math.max(index - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (flat[active]) activateItem(flat[active]);
      else if (query.trim()) goAll();
    }
  }

  useEffect(() => {
    const element = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    element?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const term = query.trim();
  const hasResults = flat.length > 0;
  const activeItem = flat[active];
  const verseHighlightQuery = verseTokens.length > 0 ? verseTokens.join(" ") : term;
  const verseMatchHint =
    verses.length === 0
      ? ""
      : verseMode === "referencia" && verseReference
        ? ` · ${verseReference}`
        : verseCorrectedQuery
          ? ` · se corrigió a «${verseCorrectedQuery}»`
          : verseMatchKind === "aproximada"
            ? " · coincidencias aproximadas"
            : verseMatchKind === "palabras"
              ? " · todas las palabras"
              : verseTokens.length > 1
                ? " · frase exacta"
                : "";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir buscador"
        aria-haspopup="dialog"
        className="hidden h-9 items-center gap-2 rounded-lg border border-line bg-surface/70 px-3 text-sm text-muted shadow-sm transition hover:border-accent/40 hover:text-fg sm:flex"
      >
        <Search className="size-4" />
        <span className="hidden md:inline">Buscar en la Biblia…</span>
        <span className="kbd ml-2 hidden md:inline-flex">⌘K</span>
      </button>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir buscador"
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
              className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
            >
              <div className="flex items-center gap-3 border-b border-line px-4">
                <Search className="size-4 shrink-0 text-accent" />
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={onInputKeyDown}
                  placeholder="Personaje, referencia o palabra: «Rut», «Apocalipsis 1:7», «nubes»…"
                  className="h-14 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-muted/70"
                  aria-label="Buscar en la Biblia"
                  aria-controls="search-command-results"
                  aria-activedescendant={activeItem ? activeItem.key : undefined}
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
                className="max-h-[58vh] overflow-y-auto p-2"
                role="listbox"
                aria-label="Resultados de búsqueda"
              >
                <span className="sr-only" role="status" aria-live="polite">
                  {loading
                    ? "Buscando…"
                    : offlineMode
                      ? `${people.length} personajes encontrados sin conexión`
                      : `${people.length} personajes y ${verseTotal} versículos`}
                </span>
                {term.length < 2 ? (
                  <div className="px-3 py-8 text-center text-sm text-muted">
                    Escribe al menos dos letras para buscar personajes, referencias o palabras en
                    el texto bíblico.
                    <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                      {[
                        "Matusalén",
                        "Rut",
                        "David",
                        "Apocalipsis 1:7",
                        "porque de tal manera",
                        "nubes",
                        "misericordia",
                      ].map(
                        (example) => (
                          <button
                            key={example}
                            type="button"
                            onClick={() => setQuery(example)}
                            className="chip hover:border-accent/40 hover:text-accent"
                          >
                            {example}
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                ) : !hasResults && !loading ? (
                  <div className="px-3 py-8 text-center text-sm text-muted">
                    {errorText ? (
                      <span className="text-brick">{errorText}</span>
                    ) : (
                      <>No se encontraron personajes ni versículos para «{term}».</>
                    )}
                    {offlineMode && (
                      <span className="mt-1 block text-[11px]">
                        Sin conexión: solo se buscó en el índice local de personajes.
                      </span>
                    )}
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={goAll}
                        className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold text-accent transition hover:border-accent/50"
                      >
                        Abrir búsqueda avanzada
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {people.length > 0 && (
                      <div role="presentation" className="mb-1">
                        <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                          Personajes
                        </p>
                        {people.map((result) => {
                          const key = `search-result-person-${result.id}`;
                          const index = indexByKey.get(key) ?? 0;
                          return (
                            <button
                              key={key}
                              id={key}
                              type="button"
                              role="option"
                              aria-selected={active === index}
                              data-index={index}
                              onMouseEnter={() => setActive(index)}
                              onClick={() => goPerson(result.id)}
                              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                                active === index ? "bg-accent-soft/80" : "hover:bg-surface-2"
                              }`}
                            >
                              <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-accent">
                                <UserRound className="size-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium text-fg">
                                  {result.name}
                                </span>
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
                          );
                        })}
                      </div>
                    )}

                    {verses.length > 0 && (
                      <div role="presentation" className="mt-1">
                        <p className="flex items-center justify-between gap-2 px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                          <span>
                            Texto bíblico
                            {verseMatchHint}
                          </span>
                          <span className="normal-case tracking-normal">
                            {verseTotal} {verseTotal === 1 ? "versículo" : "versículos"}
                          </span>
                        </p>
                        {verses.map((verse) => {
                          const key = `search-result-verse-${verse.bookId}-${verse.chapter}-${verse.verse}`;
                          const index = indexByKey.get(key) ?? 0;
                          return (
                            <button
                              key={key}
                              id={key}
                              type="button"
                              role="option"
                              aria-selected={active === index}
                              data-index={index}
                              onMouseEnter={() => setActive(index)}
                              onClick={() => goVerse(verse)}
                              className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                                active === index ? "bg-accent-soft/80" : "hover:bg-surface-2"
                              }`}
                            >
                              <span className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-accent">
                                <BookOpenText className="size-4" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-accent">
                                  {verse.book} {verse.chapter}:{verse.verse}
                                </span>
                                <span className="mt-0.5 line-clamp-2 block font-display text-sm leading-snug text-fg/90">
                                  <HighlightedText
                                    text={verse.text}
                                    query={verseMode === "texto" ? verseHighlightQuery : ""}
                                    redLetter={verse.redLetter}
                                  />
                                </span>
                              </span>
                              <CornerDownLeft
                                className={`mt-1 size-3.5 shrink-0 ${
                                  active === index ? "text-accent" : "text-transparent"
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-[11px] text-muted">
                <span>
                  <span className="kbd">↑</span> <span className="kbd">↓</span> navegar ·{" "}
                  <span className="kbd">↵</span> abrir
                </span>
                <span className="flex items-center gap-3">
                  {term.length >= 2 && (
                    <button
                      type="button"
                      onClick={goAll}
                      className="font-semibold text-accent hover:underline"
                    >
                      Ver todos los resultados
                    </button>
                  )}
                  <span>{offlineMode ? "Modo sin conexión · " : ""}Esc para cerrar</span>
                </span>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
