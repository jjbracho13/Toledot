import Link from "next/link";
import { ArrowRight, BookOpen, GitBranch, Star } from "lucide-react";
import { getGraph } from "@/lib/queries";
import { lineages } from "@/data/lineages";
import { PageHeader, SectionHeading, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Linajes bíblicos" };

export default async function LineagesPage() {
  const graph = await getGraph();

  return (
    <>
      <PageHeader
        eyebrow="Genealogías"
        title="Los linajes de la Biblia"
        description="Ocho recorridos genealógicos completos, desde los patriarcas antediluvianos hasta las dos genealogías de Jesús. Cada eslabón enlaza a su ficha con edades y citas."
      />

      <section className="container-page py-10">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {lineages.map((lineage) => {
            const people = lineage.people
              .map((id) => graph.byId.get(id))
              .filter((person) => person !== undefined);
            const knownAges = people.filter((person) => person.ageAtDeath != null);
            const oldest = knownAges.sort(
              (a, b) => (b.ageAtDeath ?? 0) - (a.ageAtDeath ?? 0),
            )[0];
            const first = people[0];
            const last = people[people.length - 1];
            const preview = people.slice(0, 4);

            return (
              <Link
                key={lineage.id}
                href={`/linaje/${lineage.id}`}
                className="group card flex flex-col p-6 transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg"
              >
                <div className="flex items-center justify-between gap-3">
                  <Tag tone="accent">
                    <GitBranch className="size-3" />
                    {lineage.tag}
                  </Tag>
                  <span className="text-xs text-muted">{people.length} eslabones</span>
                </div>

                <h2 className="mt-3 font-display text-2xl font-semibold group-hover:text-accent">
                  {lineage.name}
                </h2>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                  {lineage.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs">
                  {preview.map((person, index) => (
                    <span key={person.id} className="inline-flex items-center gap-1">
                      {index > 0 && <span className="text-line">→</span>}
                      <span className="rounded-md border border-line/70 bg-surface-2/60 px-1.5 py-0.5 text-[11px] font-medium">
                        {person.name}
                      </span>
                    </span>
                  ))}
                  {people.length > preview.length && (
                    <span className="text-muted">… {last?.name}</span>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3 text-[11px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="size-3.5 text-accent/80" />
                    {lineage.citation}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-accent">
                    {oldest?.ageAtDeath != null ? (
                      <>
                        <Star className="size-3" />
                        {oldest.name}: {oldest.ageAtDeath} años
                      </>
                    ) : (
                      <>
                        Explorar <ArrowRight className="size-3.5" />
                      </>
                    )}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-12">
          <SectionHeading
            eyebrow="Cómo leer las genealogías"
            title="Dos genealogías, un mismo Mesías"
            description="Mateo 1 y Lucas 3 presentan a Jesús con líneas distintas: una legal y real por Salomón, otra que remonta por Natán hasta Adán. Toledot las muestra por separado y explica cada diferencia."
          />
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            <div className="card p-5">
              <p className="font-display text-lg font-semibold">Mateo 1</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Tres bloques de catorce generaciones: de Abraham a David, de David al
                exilio y del exilio a Cristo. Es la línea legal y davídica por Salomón.
              </p>
            </div>
            <div className="card p-5">
              <p className="font-display text-lg font-semibold">Lucas 3</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Remonta de Jesús a Adán y a Dios, pasando por Natán, hijo de David.
                Incluye nombres como Cainán y Neri que no aparecen en Mateo.
              </p>
            </div>
            <div className="card p-5">
              <p className="font-display text-lg font-semibold">Nuestra postura</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Mostramos el texto tal como está, señalamos las diferencias y no
                forzamos armonizaciones que la Escritura no ofrece.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
