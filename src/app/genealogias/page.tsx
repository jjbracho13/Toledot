import type { Metadata } from "next";
import Link from "next/link";
import { GitCompareArrows } from "lucide-react";
import { getGraph } from "@/lib/queries";
import { lineages, lineageById } from "@/data/lineages";
import { formatYear, lifespanLabel } from "@/lib/utils";
import { LineagePicker } from "@/components/lineage-picker";
import { Breadcrumbs, PageHeader, PersonAvatar, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Genealogías paralelas",
  description:
    "Compara lado a lado las genealogías de la Biblia: patriarcas antediluvianos, línea davídica, Mateo y Lucas, sacerdotes y descendientes de Jacob.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ParallelGenealogiesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const raw = typeof sp.l === "string" ? sp.l : "";
  const requested = raw
    .split(",")
    .map((id) => id.trim())
    .filter((id) => lineageById.has(id));
  const selectedIds = [...new Set(requested)].slice(0, 4);
  const chosen = selectedIds.length >= 1 ? selectedIds : ["adan-a-noe", "david-a-jesus"];
  const graph = await getGraph();
  const selected = chosen.map((id) => lineageById.get(id)!).filter(Boolean);
  const maxLength = Math.max(...selected.map((lineage) => lineage.people.length));

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { href: "/linajes", label: "Linajes" },
              { label: "Genealogías paralelas" },
            ]}
          />
        </div>
      </div>

      <PageHeader
        eyebrow="Estudio comparado"
        title="Genealogías en paralelo"
        description="Coloca varias genealogías una al lado de la otra para ver coincidencias, ramificaciones y saltos. Cada columna desciende generación por generación y enlaza a la ficha de cada personaje."
      >
        <LineagePicker
          lineages={lineages.map((lineage) => ({
            id: lineage.id,
            shortName: lineage.shortName,
            name: lineage.name,
          }))}
          selected={chosen}
        />
      </PageHeader>

      <section className="container-page py-10">
        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-muted">
          <GitCompareArrows className="size-4 text-accent" />
          {selected.length} genealogías seleccionadas · {maxLength} generaciones en la columna más larga
        </div>

        <div className="overflow-x-auto pb-4">
          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: `repeat(${selected.length}, minmax(14.5rem, 1fr))`,
            }}
          >
            {selected.map((lineage) => {
              const ordered =
                lineage.direction === "up" ? [...lineage.people].reverse() : lineage.people;
              return (
                <div key={lineage.id} className="card min-w-0 p-4">
                  <Tag tone="accent">{lineage.tag ?? "Genealogía"}</Tag>
                  <h2 className="mt-2 font-display text-lg font-semibold leading-tight">
                    {lineage.name}
                  </h2>
                  <p className="mt-1 text-[11px] text-muted">
                    {lineage.citation} · {ordered.length} eslabones
                  </p>
                  <ol className="mt-4 space-y-1.5">
                    {ordered.map((personId, index) => {
                      const person = graph.byId.get(personId);
                      if (!person) {
                        return (
                          <li
                            key={personId}
                            className="rounded-lg border border-dashed border-line px-2 py-1.5 text-xs text-muted"
                          >
                            {index + 1}. {personId}
                          </li>
                        );
                      }
                      return (
                        <li key={personId}>
                          <Link
                            href={`/persona/${person.id}`}
                            className="group flex items-center gap-2 rounded-lg border border-line/60 bg-surface/60 px-2 py-1.5 transition hover:border-accent/40 hover:bg-accent-soft/30"
                          >
                            <span className="w-5 shrink-0 text-right text-[10px] font-semibold tabular-nums text-muted">
                              {index + 1}
                            </span>
                            <PersonAvatar
                              name={person.name}
                              gender={person.gender}
                              size="sm"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium group-hover:text-accent">
                                {person.name}
                              </span>
                              <span className="block truncate text-[10px] text-muted">
                                {person.ageAtDeath != null
                                  ? lifespanLabel(person.ageAtDeath, person.ageEstimated)
                                  : person.birthYear != null
                                    ? formatYear(person.birthYear)
                                    : person.title ?? "—"}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-6 rounded-xl border border-line bg-surface/50 p-4 text-xs leading-relaxed text-muted">
          Las genealogías de Mateo y Lucas siguen tradiciones distintas: Mateo desciende por la
          línea legal de Salomón y Lucas por la línea de Natán, ambos hijos de David. Toledot
          respeta el texto tal como aparece en cada Evangelio y no armoniza las diferencias.
        </p>
      </section>
    </>
  );
}
