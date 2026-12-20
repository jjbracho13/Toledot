import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen, Clock3, GitBranch, Star, Users } from "lucide-react";
import { getGraph } from "@/lib/queries";
import { lineages, lineageById } from "@/data/lineages";
import { formatYear, lifespanLabel } from "@/lib/utils";
import { Breadcrumbs, PageHeader, Stat, Tag } from "@/components/ui";
import { LineageChain } from "@/components/tree-view";

export const dynamic = "force-dynamic";

type Params = { slug: string };

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const lineage = lineageById.get(slug);
  if (!lineage) return { title: "Linaje no encontrado" };
  return {
    title: lineage.name,
    description: lineage.description,
  };
}

export default async function LineagePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const lineage = lineageById.get(slug);
  if (!lineage) notFound();

  const graph = await getGraph();
  const people = lineage.people
    .map((id) => graph.byId.get(id))
    .filter((person) => person !== undefined);

  if (people.length === 0) notFound();

  const knownAges = people.filter((person) => person.ageAtDeath != null);
  const oldest = [...knownAges].sort(
    (a, b) => (b.ageAtDeath ?? 0) - (a.ageAtDeath ?? 0),
  )[0];
  const averageAge =
    knownAges.length > 0
      ? Math.round(
          (knownAges.reduce((sum, person) => sum + (person.ageAtDeath ?? 0), 0) /
            knownAges.length) *
            10,
        ) / 10
      : null;
  const messiahCount = people.filter((person) => person.messiahLine).length;
  const displayed =
    lineage.direction === "up" ? [...people].reverse() : people;
  const first = displayed[0];
  const last = displayed[displayed.length - 1];
  const averageAgeLabel =
    averageAge != null
      ? new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 }).format(averageAge)
      : null;
  const otherLineages = lineages.filter((item) => item.id !== lineage.id).slice(0, 3);

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { href: "/linajes", label: "Linajes" },
              { label: lineage.shortName },
            ]}
          />
        </div>
      </div>

      <PageHeader
        eyebrow={lineage.tag ?? "Linaje bíblico"}
        title={lineage.name}
        description={lineage.description}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone="accent">
            <GitBranch className="size-3" />
            {people.length} eslabones
          </Tag>
          <Tag>
            <Clock3 className="size-3" />
            {knownAges.length} edades registradas
          </Tag>
          {messiahCount > 0 && (
            <Tag tone="brick">
              <Star className="size-3" />
              Línea mesiánica
            </Tag>
          )}
          <a
            href={`https://www.biblegateway.com/passage/?search=${encodeURIComponent(
              lineage.citation,
            )}&version=RVR1960`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-line bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-muted transition hover:border-accent/40 hover:text-accent"
          >
            <BookOpen className="size-3" />
            {lineage.citation}
          </a>
        </div>
      </PageHeader>

      <section className="container-page py-8">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Eslabones" value={people.length} icon={<GitBranch className="size-4" />} />
          <Stat
            label="De"
            value={first.name}
            hint={first.birthYear != null ? formatYear(first.birthYear) : first.title ?? "—"}
            icon={<Users className="size-4" />}
          />
          <Stat
            label="Hasta"
            value={last.name}
            hint={last.ageAtDeath != null ? lifespanLabel(last.ageAtDeath, last.ageEstimated) : last.title ?? "—"}
            icon={<ArrowRight className="size-4" />}
          />
          <Stat
            label="Edad media"
            value={averageAgeLabel != null ? `${averageAgeLabel} años` : "—"}
            hint={oldest ? `Récord: ${oldest.name} (${oldest.ageAtDeath})` : "Sin edades registradas"}
            icon={<Star className="size-4" />}
          />
        </div>

        {lineage.direction === "up" && (
          <div className="mt-6 rounded-xl border border-accent/20 bg-accent-soft/40 p-4 text-sm leading-relaxed text-muted">
            <strong className="text-fg">Cómo leer este linaje:</strong> la lista bíblica
            comienza en Jesús y asciende hasta Adán. Aquí la mostramos en orden
            descendente (de Adán a Jesús) para facilitar la lectura; los números indican
            el orden desde la raíz.
          </div>
        )}

        <div className="mt-8">
          <LineageChain people={people} direction={lineage.direction === "up" ? "up" : "down"} />
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="card p-6">
            <h2 className="font-display text-xl font-semibold">Observaciones del linaje</h2>
            <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">
              {lineage.id === "lucas-3" && (
                <>
                  <p>
                    Lucas incluye a <strong className="text-fg">Cainán</strong> entre
                    Arfaxad y Sala (Lucas 3:36), nombre ausente en Génesis 11. También
                    introduce a <strong className="text-fg">Admin y Arni</strong> antes de
                    Hezrón en algunos manuscritos.
                  </p>
                  <p>
                    La línea de David a Jesús pasa por{" "}
                    <strong className="text-fg">Natán</strong>, no por Salomón. Por eso
                    Lucas y Mateo solo coinciden desde David hacia atrás y desde Salatiel
                    y Zorobabel hacia adelante.
                  </p>
                </>
              )}
              {lineage.id === "david-a-jesus" && (
                <>
                  <p>
                    Mateo organiza la genealogía en tres bloques de catorce generaciones y
                    omite a algunos reyes (Ocozías, Joás, Amasías entre Joram y Uzías) para
                    mantener la estructura simbólica.
                  </p>
                  <p>
                    Incluye a cuatro mujeres: Tamar, Rahab, Rut y Betsabé, un detalle
                    deliberado en una genealogía patriarcal.
                  </p>
                </>
              )}
              {lineage.id === "adan-a-noe" && (
                <p>
                  Las edades de Génesis 5 son la base de la cronología antediluviana.
                  Matusalén, con 969 años, murió el año del diluvio según el cómputo
                  tradicional.
                </p>
              )}
              {lineage.id === "sem-a-abraham" && (
                <p>
                  Génesis 11 reduce progresivamente la longevidad: de los 600 años de Sem
                  a los 148 de Nacor. La genealogía conecta el diluvio con el llamado de
                  Abraham.
                </p>
              )}
              {lineage.id === "juda-a-david" && (
                <p>
                  La línea pasa por Tamar, Rahab y Rut, mujeres extranjeras o marginadas.
                  Booz es el redentor de Rut y bisabuelo de David.
                </p>
              )}
              {lineage.id === "levi-a-aaron" && (
                <p>
                  Leví, Coat y Amram desembocan en Aarón, primer sumo sacerdote, y en
                  Moisés, el libertador. Los levitas no recibieron heredad territorial:
                  su heredad fue el servicio del templo.
                </p>
              )}
              {lineage.id === "jacob-a-jose" && (
                <p>
                  José es el eslabón entre Jacob y la estancia de Israel en Egipto. De su
                  hijo Efraín desciende Josué, el conquistador de Canaán.
                </p>
              )}
              {lineage.id === "abraham-a-jacob" && (
                <p>
                  La promesa hecha a Abraham se transmite a Isaac y luego a Jacob, cuyo
                  nombre cambia a Israel. De él nacen las doce tribus.
                </p>
              )}
            </div>
            {knownAges.length > 0 && (
              <div className="mt-5 rounded-xl border border-line/70 bg-surface-2/40 p-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                  Resumen de edades
                </p>
                <p className="mt-1.5 text-sm text-fg">
                  {knownAges.length} personajes con edad declarada · media de{" "}
                  <strong>{averageAgeLabel} años</strong> · récord:{" "}
                  <Link
                    href={`/persona/${oldest.id}`}
                    className="font-semibold text-accent hover:underline"
                  >
                    {oldest.name} ({oldest.ageAtDeath} años)
                  </Link>
                  .
                </p>
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="card p-5">
              <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                Otros linajes
              </h2>
              <ul className="mt-3 space-y-2">
                {otherLineages.map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/linaje/${item.id}`}
                      className="group flex items-center justify-between gap-2 rounded-lg border border-line/70 px-3 py-2 text-sm transition hover:border-accent/40 hover:bg-accent-soft/30"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium group-hover:text-accent">
                          {item.shortName}
                        </span>
                        <span className="block text-[10px] text-muted">{item.tag}</span>
                      </span>
                      <ArrowRight className="size-3.5 text-muted/60" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
