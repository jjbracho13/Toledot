import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  Crown,
  GitBranch,
  Heart,
  TrendingUp,
  Users,
} from "lucide-react";
import { countDescendants, getGraph, getStats } from "@/lib/queries";
import { lifespanLabel } from "@/lib/utils";
import { PageHeader, SectionHeading, Stat, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Estadísticas y récords" };

export default async function StatsPage() {
  const [stats, graph] = await Promise.all([getStats(), getGraph()]);

  const topDescendants = graph.rows
    .map((person) => ({ person, count: countDescendants(person, graph) }))
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const nameCounts = new Map<string, number>();
  for (const person of graph.rows) {
    nameCounts.set(person.name, (nameCounts.get(person.name) ?? 0) + 1);
  }
  const repeatedNames = [...nameCounts.entries()]
    .filter(([, count]) => count > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const ageBuckets = [
    { label: "100-199", min: 100, max: 199 },
    { label: "200-499", min: 200, max: 499 },
    { label: "500-799", min: 500, max: 799 },
    { label: "800-899", min: 800, max: 899 },
    { label: "900+", min: 900, max: 2000 },
  ].map((bucket) => ({
    ...bucket,
    count: graph.rows.filter(
      (person) =>
        person.ageAtDeath != null &&
        person.ageAtDeath >= bucket.min &&
        person.ageAtDeath <= bucket.max,
    ).length,
  }));
  const maxBucket = Math.max(1, ...ageBuckets.map((bucket) => bucket.count));

  const maxGeneration = Math.max(1, ...stats.byGeneration.map((g) => g.count));
  const maxTribe = Math.max(1, ...stats.tribes.map((t) => t.count));
  const maxAge = Math.max(1, ...stats.oldest.map((person) => person.ageAtDeath ?? 0));

  const testamentTotal = stats.byTestament.reduce((sum, item) => sum + item.count, 0);

  return (
    <>
      <PageHeader
        eyebrow="Datos"
        title="Récords y estadísticas"
        description="Las cifras de la genealogía bíblica: vidas más longevas, familias más numerosas, tribus y distribución por generaciones."
      />

      <section className="container-page py-10">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="Personajes"
            value={stats.counts.people}
            hint={`${stats.counts.withAge} con edad declarada`}
            icon={<Users className="size-4" />}
          />
          <Stat
            label="Citas bíblicas"
            value={stats.counts.citations}
            hint="Referencias indexadas"
            icon={<BookOpen className="size-4" />}
          />
          <Stat
            label="Edad media"
            value={`${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 }).format(stats.counts.avgAge)} años`}
            hint="Entre los personajes con edad"
            icon={<BarChart3 className="size-4" />}
          />
          <Stat
            label="Récord de vida"
            value={`${stats.counts.maxAge} años`}
            hint="Matusalén (Génesis 5:27)"
            icon={<Crown className="size-4" />}
          />
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          {/* Longevidad */}
          <section>
            <SectionHeading
              eyebrow="Longevidad"
              title="Las vidas más largas"
              description="Edades exactas declaradas en el texto bíblico."
            />
            <div className="card mt-5 space-y-3 p-5">
              {stats.oldest.map((person) => (
                <div key={person.id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <Link
                      href={`/persona/${person.id}`}
                      className="truncate font-medium hover:text-accent"
                    >
                      {person.name}
                    </Link>
                    <span className="shrink-0 font-display font-semibold tabular-nums text-accent">
                      {person.ageAtDeath} años
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-accent/70"
                      style={{ width: `${Math.round(((person.ageAtDeath ?? 0) / maxAge) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Distribución de edades */}
          <section>
            <SectionHeading
              eyebrow="Distribución"
              title="Cómo se reparten las edades"
              description="Agrupación de las edades registradas por siglos de vida."
            />
            <div className="card mt-5 p-5">
              <div className="space-y-3">
                {ageBuckets.map((bucket) => (
                  <div key={bucket.label} className="grid grid-cols-[5rem_1fr_2rem] items-center gap-3">
                    <span className="text-xs text-muted">{bucket.label}</span>
                    <div className="h-6 overflow-hidden rounded-md bg-surface-2">
                      <div
                        className="flex h-full items-center rounded-md bg-accent/25"
                        style={{ width: `${Math.max(4, Math.round((bucket.count / maxBucket) * 100))}%` }}
                      />
                    </div>
                    <span className="text-right text-xs font-semibold tabular-nums">
                      {bucket.count}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-5 border-t border-line pt-3 text-xs leading-relaxed text-muted">
                Las edades de más de 900 años corresponden a los patriarcas antediluvianos.
                La longevidad desciende bruscamente después del diluvio.
              </p>
            </div>
          </section>

          {/* Familias numerosas */}
          <section>
            <SectionHeading
              eyebrow="Familias"
              title="Los padres con más hijos"
              description="Número de hijos registrados explícitamente en la genealogía."
            />
            <div className="card mt-5 divide-y divide-line/70">
              {stats.mostChildren.map((item, index) => (
                <div key={item.person.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="w-5 text-center font-display text-sm font-semibold text-muted">
                    {index + 1}
                  </span>
                  <Link
                    href={`/persona/${item.person.id}`}
                    className="min-w-0 flex-1"
                  >
                    <span className="block truncate text-sm font-medium hover:text-accent">
                      {item.person.name}
                    </span>
                    <span className="block truncate text-[11px] text-muted">
                      {item.person.title ?? "Personaje bíblico"}
                    </span>
                  </Link>
                  <Tag tone="accent">
                    <Users className="size-3" />
                    {item.children} hijos
                  </Tag>
                </div>
              ))}
            </div>
          </section>

          {/* Descendencia total */}
          <section>
            <SectionHeading
              eyebrow="Linaje"
              title="Mayor descendencia registrada"
              description="Personajes con más descendientes directos e indirectos en la base de datos."
            />
            <div className="card mt-5 divide-y divide-line/70">
              {topDescendants.map((item, index) => (
                <div key={item.person.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="w-5 text-center font-display text-sm font-semibold text-muted">
                    {index + 1}
                  </span>
                  <Link href={`/persona/${item.person.id}`} className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium hover:text-accent">
                      {item.person.name}
                    </span>
                    <span className="block truncate text-[11px] text-muted">
                      {item.person.title ?? "Personaje bíblico"}
                    </span>
                  </Link>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-accent">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Testamentos */}
          <section>
            <SectionHeading
              eyebrow="Composición"
              title="Antiguo y Nuevo Testamento"
              description="Distribución de los personajes registrados por testamento."
            />
            <div className="card mt-5 p-5">
              <div className="flex h-4 overflow-hidden rounded-full bg-surface-2">
                {stats.byTestament.map((item) => (
                  <div
                    key={item.testament}
                    className={item.testament === "AT" ? "bg-accent/70" : "bg-brick/60"}
                    style={{ width: `${(item.count / testamentTotal) * 100}%` }}
                    title={`${item.testament}: ${item.count}`}
                  />
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {stats.byTestament.map((item) => (
                  <div key={item.testament} className="rounded-lg border border-line/70 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                      {item.testament === "AT" ? "Antiguo Testamento" : "Nuevo Testamento"}
                    </p>
                    <p className="mt-1 font-display text-2xl font-semibold">{item.count}</p>
                  </div>
                ))}
              </div>

              <h3 className="mt-6 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-muted">
                <GitBranch className="size-3.5 text-accent" />
                Por generación
              </h3>
              <div className="mt-3 space-y-2">
                {stats.byGeneration.slice(0, 14).map((item) => (
                  <div
                    key={item.generation}
                    className="grid grid-cols-[2.5rem_1fr_2rem] items-center gap-2"
                  >
                    <span className="text-[11px] text-muted">N.º {item.generation}</span>
                    <div className="h-4 overflow-hidden rounded bg-surface-2">
                      <div
                        className="h-full rounded bg-accent/45"
                        style={{ width: `${Math.max(6, Math.round((item.count / maxGeneration) * 100))}%` }}
                      />
                    </div>
                    <span className="text-right text-[11px] tabular-nums">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Tribus */}
          <section>
            <SectionHeading
              eyebrow="Tribus"
              title="Personajes por tribu"
              description="Las tribus y familias más representadas en los registros genealógicos."
            />
            <div className="card mt-5 p-5">
              <div className="space-y-2.5">
                {stats.tribes.map((item) => (
                  <div
                    key={item.tribe}
                    className="grid grid-cols-[6rem_1fr_2rem] items-center gap-2"
                  >
                    <span className="truncate text-[11px] text-muted">{item.tribe}</span>
                    <div className="h-4 overflow-hidden rounded bg-surface-2">
                      <div
                        className="h-full rounded bg-accent/45"
                        style={{ width: `${Math.max(6, Math.round((item.count / maxTribe) * 100))}%` }}
                      />
                    </div>
                    <span className="text-right text-[11px] tabular-nums">{item.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>

        <div className="mt-12 grid gap-3 md:grid-cols-3">
          <div className="card p-5">
            <Heart className="size-5 text-brick" />
            <p className="mt-3 font-display text-lg font-semibold">Vidas más cortas</p>
            <div className="mt-2 space-y-1 text-xs text-muted">
              {stats.youngest.slice(0, 4).map((person) => (
                <div key={person.id} className="flex justify-between gap-2">
                  <Link href={`/persona/${person.id}`} className="truncate hover:text-accent">
                    {person.name}
                  </Link>
                  <span className="shrink-0 tabular-nums">
                    {lifespanLabel(person.ageAtDeath, person.ageEstimated)}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <TrendingUp className="size-5 text-accent" />
            <p className="mt-3 font-display text-lg font-semibold">Nombres repetidos</p>
            <div className="mt-2 space-y-1 text-xs text-muted">
              {repeatedNames.slice(0, 4).map(([name, count]) => (
                <div key={name} className="flex justify-between gap-2">
                  <span className="truncate">{name}</span>
                  <span className="shrink-0 tabular-nums">{count} personajes</span>
                </div>
              ))}
            </div>
          </div>
          <div className="card p-5">
            <BookOpen className="size-5 text-accent" />
            <p className="mt-3 font-display text-lg font-semibold">Cobertura</p>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              {stats.counts.people} personajes, {stats.counts.citations} citas,{" "}
              {stats.counts.marriages} matrimonios y {stats.counts.events} acontecimientos
              indexados. La base sigue creciendo.
            </p>
          </div>
        </div>

        <p className="mt-8 rounded-xl border border-line bg-surface/50 p-4 text-xs leading-relaxed text-muted">
          <strong className="text-fg">Sobre los datos:</strong> las medias y los récords se
          calculan solo con las edades que la Biblia declara explícitamente. Cuando el
          texto no dice la edad de un personaje, no la inventamos: aparece como «no
          revelada».
        </p>
      </section>
    </>
  );
}
