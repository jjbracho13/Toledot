import Link from "next/link";
import {
  BookOpenText,
  CornerDownLeft,
  ExternalLink,
  Search,
  SearchX,
  Users,
} from "lucide-react";
import { getPopularTags, listPeople, searchVerses } from "@/lib/queries";
import { PersonCard } from "@/components/person-card";
import { SearchFilters } from "@/components/search-filters";
import {
  SearchHistory,
  SearchHistoryRecorder,
} from "@/components/search-history";
import { EmptyState, PageHeader } from "@/components/ui";
import { HeroSearch } from "@/components/hero-search";

export const dynamic = "force-dynamic";
export const metadata = { title: "Buscar en la Biblia" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function pick(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

function bibleGatewayUrl(book: string, chapter: number, verseStart?: number, verseEnd?: number) {
  const reference = `${book} ${chapter}${
    verseStart ? `:${verseStart}${verseEnd ? `-${verseEnd}` : ""}` : ""
  }`;
  return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(
    reference,
  )}&version=RVR1960`;
}

export default async function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = pick(sp.q).trim();
  const tipo = pick(sp.tipo) === "versiculos" ? "versiculos" : "personajes";
  const testament = pick(sp.testamento);
  const gender = pick(sp.genero);
  const onlyAges = pick(sp.edades) === "1";
  const tag = pick(sp.tag).trim();

  const [results, verseSearch, popularTags] = await Promise.all([
    tipo === "personajes" && q
      ? listPeople({
          q,
          testament: testament === "AT" || testament === "NT" ? testament : undefined,
          gender: gender || undefined,
          onlyAges,
          tag: tag || undefined,
          limit: 80,
        })
      : Promise.resolve([]),
    tipo === "versiculos" && q ? searchVerses(q, 50) : Promise.resolve(null),
    getPopularTags(16),
  ]);

  const verseResults = verseSearch?.results ?? [];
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
            ? "Escribe una referencia como «Juan 3:16», «Génesis 5» o «1 Samuel 17:4-7», o busca una palabra o frase en el texto de los 31.092 versículos."
            : q
              ? "Resultados ordenados por relevancia. Abre cualquier ficha para ver familia, edades, linaje y citas."
              : "Escribe un nombre, un título o una tribu. También puedes buscar «rey», «levita», «madianita» o «hijo de Abraham»."
        }
      >
        <div className="mb-4 inline-flex rounded-xl border border-line bg-surface/70 p-1">
          <Link
            href={q ? `/buscar?q=${encodeURIComponent(q)}` : "/buscar"}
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
          <form action="/buscar" method="get" className="card flex flex-col gap-3 p-3 md:flex-row md:items-center">
            <input type="hidden" name="tipo" value="versiculos" />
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
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:brightness-110"
            >
              <Search className="size-4" />
              Buscar en la Biblia
            </button>
          </form>
        ) : q ? (
          <SearchFilters
            action="/buscar"
            q={q}
            testament={testament}
            gender={gender}
            onlyAges={onlyAges}
            tag={tag}
          />
        ) : (
          <div className="max-w-2xl">
            <HeroSearch />
          </div>
        )}

        {q && <SearchHistoryRecorder query={q} tipo={tipo} />}
        <SearchHistory currentTipo={tipo} />
      </PageHeader>

      <section className="container-page py-8">
        {tipo === "versiculos" ? (
          !q ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="card p-6">
                <h2 className="font-display text-xl font-semibold">Buscar por referencia</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Escribe el libro, el capítulo y, si quieres, los versículos. Toledot abre el
                  texto Reina-Valera (RV-SDV) y te muestra los versículos encontrados.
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
                  Encuentra dónde aparece un término en toda la Biblia, sin distinguir mayúsculas
                  ni acentos. Ideal para estudiar temas, nombres o expresiones.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["misericordia", "pastor", "pacto", "resurrección", "genealogía", "sacerdote"].map(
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
                  Texto bíblico: Reina-Valera 1909, edición Sonido de Vida (RV-SDV), licencia
                  CC BY 4.0. Las búsquedas de texto libre muestran hasta 50 versículos; afina la
                  frase para acotar.
                </p>
              </div>
            </div>
          ) : verseResults.length === 0 ? (
            <EmptyState
              title={`Sin versículos para «${q}»`}
              description="Comprueba la referencia (por ejemplo, «Juan 3:16») o prueba con una palabra más corta. La búsqueda de texto libre requiere al menos 2 caracteres."
              action={
                <Link
                  href="/buscar?tipo=versiculos"
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
                >
                  <SearchX className="size-4" />
                  Nueva búsqueda bíblica
                </Link>
              }
            />
          ) : (
            <>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted">
                  <strong className="text-fg">{verseResults.length}</strong>{" "}
                  {verseResults.length === 1 ? "versículo" : "versículos"}
                  {verseSearch?.mode === "referencia" && verseSearch.reference
                    ? ` en ${verseSearch.reference}`
                    : ""}{" "}
                  ·{" "}
                  <span className="text-xs">
                    {verseSearch?.mode === "referencia"
                      ? "Referencia reconocida"
                      : "Búsqueda por texto en RV-SDV"}
                  </span>
                </p>
                <span className="text-[11px] text-muted">
                  ¿Buscabas personajes con «{q}»?{" "}
                  <Link
                    href={`/buscar?q=${encodeURIComponent(q)}`}
                    className="font-semibold text-accent hover:underline"
                  >
                    Ver fichas
                  </Link>
                </span>
              </div>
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
                      <div className="flex items-center gap-2">
                        <span className="rounded-full border border-line px-2 py-0.5 text-[10px] font-semibold text-muted">
                          {verse.testament === "NT" ? "Nuevo Testamento" : "Antiguo Testamento"}
                        </span>
                        <a
                          href={bibleGatewayUrl(verse.book, verse.chapter, verse.verse, verse.verse)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted transition hover:text-accent"
                        >
                          RVR1960
                          <ExternalLink className="size-3" />
                        </a>
                      </div>
                    </div>
                    <p className="mt-2 font-display text-base leading-relaxed text-fg/90 md:text-lg">
                      {verse.text}
                    </p>
                  </li>
                ))}
              </ol>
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
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
