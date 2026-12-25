import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, GitCompareArrows, Route, Search } from "lucide-react";
import { getGraph } from "@/lib/queries";
import { findKinship } from "@/lib/kinship";
import { formatYear, lifespanLabel } from "@/lib/utils";
import { Breadcrumbs, EmptyState, PageHeader, PersonAvatar, Tag } from "@/components/ui";
import type { Person } from "@/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Calculadora de parentesco bíblico",
  description:
    "Descubre cómo se relacionan dos personajes de la Biblia: encuentra la ruta familiar más corta entre ellos, paso a paso y con sus citas.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function pick(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export default async function KinshipPage({ searchParams }: Props) {
  const sp = await searchParams;
  const graph = await getGraph();
  const rows = [...graph.rows].sort((a, b) => a.name.localeCompare(b.name, "es"));

  const rawA = pick(sp.a);
  const rawB = pick(sp.b);
  const aId = rawA && graph.byId.has(rawA) ? rawA : "rut";
  const bId = rawB && graph.byId.has(rawB) ? rawB : "david";
  const result = findKinship(graph, aId, bId);
  const personA = graph.byId.get(aId);
  const personB = graph.byId.get(bId);

  const swapHref = `/parentesco?a=${encodeURIComponent(bId)}&b=${encodeURIComponent(aId)}`;

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { label: "Parentesco" },
            ]}
          />
        </div>
      </div>

      <PageHeader
        eyebrow="Calculadora familiar"
        title="¿Cómo se relacionan?"
        description="Elige dos personajes de la Escritura y Toledot buscará la ruta familiar más corta entre ellos: padres, hijos y cónyuges. Verás cada vínculo y su dirección."
      />

      <section className="container-page py-8">
        <form action="/parentesco" method="get" className="card p-4 md:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_auto_1fr_auto] md:items-end">
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                Primer personaje
              </span>
              <select
                name="a"
                defaultValue={aId}
                className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-accent/60"
              >
                {rows.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name} {person.title ? `— ${person.title}` : ""} (
                    {person.testament === "NT" ? "NT" : "AT"})
                  </option>
                ))}
              </select>
            </label>

            <Link
              href={swapHref}
              aria-label="Intercambiar los personajes"
              className="mb-1.5 hidden size-10 place-items-center rounded-xl border border-line text-muted transition hover:border-accent/40 hover:text-accent md:grid"
            >
              <ArrowLeftRight className="size-4" />
            </Link>

            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                Segundo personaje
              </span>
              <select
                name="b"
                defaultValue={bId}
                className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-accent/60"
              >
                {rows.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name} {person.title ? `— ${person.title}` : ""} (
                    {person.testament === "NT" ? "NT" : "AT"})
                  </option>
                ))}
              </select>
            </label>

            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white transition hover:brightness-110"
            >
              <Search className="size-4" />
              Calcular parentesco
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span>Ejemplos:</span>
            {[
              ["rut", "david"],
              ["david", "jesus"],
              ["maria", "juan-bautista"],
              ["pablo", "pedro"],
            ].map(([a, b]) => (
              <Link
                key={`${a}-${b}`}
                href={`/parentesco?a=${a}&b=${b}`}
                className="chip hover:border-accent/40 hover:text-accent"
              >
                {graph.byId.get(a)?.name} → {graph.byId.get(b)?.name}
              </Link>
            ))}
            <Link
              href="/arbol"
              className="chip border-accent/40 text-accent hover:border-accent hover:bg-accent-soft"
            >
              Ver árbol unificado
            </Link>
          </div>
        </form>

        <div className="mt-8">
          {!personA || !personB ? (
            <EmptyState
              title="Personaje no encontrado"
              description="Revisa la selección o elige otro personaje."
            />
          ) : !result ? (
            <EmptyState
              title="No hay una ruta familiar registrada"
              description={`La Escritura no conecta a ${personA.name} con ${personB.name} mediante padres, hijos o cónyuges en los datos de Toledot.`}
            />
          ) : (
            <>
              <div className="card overflow-hidden">
                <div className="border-b border-line/70 bg-accent-soft/30 p-5 md:p-6">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
                    <Route className="size-4" />
                    Resultado
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <PersonLink person={personA} />
                    <span className="font-display text-xl text-muted">↔</span>
                    <PersonLink person={personB} />
                  </div>
                  <p className="mt-4 font-display text-xl font-semibold leading-snug md:text-2xl">
                    {result.summary}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {result.distance === 0
                      ? "Misma persona."
                      : `${result.distance} ${result.distance === 1 ? "vínculo" : "vínculos"} en la ruta más corta.`}
                  </p>
                </div>

                {result.distance > 0 && (
                  <div className="p-5 md:p-6">
                    <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                      <GitCompareArrows className="size-4 text-accent" />
                      Ruta paso a paso
                    </h2>
                    <ol className="mt-4 space-y-0">
                      {result.steps.map((step, index) => {
                        const isLast = index === result.steps.length - 1;
                        const relationLabel =
                          step.label === "hijo/a de"
                            ? step.from.gender === "female"
                              ? "hija de"
                              : "hijo de"
                            : step.label === "hijo" || step.label === "hija"
                              ? step.from.gender === "female"
                                ? "madre de"
                                : "padre de"
                              : step.from.gender === "female"
                                ? "esposa de"
                                : "esposo de";
                        return (
                          <li key={index} className="relative flex gap-4 pb-4">
                            <div className="relative flex w-7 shrink-0 justify-center">
                              <span className="z-10 grid size-7 place-items-center rounded-full border border-accent/30 bg-accent-soft text-[11px] font-bold text-accent">
                                {index + 1}
                              </span>
                              {!isLast && (
                                <span
                                  className="absolute top-7 h-[calc(100%-1.25rem)] w-px bg-line"
                                  aria-hidden
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1 rounded-xl border border-line/70 bg-surface/60 p-3">
                              <div className="flex flex-wrap items-center gap-2 text-sm">
                                <Link
                                  href={`/persona/${step.from.id}`}
                                  className="font-semibold hover:text-accent"
                                >
                                  {step.from.name}
                                </Link>
                                <Tag tone="accent">{relationLabel}</Tag>
                                <Link
                                  href={`/persona/${step.to.id}`}
                                  className="inline-flex items-center gap-1.5 font-semibold hover:text-accent"
                                >
                                  <PersonAvatar
                                    name={step.to.name}
                                    gender={step.to.gender}
                                    size="sm"
                                  />
                                  {step.to.name}
                                </Link>
                              </div>
                              <p className="mt-1 text-xs text-muted">
                                {step.to.title ?? "Personaje bíblico"}
                                {step.to.ageAtDeath != null
                                  ? ` · ${lifespanLabel(step.to.ageAtDeath, step.to.ageEstimated)}`
                                  : step.to.birthYear != null
                                    ? ` · ${formatYear(step.to.birthYear)}`
                                    : ""}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                    {result.distance > 12 && (
                      <p className="mt-2 rounded-lg bg-surface-2/60 px-3 py-2 text-xs text-muted">
                        La ruta es larga porque ambas personas están separadas por muchas
                        generaciones. Puedes recorrerla paso a paso o abrir cada ficha para
                        estudiar su contexto.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <p className="mt-4 text-xs leading-relaxed text-muted">
                <strong className="text-fg">Cómo se calcula:</strong> Toledot modela el grafo
                familiar con relaciones de padre, madre, hijo/a y cónyuge, y busca la ruta más
                corta mediante una búsqueda en anchura. El resultado describe la conexión
                genealógica registrada en la Escritura, no una afirmación teológica sobre el
                grado exacto de parentesco legal.
              </p>
            </>
          )}
        </div>
      </section>
    </>
  );
}

function PersonLink({ person }: { person: Person }) {
  return (
    <Link
      href={`/persona/${person.id}`}
      className="group inline-flex items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2 transition hover:border-accent/40"
    >
      <PersonAvatar name={person.name} gender={person.gender} size="md" />
      <span>
        <span className="block font-display text-base font-semibold leading-tight group-hover:text-accent">
          {person.name}
        </span>
        <span className="block text-[11px] text-muted">{person.title ?? "Personaje bíblico"}</span>
      </span>
    </Link>
  );
}
