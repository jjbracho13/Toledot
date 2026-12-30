import Link from "next/link";
import {
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Search,
  SearchX,
  Users,
  X,
} from "lucide-react";
import { getBibleBooks, getRedLetterChapter } from "@/data/bible";
import type { RedLetterRange } from "@/lib/red-letter";
import {
  getPopularTags,
  listPeople,
  searchVerses,
  type VerseSearchOptions,
} from "@/lib/queries";
import { PersonCard } from "@/components/person-card";
import { SearchFilters } from "@/components/search-filters";
import {
  SearchHistory,
  SearchHistoryRecorder,
} from "@/components/search-history";
import { EmptyState, PageHeader } from "@/components/ui";
import { HeroSearch } from "@/components/hero-search";
import { HighlightedText } from "@/components/highlighted-text";
import { ShareTextButtons } from "@/components/share-text-buttons";
import { formatPassageText } from "@/lib/share-text";
import { parseBibleReference } from "@/lib/bible-reference";
import { bibleHref } from "@/lib/bible-links";

export const dynamic = "force-dynamic";
export const metadata = { title: "Buscar en la Biblia" };

const VERSE_PAGE_SIZE = 25;
const ORDER_VALUES = new Set(["", "nombre", "nacimiento", "longevidad"]);

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pick(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = pick(sp.q).trim();
  const books = getBibleBooks();
  const rawTipo = pick(sp.tipo);
  const referenceQuery = q ? parseBibleReference(q, books) : null;
  const testament = pick(sp.testamento);
  const gender = pick(sp.genero);
  const onlyAges = pick(sp.edades) === "1";
  const tag = pick(sp.tag).trim();
  const orderParam = pick(sp.orden);
  const order = ORDER_VALUES.has(orderParam) ? orderParam : "";
  const orderBy = (order === "nombre"
    ? "name"
    : order === "nacimiento"
      ? "birth"
      : order === "longevidad"
        ? "longevity"
        : undefined) as "relevance" | "name" | "birth" | "longevity" | undefined;
  const validTestament = testament === "AT" || testament === "NT" ? testament : "";
  const bookParam = pick(sp.libro).trim();
  const validBook = books.some((book) => book.id === bookParam) ? bookParam : "";
  const chapterParam = Number.parseInt(pick(sp.capitulo), 10);
  const validChapter =
    Number.isInteger(chapterParam) && chapterParam >= 1 && chapterParam <= 150
      ? chapterParam
      : undefined;
  const verseParam = Number.parseInt(pick(sp.versiculo), 10);
  const validVerse =
    Number.isInteger(verseParam) && verseParam >= 1 && verseParam <= 176
      ? verseParam
      : undefined;
  const hasVerseFilters = Boolean(validTestament || validBook || validChapter || validVerse);
  // Sin pestaña explícita: si es una referencia bíblica o hay filtros de
  // libro/capítulo/versículo se abre el texto; si es una palabra o frase se
  // buscan personajes y versículos a la vez.
  const tipo: "personajes" | "versiculos" | "todo" =
    rawTipo === "versiculos"
      ? "versiculos"
      : rawTipo === "personajes"
        ? "personajes"
        : q
          ? referenceQuery
            ? "versiculos"
            : "todo"
          : hasVerseFilters
            ? "versiculos"
            : "todo";
  const historyTipo: "personajes" | "versiculos" =
    tipo === "versiculos" ? "versiculos" : "personajes";
  let versePage = Math.max(1, Number.parseInt(pick(sp.pagina) || "1", 10) || 1);
  const verseFilters: VerseSearchOptions = {
    testament:
      tipo === "versiculos" && (validTestament === "AT" || validTestament === "NT")
        ? validTestament
        : undefined,
    bookId: tipo === "versiculos" ? validBook || undefined : undefined,
    chapter: tipo === "versiculos" ? validChapter : undefined,
    verse: tipo === "versiculos" ? validVerse : undefined,
  };

  const [results, initialVerseSearch, popularTags] = await Promise.all([
    (tipo === "personajes" || tipo === "todo") && q
      ? listPeople({
          q,
          testament: tipo === "personajes" && validTestament ? validTestament : undefined,
          gender: tipo === "personajes" ? gender || undefined : undefined,
          onlyAges: tipo === "personajes" ? onlyAges : false,
          tag: tipo === "personajes" ? tag || undefined : undefined,
          orderBy,
          limit: tipo === "todo" ? 12 : 80,
        })
      : Promise.resolve([]),
    (tipo === "versiculos" && (q || hasVerseFilters)) || (tipo === "todo" && q)
      ? searchVerses(q, {
          limit: tipo === "todo" ? 6 : VERSE_PAGE_SIZE,
          offset: tipo === "todo" ? 0 : (versePage - 1) * VERSE_PAGE_SIZE,
          ...verseFilters,
        })
      : Promise.resolve(null),
    getPopularTags(16),
  ]);

  // Si la página pedida queda fuera de rango, mostrar la última página válida.
  let verseSearch = initialVerseSearch;
  if (
    verseSearch &&
    verseSearch.total > 0 &&
    verseSearch.offset >= verseSearch.total
  ) {
    versePage = Math.max(1, Math.ceil(verseSearch.total / VERSE_PAGE_SIZE));
    verseSearch = await searchVerses(q, {
      limit: VERSE_PAGE_SIZE,
      offset: (versePage - 1) * VERSE_PAGE_SIZE,
      ...verseFilters,
    });
  }

  const verseResults = verseSearch?.results ?? [];
  const verseTotal = verseSearch?.total ?? 0;
  const verseTotalPages = Math.max(1, Math.ceil(verseTotal / VERSE_PAGE_SIZE));
  const verseHasFilters = hasVerseFilters;
  const activeBook = books.find((book) => book.id === validBook);
  const activeVerseFilters = [
    validTestament === "AT"
      ? "Antiguo Testamento"
      : validTestament === "NT"
        ? "Nuevo Testamento"
        : "",
    activeBook?.name ?? "",
    validChapter ? `capítulo ${validChapter}` : "",
    validVerse ? `versículo ${validVerse}` : "",
  ].filter(Boolean);
  const highlightQuery = verseSearch?.tokens?.length
    ? verseSearch.tokens.join(" ")
    : q;
  const bookOrderById = new Map(books.map((book) => [book.id, book.order]));
  const redLetterCache = new Map<string, Record<number, RedLetterRange[]>>();
  function redLetterFor(verse: {
    bookId: string;
    chapter: number;
    verse: number;
  }): RedLetterRange[] | undefined {
    const order = bookOrderById.get(verse.bookId);
    if (!order) return undefined;
    const key = `${order}:${verse.chapter}`;
    let ranges = redLetterCache.get(key);
    if (!ranges) {
      ranges = getRedLetterChapter(order, verse.chapter);
      redLetterCache.set(key, ranges);
    }
    return ranges[verse.verse];
  }
  const verseMatchLabel =
    verseSearch?.mode === "referencia"
      ? "Referencia reconocida"
      : verseSearch?.mode === "filtro"
        ? "Filtro por libro, capítulo y versículo"
        : verseSearch?.matchKind === "aproximada"
          ? "Coincidencias aproximadas"
          : "Búsqueda por texto en RVR1960";
  const exactPhraseHint =
    verseSearch?.mode === "texto" &&
    verseSearch.matchKind === "exacta" &&
    (verseSearch.tokens?.length ?? 0) > 1;
  const wordsFallbackHint =
    verseSearch?.mode === "texto" && verseSearch.matchKind === "palabras";
  const approximateHint =
    verseSearch?.mode === "texto" && verseSearch.matchKind === "aproximada";
  const correctedQuery = verseSearch?.correctedQuery ?? "";
  const hasCorrections = Boolean(correctedQuery);
  const bookFacets = verseSearch?.bookFacets ?? [];
  const verseFacetHref = (bookId: string) => {
    const params = new URLSearchParams({ tipo: "versiculos" });
    if (q) params.set("q", q);
    if (validTestament) params.set("testamento", validTestament);
    params.set("libro", bookId);
    if (validChapter) params.set("capitulo", String(validChapter));
    if (validVerse) params.set("versiculo", String(validVerse));
    return `/buscar?${params.toString()}`;
  };
  const bookFacetsNav =
    bookFacets.length > 1 && !validBook ? (
      <div className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
        <span className="font-semibold text-fg">Libros con coincidencias:</span>
        {bookFacets.map((facet) => (
          <Link
            key={facet.bookId}
            href={verseFacetHref(facet.bookId)}
            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2 py-0.5 transition hover:border-accent/40 hover:text-accent"
          >
            {facet.book}
            <span className="tabular-nums text-muted/70">{facet.count}</span>
          </Link>
        ))}
      </div>
    ) : null;
  const correctionAndApproxHint = (
    <>
      {hasCorrections && (
        <p className="mb-3 flex items-start gap-2 rounded-xl border border-accent/30 bg-accent-soft/30 px-3 py-2 text-xs text-muted">
          <Search className="mt-0.5 size-3.5 shrink-0 text-accent" />
          <span>
            <strong className="text-fg">Se corrigió la búsqueda:</strong> «{q}» → «
            {correctedQuery}». Se muestran las coincidencias más cercanas.
          </span>
        </p>
      )}
      {approximateHint && !hasCorrections && (
        <p className="mb-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-muted">
          <Search className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            <strong className="text-fg">Coincidencias aproximadas:</strong> no se encontró la
            frase exacta, pero se muestran versículos que contienen las palabras buscadas o
            variantes de ellas, ordenados por relevancia.
          </span>
        </p>
      )}
    </>
  );
  const verseHref = (page: number) => {
    const params = new URLSearchParams({ tipo: "versiculos" });
    if (q) params.set("q", q);
    if (validTestament) params.set("testamento", validTestament);
    if (validBook) params.set("libro", validBook);
    if (validChapter) params.set("capitulo", String(validChapter));
    if (validVerse) params.set("versiculo", String(validVerse));
    if (page > 1) params.set("pagina", String(page));
    return `/buscar?${params.toString()}`;
  };
  const verseFilterResetHref = q
    ? `/buscar?tipo=versiculos&q=${encodeURIComponent(q)}`
    : "/buscar?tipo=versiculos";
  const tabClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
      active ? "bg-accent text-white shadow-sm" : "text-muted hover:bg-surface-2 hover:text-fg"
    }`;

  return (
    <>
      <PageHeader
        eyebrow="Búsqueda y descubrimiento"
        title={
          q
            ? `Resultados para «${q}»`
            : "Busca en toda la genealogía y en el texto bíblico"
        }
        description={
          tipo === "versiculos"
            ? "Escribe una referencia como «Juan 3:16», «Apocalipsis 1:7» o «Génesis 5», o busca una palabra o frase en el texto de los 31.104 versículos. No distingue mayúsculas ni acentos."
            : tipo === "todo" && q
              ? "Resultados en personajes y en el texto bíblico. Si buscas una palabra o frase, aquí verás dónde aparece en toda la Biblia."
              : q
                ? "Resultados ordenados por relevancia. Abre cualquier ficha para ver familia, edades, linaje y citas."
                : "Escribe un personaje, una referencia como «Apocalipsis 1:7» o una palabra como «nubes» o «misericordia»."
        }
      >
        <div className="mb-4 inline-flex rounded-xl border border-line bg-surface/70 p-1">
          <Link
            href={q ? `/buscar?q=${encodeURIComponent(q)}` : "/buscar"}
            className={tabClass(tipo === "todo")}
            aria-current={tipo === "todo" ? "page" : undefined}
          >
            <Search className="size-3.5" />
            Todo
          </Link>
          <Link
            href={`/buscar?tipo=personajes${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={tabClass(tipo === "personajes")}
            aria-current={tipo === "personajes" ? "page" : undefined}
          >
            <Users className="size-3.5" />
            Personajes
          </Link>
          <Link
            href={`/buscar?tipo=versiculos${q ? `&q=${encodeURIComponent(q)}` : ""}`}
            className={tabClass(tipo === "versiculos")}
            aria-current={tipo === "versiculos" ? "page" : undefined}
          >
            <BookOpenText className="size-3.5" />
            Texto bíblico
          </Link>
        </div>

        {tipo === "versiculos" ? (
          <form action="/buscar" method="get" className="card space-y-2 p-3">
            <input type="hidden" name="tipo" value="versiculos" />
            <div className="flex flex-col gap-2 md:flex-row md:items-center">
              <div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-bg/60 px-3">
                <BookOpenText className="size-4 shrink-0 text-accent" />
                <input
                  type="search"
                  name="q"
                  defaultValue={q}
                  placeholder="Referencia o frase: «Juan 3:16», «pastor», «misericordia»…"
                  className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-muted/70"
                  aria-label="Buscar en el texto bíblico"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  name="testamento"
                  defaultValue={validTestament}
                  className="h-10 rounded-xl border border-line bg-surface px-2.5 text-sm outline-none focus:border-accent/50"
                  aria-label="Filtrar por testamento"
                >
                  <option value="">Toda la Biblia</option>
                  <option value="AT">Antiguo Testamento</option>
                  <option value="NT">Nuevo Testamento</option>
                </select>
                <select
                  name="libro"
                  defaultValue={validBook}
                  className="h-10 max-w-44 rounded-xl border border-line bg-surface px-2.5 text-sm outline-none focus:border-accent/50"
                  aria-label="Filtrar por libro"
                >
                  <option value="">Todos los libros</option>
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
                </select>
                <input
                  type="number"
                  name="capitulo"
                  inputMode="numeric"
                  min={1}
                  max={150}
                  defaultValue={validChapter ?? ""}
                  placeholder="Capítulo"
                  aria-label="Filtrar por capítulo"
                  className="h-10 w-24 rounded-xl border border-line bg-surface px-2.5 text-sm outline-none placeholder:text-muted/60 focus:border-accent/50"
                />
                <input
                  type="number"
                  name="versiculo"
                  inputMode="numeric"
                  min={1}
                  max={176}
                  defaultValue={validVerse ?? ""}
                  placeholder="Versículo"
                  aria-label="Filtrar por versículo"
                  className="h-10 w-24 rounded-xl border border-line bg-surface px-2.5 text-sm outline-none placeholder:text-muted/60 focus:border-accent/50"
                />
                <button
                  type="submit"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:brightness-110"
                >
                  <Search className="size-4" />
                  Buscar en la Biblia
                </button>
                {(q || verseHasFilters) && (
                  <a
                    href="/buscar?tipo=versiculos"
                    className="grid size-10 place-items-center rounded-xl border border-line text-muted transition hover:text-brick"
                    aria-label="Limpiar búsqueda y filtros"
                  >
                    <X className="size-4" />
                  </a>
                )}
              </div>
            </div>
            {verseHasFilters && (
              <p className="px-1 text-[11px] text-muted">
                Filtros activos:{" "}
                <span className="font-semibold text-fg">{activeVerseFilters.join(" · ")}</span>
                {" · "}
                <a href={verseFilterResetHref} className="font-semibold text-accent hover:underline">
                  quitar filtros
                </a>
              </p>
            )}
            <p className="px-1 text-[11px] text-muted">
              Acota por <strong className="text-fg">libro</strong>,{" "}
              <strong className="text-fg">capítulo</strong> y{" "}
              <strong className="text-fg">versículo</strong>, o deja los campos numéricos vacíos
              para buscar en todo el texto.
            </p>
          </form>
        ) : tipo === "todo" ? (
          <div className="max-w-2xl">
            <HeroSearch initialQuery={q} />
            {q && (
              <p className="mt-2 text-[11px] text-muted">
                Buscando a la vez en personajes y en el texto bíblico. Para filtros avanzados usa
                las pestañas <strong className="text-fg">Personajes</strong> o{" "}
                <strong className="text-fg">Texto bíblico</strong>.
              </p>
            )}
          </div>
        ) : q ? (
          <SearchFilters
            action="/buscar"
            q={q}
            testament={testament}
            gender={gender}
            onlyAges={onlyAges}
            tag={tag}
            order={order}
          />
        ) : (
          <div className="max-w-2xl">
            <HeroSearch />
          </div>
        )}

        {q && <SearchHistoryRecorder query={q} tipo={historyTipo} />}
        <SearchHistory currentTipo={historyTipo} />
      </PageHeader>

      <section className="container-page py-8">
        {tipo === "versiculos" ? (
          !q && !verseHasFilters ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="card p-6">
                <h2 className="font-display text-xl font-semibold">Buscar por referencia</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Escribe el libro, el capítulo y, si quieres, los versículos. Toledot abre el
                  texto Reina-Valera 1960 (RVR1960) y te muestra los versículos encontrados.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["Juan 3:16", "Génesis 5", "1 Samuel 17:4-7", "Mateo 1:1-17", "Salmo 23", "Isaías 53"].map(
                    (example) => (
                      <Link
                        key={example}
                        href={`/buscar?tipo=versiculos&q=${encodeURIComponent(example)}`}
                        className="chip hover:border-accent/40 hover:text-accent"
                      >
                        {example}
                      </Link>
                    ),
                  )}
                </div>
              </div>
              <div className="card p-6">
                <h2 className="font-display text-xl font-semibold">Buscar por palabra o frase</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Encuentra dónde aparece una palabra o una frase recordada en toda la Biblia,
                  sin distinguir mayúsculas ni acentos. Primero se busca la frase exacta; si no
                  existe, se muestran los versículos que contienen todas las palabras.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    "porque de tal manera",
                    "misericordia",
                    "pastor",
                    "pacto",
                    "resurrección",
                    "genealogía",
                    "sacerdote",
                  ].map(
                    (example) => (
                      <Link
                        key={example}
                        href={`/buscar?tipo=versiculos&q=${encodeURIComponent(example)}`}
                        className="chip hover:border-accent/40 hover:text-accent"
                      >
                        {example}
                      </Link>
                    ),
                  )}
                </div>
                <p className="mt-5 text-xs leading-relaxed text-muted">
                  Texto bíblico: Reina-Valera 1960 (RVR1960), © 1960 Sociedades Bíblicas en América Latina; renovado © 1988 Sociedades Bíblicas Unidas. Uso privado y personal. Las búsquedas de texto libre se muestran paginadas (25 por página);
                  escribe una sola palabra o una frase para encontrar todas sus apariciones.
                </p>
              </div>
            </div>
          ) : verseResults.length === 0 ? (
            <EmptyState
              title={
                q
                  ? verseHasFilters
                    ? `Sin versículos para «${q}» con estos filtros`
                    : `Sin versículos para «${q}»`
                  : "Sin versículos para estos filtros"
              }
              description={
                verseHasFilters
                  ? "Prueba a quitar o ampliar los filtros de testamento, libro, capítulo o versículo, o revisa la referencia y la ortografía."
                  : "Comprueba la referencia (por ejemplo, «Juan 3:16») o prueba con una palabra más corta. La búsqueda de texto libre requiere al menos 2 caracteres."
              }
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  {verseHasFilters && (
                    <Link
                      href={verseFilterResetHref}
                      className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
                    >
                      <SearchX className="size-4" />
                      Quitar filtros
                    </Link>
                  )}
                  <Link
                    href="/buscar?tipo=versiculos"
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold ${
                      verseHasFilters
                        ? "border border-line text-muted transition hover:border-accent/40 hover:text-accent"
                        : "bg-accent text-white"
                    }`}
                  >
                    <SearchX className="size-4" />
                    Nueva búsqueda bíblica
                  </Link>
                </div>
              }
            />
          ) : (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted">
                  <strong className="text-fg">{verseTotal}</strong>{" "}
                  {verseTotal === 1 ? "versículo" : "versículos"}
                  {verseSearch?.reference && verseSearch.mode !== "texto"
                    ? ` en ${verseSearch.reference}`
                    : ""}
                  {verseTotal > verseResults.length
                    ? ` · mostrando ${verseSearch?.offset != null ? verseSearch.offset + 1 : 1}–${(verseSearch?.offset ?? 0) + verseResults.length}`
                    : ""}{" "}
                  ·{" "}
                  <span className="text-xs">{verseMatchLabel}</span>
                </p>
                <span className="text-[11px] text-muted">
                  ¿Buscabas personajes con «{q}»?{" "}
                  <Link
                    href={`/buscar?q=${encodeURIComponent(q)}`}
                    className="font-semibold text-accent hover:underline"
                  >
                    Buscar en todo
                  </Link>
                </span>
              </div>
              {correctionAndApproxHint}
              {bookFacetsNav}
              {exactPhraseHint && (
                <p className="mb-3 flex items-start gap-2 rounded-xl border border-accent/30 bg-accent-soft/30 px-3 py-2 text-xs text-muted">
                  <Search className="mt-0.5 size-3.5 shrink-0 text-accent" />
                  <span>
                    <strong className="text-fg">Frase exacta:</strong> «
                    {verseSearch?.tokens?.join(" ")}» aparece tal cual en{" "}
                    {verseTotal === 1 ? "este versículo" : "estos versículos"}.
                  </span>
                </p>
              )}
              {wordsFallbackHint && (
                <p className="mb-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-muted">
                  <SearchX className="mt-0.5 size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    No se encontró la frase exacta «{q}». Se muestran los versículos que
                    contienen <strong className="text-fg">todas las palabras</strong> (
                    {verseSearch?.tokens?.join(", ")}), aunque no estén juntas ni en ese orden.
                  </span>
                </p>
              )}
              <ol className="space-y-3">
                {verseResults.map((verse) => (
                  <li
                    key={`${verse.bookId}-${verse.chapter}-${verse.verse}`}
                    className="card p-4 md:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
                        <BookOpenText className="size-3.5" />
                        {verse.book} {verse.chapter}:{verse.verse}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-line px-2 py-0.5 text-[10px] font-semibold text-muted">
                          {verse.testament === "NT" ? "Nuevo Testamento" : "Antiguo Testamento"}
                        </span>
                        <ShareTextButtons
                          text={formatPassageText({
                            bookName: verse.book,
                            chapter: verse.chapter,
                            verses: [{ verse: verse.verse, text: verse.text }],
                          })}
                          copyLabel="Copiar"
                          whatsappLabel={`Compartir ${verse.book} ${verse.chapter}:${verse.verse} por WhatsApp`}
                          compact
                          className="no-print"
                        />
                        <Link
                          href={bibleHref(
                            verse.book,
                            verse.chapter,
                            verse.verse,
                            verse.verse,
                          )}
                          prefetch={false}
                          className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[10px] font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
                        >
                          <BookOpenText className="size-3" />
                          Leer en contexto
                        </Link>
                      </div>
                    </div>
                    <p className="mt-2 font-display text-base leading-relaxed text-fg/90 md:text-lg">
                      <HighlightedText
                        text={verse.text}
                        query={verseSearch?.mode === "texto" ? highlightQuery : ""}
                        redLetter={redLetterFor(verse)}
                      />
                    </p>
                  </li>
                ))}
              </ol>
              {verseTotalPages > 1 && (
                <nav
                  className="mt-6 flex flex-wrap items-center justify-between gap-3"
                  aria-label="Paginación de versículos"
                >
                  {versePage > 1 ? (
                    <Link
                      href={verseHref(versePage - 1)}
                      rel="prev"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
                    >
                      <ChevronLeft className="size-4" />
                      Anterior
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-line/60 px-3 py-2 text-sm text-muted/50">
                      <ChevronLeft className="size-4" />
                      Anterior
                    </span>
                  )}
                  <span className="text-xs text-muted">
                    Página <strong className="text-fg">{versePage}</strong> de {verseTotalPages}
                  </span>
                  {versePage < verseTotalPages ? (
                    <Link
                      href={verseHref(versePage + 1)}
                      rel="next"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
                    >
                      Siguiente
                      <ChevronRight className="size-4" />
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-line/60 px-3 py-2 text-sm text-muted/50">
                      Siguiente
                      <ChevronRight className="size-4" />
                    </span>
                  )}
                </nav>
              )}
              {verseSearch?.mode === "referencia" && (
                <p className="mt-4 flex items-center gap-1.5 text-xs text-muted">
                  <CornerDownLeft className="size-3.5" />
                  Las referencias sin versículo muestran el capítulo completo.
                </p>
              )}
            </>
          )
        ) : !q ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="card p-6">
              <h2 className="font-display text-xl font-semibold">Sugerencias de búsqueda</h2>
              <p className="mt-2 text-sm text-muted">
                Algunos de los personajes más consultados:
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {[
                  "Matusalén",
                  "Noé",
                  "Abraham",
                  "Sara",
                  "Jacob",
                  "José",
                  "Moisés",
                  "David",
                  "Salomón",
                  "Rut",
                  "María",
                  "Jesús",
                ].map((name) => (
                  <Link
                    key={name}
                    href={`/buscar?q=${encodeURIComponent(name)}`}
                    className="chip hover:border-accent/40 hover:text-accent"
                  >
                    {name}
                  </Link>
                ))}
              </div>
              <p className="mt-5 text-xs leading-relaxed text-muted">
                Consejo: la búsqueda ignora acentos y mayúsculas. «matusalen» y
                «Matusalén» devuelven lo mismo. También tolera erratas leves.
              </p>
            </div>
            <div className="card p-6">
              <h2 className="font-display text-xl font-semibold">Explora por etiqueta y tema</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {popularTags.map((item) => (
                  <Link
                    key={item.tag}
                    href={`/buscar?tag=${encodeURIComponent(item.tag)}`}
                    className="chip capitalize hover:border-accent/40 hover:text-accent"
                  >
                    {item.tag}
                    <span className="text-[10px] font-normal text-muted">{item.count}</span>
                  </Link>
                ))}
              </div>
              <div className="mt-5 space-y-2 text-sm">
                {[
                  { label: "Personajes con edad registrada", href: "/personajes?edades=1" },
                  { label: "Mujeres de la Biblia", href: "/personajes?genero=female" },
                  { label: "Reyes de Judá e Israel", href: "/buscar?tag=rey" },
                  { label: "Profetas", href: "/buscar?tag=profeta" },
                  { label: "Apóstoles y discípulos", href: "/buscar?tag=apóstol" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between rounded-lg border border-line/70 px-3 py-2 transition hover:border-accent/40 hover:bg-accent-soft/30"
                  >
                    <span>{item.label}</span>
                    <span className="text-accent">→</span>
                  </Link>
                ))}
              </div>
              <Link
                href="/buscar?tipo=versiculos"
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
              >
                <BookOpenText className="size-3.5" />
                Buscar en el texto bíblico (referencias y palabras)
              </Link>
            </div>
          </div>
        ) : tipo === "todo" ? (
          results.length === 0 && verseResults.length === 0 ? (
            <EmptyState
              title={`Sin resultados para «${q}»`}
              description="No encontramos personajes ni versículos con ese texto. Revisa la ortografía o prueba con una palabra más corta o una referencia como «Apocalipsis 1:7»."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link
                    href={`/buscar?tipo=versiculos&q=${encodeURIComponent(q)}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
                  >
                    <BookOpenText className="size-4" />
                    Abrir búsqueda bíblica avanzada
                  </Link>
                  <Link
                    href="/personajes"
                    className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
                  >
                    <SearchX className="size-4" />
                    Ver todos los personajes
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="space-y-10">
              <section aria-labelledby="todo-personajes">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2
                      id="todo-personajes"
                      className="flex items-center gap-2 font-display text-xl font-semibold"
                    >
                      <Users className="size-4 text-accent" />
                      Personajes
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      <strong className="text-fg">{results.length}</strong>{" "}
                      {results.length === 1 ? "coincidencia" : "coincidencias"} encontradas en
                      personajes.
                    </p>
                  </div>
                  <Link
                    href={`/buscar?tipo=personajes&q=${encodeURIComponent(q)}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                  >
                    Filtros avanzados de personajes →
                  </Link>
                </div>
                {results.length === 0 ? (
                  <p className="rounded-xl border border-line/70 bg-surface/60 px-4 py-5 text-sm text-muted">
                    Ningún personaje coincide con «{q}». Prueba en la pestaña de personajes o
                    revisa las coincidencias en el texto bíblico.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {results.map((person) => (
                      <PersonCard key={person.id} person={person} />
                    ))}
                  </div>
                )}
              </section>

              <section aria-labelledby="todo-versiculos">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <h2
                      id="todo-versiculos"
                      className="flex items-center gap-2 font-display text-xl font-semibold"
                    >
                      <BookOpenText className="size-4 text-accent" />
                      Texto bíblico
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      <strong className="text-fg">{verseTotal}</strong>{" "}
                      {verseTotal === 1 ? "versículo" : "versículos"}
                      {verseSearch?.mode === "referencia" && verseSearch.reference
                        ? ` en ${verseSearch.reference}`
                        : verseSearch?.correctedQuery
                          ? ` · se corrigió a «${verseSearch.correctedQuery}»`
                          : verseSearch?.mode === "texto" && verseSearch.matchKind === "palabras"
                            ? ` con todas las palabras de «${q}» (sin frase exacta)`
                            : verseSearch?.mode === "texto" &&
                                verseSearch.matchKind === "aproximada"
                              ? ` con coincidencias aproximadas de «${q}»`
                              : " con «" + q + "»"}
                      {verseTotal > verseResults.length
                        ? ` · mostrando ${verseResults.length}`
                        : ""}
                    </p>
                  </div>
                  {verseTotal > 0 && (
                    <Link
                      href={`/buscar?tipo=versiculos&q=${encodeURIComponent(q)}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
                    >
                      Ver los {verseTotal} {verseTotal === 1 ? "versículo" : "versículos"} →
                    </Link>
                  )}
                </div>
                {verseResults.length === 0 ? (
                  <p className="rounded-xl border border-line/70 bg-surface/60 px-4 py-5 text-sm text-muted">
                    La palabra o frase «{q}» no aparece en el texto bíblico indexado. Prueba con
                    una palabra más corta o una referencia como «Apocalipsis 1:7».
                  </p>
                ) : (
                  <>
                    {correctionAndApproxHint}
                    {bookFacetsNav}
                    <ol className="space-y-3">
                    {verseResults.map((verse) => (
                      <li
                        key={`${verse.bookId}-${verse.chapter}-${verse.verse}`}
                        className="card p-4 md:p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-accent">
                            <BookOpenText className="size-3.5" />
                            {verse.book} {verse.chapter}:{verse.verse}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-line px-2 py-0.5 text-[10px] font-semibold text-muted">
                              {verse.testament === "NT" ? "Nuevo Testamento" : "Antiguo Testamento"}
                            </span>
                            <ShareTextButtons
                              text={formatPassageText({
                                bookName: verse.book,
                                chapter: verse.chapter,
                                verses: [{ verse: verse.verse, text: verse.text }],
                              })}
                              copyLabel="Copiar"
                              whatsappLabel={`Compartir ${verse.book} ${verse.chapter}:${verse.verse} por WhatsApp`}
                              compact
                              className="no-print"
                            />
                            <Link
                              href={bibleHref(
                                verse.book,
                                verse.chapter,
                                verse.verse,
                                verse.verse,
                              )}
                              prefetch={false}
                              className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[10px] font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
                            >
                              <BookOpenText className="size-3" />
                              Leer en contexto
                            </Link>
                          </div>
                        </div>
                        <p className="mt-2 font-display text-base leading-relaxed text-fg/90 md:text-lg">
                          <HighlightedText
                            text={verse.text}
                            query={verseSearch?.mode === "texto" ? highlightQuery : ""}
                            redLetter={redLetterFor(verse)}
                          />
                        </p>
                      </li>
                    ))}
                    </ol>
                  </>
                )}
              </section>
            </div>
          )
        ) : results.length === 0 ? (
          <EmptyState
            title={`Sin resultados para «${q}»`}
            description="Revisa la ortografía o prueba con un nombre más corto. También puedes buscar la palabra en el texto bíblico o explorar el directorio completo."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link
                  href={`/buscar?tipo=versiculos&q=${encodeURIComponent(q)}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
                >
                  <BookOpenText className="size-4" />
                  Buscar «{q}» en la Biblia
                </Link>
                <Link
                  href="/personajes"
                  className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
                >
                  <SearchX className="size-4" />
                  Ver todos los personajes
                </Link>
              </div>
            }
          />
        ) : (
          <>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted">
                <strong className="text-fg">{results.length}</strong>{" "}
                {results.length === 1 ? "coincidencia" : "coincidencias"} encontradas
                {tag ? ` con la etiqueta «${tag}»` : ""}.
              </p>
              <Link
                href={`/buscar?tipo=versiculos&q=${encodeURIComponent(q)}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
              >
                <BookOpenText className="size-3.5" />
                Buscar «{q}» en el texto bíblico
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((person) => (
                <PersonCard key={person.id} person={person} />
              ))}
            </div>
          </>
        )}
      </section>
    </>
  );
}
