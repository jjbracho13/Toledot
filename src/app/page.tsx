import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock3,
  GitBranch,
  ScrollText,
  Sparkles,
  Star,
  TrendingUp,
  Users,
} from "lucide-react";
import { getEvents, getGraph, getPersonProfile, getStats } from "@/lib/queries";
import { lineages } from "@/data/lineages";
import { formatCitation, formatYear, lifespanLabel } from "@/lib/utils";
import { HeroSearch } from "@/components/hero-search";
import { PersonCard } from "@/components/person-card";
import { SectionHeading, Stat, Tag } from "@/components/ui";
import { AncestorLadder } from "@/components/tree-view";

export const dynamic = "force-dynamic";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata = {
  alternates: {
    canonical: "/",
    languages: {
      "es-ES": "/",
      en: "/en",
      "x-default": "/",
    },
  },
};

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      name: "Toledot",
      alternateName: "Toledot — Genealogías de la Biblia",
      url: siteUrl,
      description:
        "Genealogías de la Biblia: personajes, parentescos, edades, linajes, cronología, lugares y citas verificadas.",
      inLanguage: "es",
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${siteUrl}/buscar?q={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "WebApplication",
      name: "Toledot",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      url: siteUrl,
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      featureList: [
        "Genealogías bíblicas interactivas",
        "Buscador de personajes y del texto bíblico",
        "Calculadora de parentesco",
        "Cronología con cuatro sistemas",
        "Planes de estudio y colecciones",
      ],
    },
  ],
};

const FEATURED = ["matusalen", "noe", "abram", "david", "rut", "jesus"];
const HOME_LINEAGES = [
  "adan-a-noe",
  "sem-a-abraham",
  "juda-a-david",
  "david-a-jesus",
  "lucas-3",
  "levi-a-aaron",
];

export default async function HomePage() {
  const [stats, graph, events, methuselah] = await Promise.all([
    getStats(),
    getGraph(),
    getEvents(),
    getPersonProfile("matusalen"),
  ]);

  const featured = FEATURED.map((id) => graph.byId.get(id)).filter(
    (person) => person !== undefined,
  );
  const homeLineages = HOME_LINEAGES.map((id) => lineages.find((l) => l.id === id)).filter(
    (lineage) => lineage !== undefined,
  );
  const previewEvents = events.slice(0, 7);
  const oldest = stats.oldest.slice(0, 5);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {/* ------------------------------ HERO ------------------------------ */}
      <section className="relative overflow-hidden">
        <div className="container-page grid items-center gap-12 py-14 lg:grid-cols-[1.15fr_0.85fr] lg:py-20">
          <div className="animate-rise">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-accent">
              <ScrollText className="size-4" />
              Desde Adán hasta Jesús
            </p>
            <h1 className="mt-4 font-display text-3xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-4xl lg:text-5xl">
              Toda la genealogía de la Biblia,{" "}
              <span className="text-accent">en un solo lugar.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted md:text-base">
              Explora {stats.counts.people} personajes, sus padres, hijos, cónyuges y
              descendencia. Consulta edades, años de vida, linajes completos y cada
              cita bíblica que lo respalda.
            </p>

            <div className="mt-7 max-w-xl">
              <HeroSearch />
            </div>

            <dl className="mt-8 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Personajes", value: stats.counts.people },
                { label: "Citas bíblicas", value: stats.counts.citations },
                { label: "Años (récord)", value: stats.counts.maxAge },
                { label: "Hitos", value: stats.counts.events },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-line/80 bg-surface/50 px-3 py-2.5">
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                    {item.label}
                  </dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold tabular-nums">
                    {item.value.toLocaleString("es-ES")}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {methuselah && (
            <div className="animate-rise [animation-delay:120ms]">
              <div className="relative">
                <div className="absolute -inset-4 rounded-[2rem] bg-accent/5 blur-2xl" aria-hidden />
                <div className="card relative overflow-hidden p-6 md:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <Tag tone="accent">
                      <Star className="size-3" />
                      Personaje destacado
                    </Tag>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
                      Génesis 5
                    </span>
                  </div>

                  <div className="mt-5 flex items-end justify-between gap-4">
                    <div>
                      <p className="font-display text-2xl font-semibold">
                        {methuselah.person.name}
                      </p>
                      <p className="mt-1 text-sm text-muted">{methuselah.person.title}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-4xl font-semibold leading-none text-accent">
                        {methuselah.person.ageAtDeath}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                        años de vida
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-muted">
                    {methuselah.person.description}
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-line/70 bg-surface-2/50 p-2.5">
                      <p className="text-[10px] uppercase tracking-wider text-muted">Padre</p>
                      <Link
                        href={`/persona/${methuselah.father?.id}`}
                        className="mt-0.5 block font-medium hover:text-accent"
                      >
                        {methuselah.father?.name ?? "—"}
                      </Link>
                    </div>
                    <div className="rounded-lg border border-line/70 bg-surface-2/50 p-2.5">
                      <p className="text-[10px] uppercase tracking-wider text-muted">Hijo</p>
                      <Link
                        href={`/persona/${methuselah.children[0]?.id}`}
                        className="mt-0.5 block font-medium hover:text-accent"
                      >
                        {methuselah.children[0]?.name ?? "—"}
                      </Link>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <p className="text-xs text-muted">
                      Nació el año {formatYear(methuselah.person.birthYear)}
                    </p>
                    <Link
                      href={`/persona/${methuselah.person.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
                    >
                      Ver ficha completa
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="rule" />

      {/* --------------------------- PERSONAJES --------------------------- */}
      <section className="container-page py-14 md:py-18">
        <SectionHeading
          eyebrow="Directorio"
          title="Personajes que marcaron la historia"
          description="Fichas completas con familia, edad, generación, linaje y todas las referencias bíblicas."
          action={
            <Link
              href="/personajes"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
            >
              Ver los {stats.counts.people} personajes
              <ArrowRight className="size-4" />
            </Link>
          }
        />
        <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((person) => (
            <PersonCard key={person.id} person={person} />
          ))}
        </div>
      </section>

      {/* ----------------------------- LINAJES ----------------------------- */}
      <section className="border-y border-line/70 bg-surface/40">
        <div className="container-page py-14 md:py-18">
          <SectionHeading
            eyebrow="Genealogías"
            title="Los grandes linajes de la Escritura"
            description="Sigue la cadena completa, generación por generación, desde el primer hombre hasta el Mesías."
            action={
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/arbol"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                >
                  Árbol unificado
                  <ArrowRight className="size-4" />
                </Link>
                <Link
                  href="/linajes"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                >
                  Todos los linajes
                  <ArrowRight className="size-4" />
                </Link>
              </div>
            }
          />
          <div className="mt-7 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {homeLineages.map((lineage) => (
              <Link
                key={lineage.id}
                href={`/linaje/${lineage.id}`}
                className="group card flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="chip">{lineage.tag}</span>
                  <GitBranch className="size-4 text-accent/70" />
                </div>
                <h3 className="mt-3 font-display text-xl font-semibold group-hover:text-accent">
                  {lineage.shortName}
                </h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-muted">
                  {lineage.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-xs text-muted">
                  <span>{lineage.people.length} eslabones</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-accent">
                    Explorar
                    <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------- DATOS Y RÉCORDS -------------------------- */}
      <section className="container-page py-14 md:py-18">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="min-w-0">
            <SectionHeading
              eyebrow="Récords bíblicos"
              title="Las vidas más longevas"
              description="Edades tal como las declara el texto bíblico. Matusalén encabeza la lista con 969 años."
              action={
                <Link
                  href="/estadisticas"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                >
                  Estadísticas
                  <TrendingUp className="size-4" />
                </Link>
              }
            />
            <div className="card mt-6 divide-y divide-line/70 overflow-hidden">
              {oldest.map((person, index) => (
                <Link
                  key={person.id}
                  href={`/persona/${person.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition hover:bg-surface-2/60"
                >
                  <span className="w-5 text-center font-display text-sm font-semibold text-muted">
                    {index + 1}
                  </span>
                  <span className="flex size-8 items-center justify-center rounded-full border border-accent/25 bg-accent-soft text-xs font-bold text-accent">
                    {person.name.charAt(0)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{person.name}</span>
                    <span className="block truncate text-[11px] text-muted">
                      {person.title ?? "Personaje bíblico"}
                    </span>
                  </span>
                  <span className="font-display text-lg font-semibold tabular-nums text-accent">
                    {person.ageAtDeath}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-muted">años</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="min-w-0">
            <SectionHeading
              eyebrow="Cronología"
              title="De la creación a la iglesia"
              description="Veintiséis hitos que estructuran el relato bíblico, con sus referencias."
              action={
                <Link
                  href="/cronologia"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
                >
                  Ver línea de tiempo
                  <Clock3 className="size-4" />
                </Link>
              }
            />
            <div className="card mt-6 p-5">
              <ol className="relative space-y-4 border-l border-line pl-5">
                {previewEvents.map((event) => (
                  <li key={event.id} className="relative">
                    <span className="absolute -left-[1.4rem] top-1.5 size-2 rounded-full bg-accent" />
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                      {event.yearLabel}
                    </p>
                    <p className="mt-0.5 font-display text-base font-semibold">{event.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">
                      {event.description}
                    </p>
                    {event.book && (
                      <p className="mt-1 text-[11px] font-medium text-muted">
                        {formatCitation({
                          book: event.book,
                          chapter: event.chapter ?? 1,
                          verseStart: event.verseStart ?? 1,
                          verseEnd: event.verseEnd,
                        })}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------- CTA MULTIUSUARIO -------------------------- */}
      <section className="container-page pb-16">
        <div className="card relative overflow-hidden p-8 md:p-12">
          <div className="absolute -right-16 -top-16 size-64 rounded-full bg-accent/10 blur-3xl" aria-hidden />
          <div className="relative grid items-center gap-8 md:grid-cols-[1.3fr_0.7fr]">
            <div>
              <p className="ornament">Tu espacio de estudio</p>
              <h2 className="mt-3 font-display text-xl font-semibold md:text-2xl">
                Guarda personajes, escribe notas y vuelve a tus hallazgos.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted md:text-base">
                Crea una cuenta gratuita para marcar tus personajes favoritos, anotar
                observaciones y organizar tu propio estudio de las genealogías. Tus datos
                se guardan de forma privada.
              </p>
            </div>
            <div className="flex flex-col gap-2.5">
              <Link
                href="/registro"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110"
              >
                <Users className="size-4" />
                Crear cuenta gratis
              </Link>
              <Link
                href="/entrar"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 py-3 text-sm font-semibold transition hover:border-accent/40 hover:text-accent"
              >
                Ya tengo cuenta
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* small helper demo of ancestor ladder for SEO/value */}
      {methuselah && (
        <section className="container-page pb-16">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="card p-5">
              <BookOpen className="size-5 text-accent" />
              <p className="mt-3 font-display text-lg font-semibold">Citas verificadas</p>
              <p className="mt-1 text-sm text-muted">
                Cada dato enlaza al pasaje exacto. {stats.counts.citations} referencias
                bíblicas indexadas.
              </p>
            </div>
            <div className="card p-5">
              <GitBranch className="size-5 text-accent" />
              <p className="mt-3 font-display text-lg font-semibold">Linajes completos</p>
              <p className="mt-1 text-sm text-muted">
                Sube por los ancestros y baja por los descendientes sin perder ningún
                eslabón.
              </p>
            </div>
            <div className="card p-5">
              <Sparkles className="size-5 text-accent" />
              <p className="mt-3 font-display text-lg font-semibold">Datos honestos</p>
              <p className="mt-1 text-sm text-muted">
                Cuando la Biblia no revela una edad o una fecha, lo indicamos claramente
                en lugar de inventarlo.
              </p>
            </div>
          </div>
        </section>
      )}

      {methuselah && (
        <section className="container-page pb-16">
          <div className="card p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
              Ejemplo de ficha
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold">
              La ascendencia de {methuselah.person.name}
            </h2>
            <p className="mt-1 text-sm text-muted">
              {lifespanLabel(methuselah.person.ageAtDeath, methuselah.person.ageEstimated)} de
              vida · {methuselah.descendantsCount} descendientes registrados.
            </p>
            <div className="mt-5">
              <AncestorLadder levels={methuselah.ancestorLevels} />
            </div>
          </div>
        </section>
      )}
    </>
  );
}
