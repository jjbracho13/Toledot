import Link from "next/link";
import { ChevronLeft, ChevronRight, Users } from "lucide-react";
import { normalizeText } from "@/lib/utils";
import { PersonCard } from "@/components/person-card";
import { EmptyState, PageHeader } from "@/components/ui";
import { SearchFilters } from "../components/search-filters";
import { listPeople, tagCounts } from "../lib/data";

const PAGE_SIZE = 48;
const LETTERS = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("");
const ORDER_VALUES = new Set(["", "nombre", "nacimiento", "longevidad"]);

function pick(query: URLSearchParams, key: string): string {
  return query.get(key) ?? "";
}

export function PeoplePage({ query }: { query: URLSearchParams }) {
  const q = pick(query, "q").trim();
  const testament = pick(query, "testamento");
  const gender = pick(query, "genero");
  const onlyAges = pick(query, "edades") === "1";
  const letter = pick(query, "letra").toUpperCase();
  const tag = pick(query, "tag").trim();
  const orderParam = pick(query, "orden");
  const order = ORDER_VALUES.has(orderParam) ? orderParam : "";
  const orderBy = (order === "nombre"
    ? "name"
    : order === "nacimiento"
      ? "birth"
      : order === "longevidad"
        ? "longevity"
        : undefined) as "relevance" | "name" | "birth" | "longevity" | undefined;
  const page = Math.max(1, Number.parseInt(pick(query, "page") || "1", 10) || 1);

  const validTestament = testament === "AT" || testament === "NT" ? testament : undefined;
  let all = listPeople({
    q,
    testament: validTestament,
    gender: gender || undefined,
    onlyAges,
    tag: tag || undefined,
    orderBy,
  });

  const filtered = letter
    ? all.filter((person) => normalizeText(person.name).toUpperCase().startsWith(letter))
    : all;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const popularTags = tagCounts.slice(0, 18);

  function hrefWith(overrides: Record<string, string | undefined>) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (validTestament) params.set("testamento", validTestament);
    if (gender) params.set("genero", gender);
    if (onlyAges) params.set("edades", "1");
    if (letter) params.set("letra", letter);
    if (tag) params.set("tag", tag);
    if (order) params.set("orden", order);
    for (const [key, value] of Object.entries(overrides)) {
      if (value === undefined) params.delete(key);
      else params.set(key, value);
    }
    const queryString = params.toString();
    return `/personajes${queryString ? `?${queryString}` : ""}`;
  }

  return (
    <>
      <PageHeader
        eyebrow="Directorio bíblico"
        title="Todos los personajes"
        description="Más de quinientos hombres y mujeres de la Escritura, con su familia, sus edades, su generación y todas sus referencias. Busca por nombre, título, tribu, etiqueta o descripción."
      >
        <SearchFilters
          action="/personajes"
          q={q}
          testament={testament}
          gender={gender}
          onlyAges={onlyAges}
          tag={tag}
          order={order}
        />
      </PageHeader>

      <section className="container-page py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            <strong className="text-fg">{filtered.length.toLocaleString("es-ES")}</strong>{" "}
            {filtered.length === 1 ? "personaje" : "personajes"}
            {q ? ` para «${q}»` : ""}
            {letter ? ` que empiezan por ${letter}` : ""}
            {tag ? ` con la etiqueta «${tag}»` : ""}
          </p>
          <div className="flex flex-wrap gap-1" aria-label="Filtrar por letra">
            <Link
              href={hrefWith({ letra: undefined, page: undefined })}
              className={`grid h-7 min-w-7 place-items-center rounded-md border px-1.5 text-[11px] font-semibold transition ${
                letter
                  ? "border-line text-muted hover:border-accent/40 hover:text-accent"
                  : "border-accent/40 bg-accent-soft text-accent"
              }`}
            >
              Todas
            </Link>
            {LETTERS.map((item) => (
              <Link
                key={item}
                href={hrefWith({ letra: item, page: undefined })}
                className={`grid size-7 place-items-center rounded-md border text-[11px] font-semibold transition ${
                  letter === item
                    ? "border-accent/40 bg-accent-soft text-accent"
                    : "border-line text-muted hover:border-accent/40 hover:text-accent"
                }`}
              >
                {item}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1.5" aria-label="Filtrar por etiqueta">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
            Etiquetas:
          </span>
          {popularTags.map((item) => (
            <Link
              key={item.tag}
              href={item.tag === tag ? hrefWith({ tag: undefined, page: undefined }) : hrefWith({ tag: item.tag, page: undefined })}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                item.tag === tag
                  ? "border-accent/50 bg-accent-soft text-accent"
                  : "border-line bg-surface/60 text-muted hover:border-accent/40 hover:text-accent"
              }`}
            >
              {item.tag}
              <span className="text-[10px] font-normal opacity-70">{item.count}</span>
            </Link>
          ))}
        </div>

        <div className="mt-6">
          {rows.length === 0 ? (
            <EmptyState
              title="No encontramos personajes"
              description="Prueba con otro nombre o elimina algunos filtros. La búsqueda tolera erratas leves."
              action={
                <Link
                  href="/personajes"
                  className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white"
                >
                  <Users className="size-4" />
                  Ver todos
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((person) => (
                <PersonCard key={person.id} person={person} />
              ))}
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label="Paginación">
            {currentPage > 1 ? (
              <Link
                href={hrefWith({ page: String(currentPage - 1) })}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-2 text-sm font-medium text-muted transition hover:border-accent/40 hover:text-accent"
              >
                <ChevronLeft className="size-4" />
                Anterior
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-lg border border-line/60 px-3 py-2 text-sm text-muted/50">
                <ChevronLeft className="size-4" />
                Anterior
              </span>
            )}
            <span className="text-sm text-muted">
              Página {currentPage} de {totalPages}
            </span>
            {currentPage < totalPages ? (
              <Link
                href={hrefWith({ page: String(currentPage + 1) })}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-3 py-2 text-sm font-medium text-muted transition hover:border-accent/40 hover:text-accent"
              >
                Siguiente
                <ChevronRight className="size-4" />
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-lg border border-line/60 px-3 py-2 text-sm text-muted/50">
                Siguiente
                <ChevronRight className="size-4" />
              </span>
            )}
          </nav>
        )}
      </section>
    </>
  );
}
