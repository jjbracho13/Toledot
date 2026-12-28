import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock3,
  Compass,
  GitBranch,
  MapPin,
  Network,
  NotebookPen,
  Route,
  ScrollText,
  Sparkles,
  Star,
  TrendingUp,
  Users,
  WifiOff,
} from "lucide-react";
import { PersonCard } from "@/components/person-card";
import { SectionHeading, Tag } from "@/components/ui";
import { formatCitation, formatYear, lifespanLabel } from "@/lib/utils";
import {
  events,
  graph,
  lineages,
  peopleRows,
  totalCitations,
} from "../lib/data";
import { useBible } from "../lib/bible";
import { HeroSearch, TreeMark } from "../components/shell";

const FEATURED = ["matusalen", "noe", "abram", "david", "rut", "jesus"];
const HOME_LINEAGES = ["adan-a-noe", "sem-a-abraham", "juda-a-david", "david-a-jesus", "lucas-3", "levi-a-aaron"];

export function HomePage() {
  const { bible } = useBible();
  const featured = FEATURED.map((id) => graph.byId.get(id)).filter((person) => person !== undefined);
  const homeLineages = HOME_LINEAGES.map((id) => lineages.find((lineage) => lineage.id === id)).filter(
    (lineage) => lineage !== undefined,
  );
  const oldest = [...peopleRows]
    .filter((person) => person.ageAtDeath != null)
    .sort((a, b) => (b.ageAtDeath ?? 0) - (a.ageAtDeath ?? 0))
    .slice(0, 6);
  const previewEvents = events.slice(0, 7);
  const methuselah = graph.byId.get("matusalen");
  const totalVerses = bible?.totalVerses ?? 0;
  const totalBooks = bible?.books.length ?? 66;

  const stats = [
    { label: "Personajes", value: peopleRows.length, icon: <Users className="size-4" /> },
    { label: "Citas bíblicas", value: totalCitations, icon: <BookOpen className="size-4" /> },
    { label: "Años (récord)", value: 969, icon: <Star className="size-4" /> },
    { label: "Hitos", value: events.length, icon: <Clock3 className="size-4" /> },
  ];

  const shortcuts = [
    {
      href: "/biblia",
      title: "Biblia completa",
      description: "66 libros y 31 092 versículos para leer y buscar sin conexión.",
      icon: <BookOpen className="size-5" />,
    },
    {
      href: "/personajes",
      title: "Personajes",
      description: "Fichas con familia, edades, linajes, lugares y citas.",
      icon: <Users className="size-5" />,
    },
    {
      href: "/arbol",
      title: "Árbol unificado",
      description: "Toda la red familiar por generaciones y rutas entre personajes.",
      icon: <Network className="size-5" />,
    },
    {
      href: "/parentesco",
      title: "Parentesco",
      description: "Descubre cómo se relacionan dos personajes paso a paso.",
      icon: <Route className="size-5" />,
    },
    {
      href: "/cronologia",
      title: "Cronología",
      description: "26 hitos de la creación a la iglesia con cuatro sistemas.",
      icon: <Clock3 className="size-5" />,
    },
    {
      href: "/lugares",
      title: "Lugares",
      description: "37 escenarios bíblicos en un mapa esquemático interactivo.",
      icon: <MapPin className="size-5" />,
    },
    {
      href: "/planes",
      title: "Planes de estudio",
      description: "Tres recorridos de siete días con progreso guardado.",
      icon: <Compass className="size-5" />,
    },
    {
      href: "/mi-espacio",
      title: "Mi espacio",
      description: "Favoritos, notas, colecciones y respaldo, todo en tu teléfono.",
      icon: <NotebookPen className="size-5" />,
    },
  ];

  return (
    <>
      <section className="relative overflow-hidden">
        <div className="container-page grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-[1.15fr_0.85fr] lg:py-18">
          <div className="animate-rise">
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
              <ScrollText className="size-4" />
              Desde Adán hasta Jesús
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-[1.08] tracking-tight text-balance sm:text-4xl lg:text-5xl">
              Toda la genealogía de la Biblia,{" "}
              <span className="text-accent">en tu teléfono.</span>
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted md:text-base">
              Explora {peopleRows.length} personajes, sus padres, hijos, cónyuges y descendencia.
              Consulta edades, años de vida, linajes completos, la Biblia entera y cada cita que
              respalda cada dato. <strong className="font-semibold text-fg">Sin conexión y sin computadora.</strong>
            </p>

            <div className="mt-6 max-w-xl">
              <HeroSearch />
            </div>

            <dl className="mt-7 grid max-w-xl grid-cols-2 gap-2.5 sm:grid-cols-4">
              {stats.map((item) => (
                <div key={item.label} className="rounded-xl border border-line/80 bg-surface/50 px-3 py-2.5">
                  <dt className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                    <span className="text-accent/80">{item.icon}</span>
                    {item.label}
                  </dt>
                  <dd className="mt-0.5 font-display text-xl font-semibold tabular-nums">
                    {item.value.toLocaleString("es-ES")}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-xl border border-emerald-700/20 bg-emerald-700/5 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-200">
              <WifiOff className="size-4 shrink-0" />
              <span>
                <strong className="font-semibold">Edición offline instalada en tu teléfono:</strong>{" "}
                {totalBooks} libros, {totalVerses.toLocaleString("es-ES")} versículos, {peopleRows.length} personajes y {events.length} hitos incluidos en la app.
              </span>
            </div>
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
                      <p className="font-display text-2xl font-semibold">{methuselah.name}</p>
                      <p className="mt-1 text-sm text-muted">{methuselah.title}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-4xl font-semibold leading-none text-accent">
                        {methuselah.ageAtDeath}
                      </p>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                        años de vida
                      </p>
                    </div>
                  </div>

                  <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-muted">
                    {methuselah.description}
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-line/70 bg-surface-2/50 p-2.5">
                      <p className="text-[10px] uppercase tracking-wider text-muted">Padre</p>
                      <Link
                        href={`/persona/${graph.byId.get(methuselah.fatherId ?? "")?.id ?? "enoc"}`}
                        className="mt-0.5 block font-medium hover:text-accent"
                      >
                        {graph.byId.get(methuselah.fatherId ?? "")?.name ?? "Enoc"}
                      </Link>
                    </div>
                    <div className="rounded-lg border border-line/70 bg-surface-2/50 p-2.5">
                      <p className="text-[10px] uppercase tracking-wider text-muted">Hijo</p>
                      <Link
                        href={`/persona/${(graph.childrenOf.get(methuselah.id) ?? [])[0]?.id ?? "lamec"}`}
                        className="mt-0.5 block font-medium hover:text-accent"
                      >
                        {(graph.childrenOf.get(methuselah.id) ?? [])[0]?.name ?? "Lamec"}
                      </Link>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <p className="text-xs text-muted">
                      Nació el año {formatYear(methuselah.birthYear)}
                    </p>
                    <Link
                      href={`/persona/${methuselah.id}`}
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

      <section className="container-page py-12 md:py-16">
        <SectionHeading
          eyebrow="Tu guía de estudio"
          title="Todo lo que necesitas, sin salir de la app"
          description="Cada sección está disponible al instante, aunque no tengas señal ni Wi-Fi."
        />
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group card flex flex-col p-5 transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg"
            >
              <span className="grid size-10 place-items-center rounded-xl border border-accent/20 bg-accent-soft text-accent">
                {item.icon}
              </span>
              <h3 className="mt-3 font-display text-lg font-semibold group-hover:text-accent">{item.title}</h3>
              <p className="mt-1 flex-1 text-sm leading-relaxed text-muted">{item.description}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent">
                Abrir <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-line/70 bg-surface/40">
        <div className="container-page py-12 md:py-16">
          <SectionHeading
            eyebrow="Directorio"
            title="Personajes que marcaron la historia"
            description="Fichas completas con familia, edad, generación, linaje y todas las referencias bíblicas."
            action={
              <Link href="/personajes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
                Ver los {peopleRows.length} personajes
                <ArrowRight className="size-4" />
              </Link>
            }
          />
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((person) => (
              <PersonCard key={person.id} person={person} />
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-12 md:py-16">
        <SectionHeading
          eyebrow="Genealogías"
          title="Los grandes linajes de la Escritura"
          description="Sigue la cadena completa, generación por generación, desde el primer hombre hasta el Mesías."
          action={
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/arbol" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
                Árbol unificado <Network className="size-4" />
              </Link>
              <Link href="/linajes" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
                Todos los linajes <ArrowRight className="size-4" />
              </Link>
            </div>
          }
        />
        <div className="mt-6 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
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
              <h3 className="mt-3 font-display text-xl font-semibold group-hover:text-accent">{lineage.shortName}</h3>
              <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-muted">{lineage.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-xs text-muted">
                <span>{lineage.people.length} eslabones</span>
                <span className="inline-flex items-center gap-1 font-semibold text-accent">
                  Explorar <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-line/70 bg-surface/40">
        <div className="container-page grid grid-cols-1 gap-8 py-12 md:py-16 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="min-w-0">
            <SectionHeading
              eyebrow="Récords bíblicos"
              title="Las vidas más longevas"
              description="Edades tal como las declara el texto bíblico. Matusalén encabeza la lista con 969 años."
              action={
                <Link href="/estadisticas" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
                  Estadísticas <TrendingUp className="size-4" />
                </Link>
              }
            />
            <div className="card mt-5 divide-y divide-line/70 overflow-hidden">
              {oldest.map((person, index) => (
                <Link
                  key={person.id}
                  href={`/persona/${person.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition hover:bg-surface-2/60"
                >
                  <span className="w-5 text-center font-display text-sm font-semibold text-muted">{index + 1}</span>
                  <span className="flex size-8 items-center justify-center rounded-full border border-accent/25 bg-accent-soft text-xs font-bold text-accent">
                    {person.name.charAt(0)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{person.name}</span>
                    <span className="block truncate text-[11px] text-muted">{person.title ?? "Personaje bíblico"}</span>
                  </span>
                  <span className="font-display text-lg font-semibold tabular-nums text-accent">{person.ageAtDeath}</span>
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
                <Link href="/cronologia" className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline">
                  Ver línea de tiempo <Clock3 className="size-4" />
                </Link>
              }
            />
            <div className="card mt-5 p-5">
              <ol className="relative space-y-4 border-l border-line pl-5">
                {previewEvents.map((event) => (
                  <li key={event.id} className="relative">
                    <span className="absolute -left-[1.4rem] top-1.5 size-2 rounded-full bg-accent" />
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">{event.yearLabel}</p>
                    <p className="mt-0.5 font-display text-base font-semibold">{event.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted">{event.description}</p>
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

      <section className="container-page py-12 md:py-16">
        <div className="card relative overflow-hidden p-6 md:p-10">
          <div className="absolute -right-16 -top-16 size-64 rounded-full bg-accent/10 blur-3xl" aria-hidden />
          <div className="relative grid items-center gap-6 md:grid-cols-[1.35fr_0.65fr]">
            <div>
              <p className="ornament">Tu espacio de estudio</p>
              <h2 className="mt-3 font-display text-xl font-semibold md:text-2xl">
                Guarda personajes, escribe notas y vuelve a tus hallazgos.
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted md:text-base">
                Marca tus favoritos, anota observaciones en cada ficha, organiza colecciones y
                sigue tu progreso en los planes. Todo se guarda únicamente en tu teléfono, sin
                cuentas ni servidores.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {["Favoritos", "Notas privadas", "Colecciones", "Progreso de planes"].map((item) => (
                  <span key={item} className="chip">
                    <Sparkles className="size-3 text-accent" />
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-2.5">
              <Link
                href="/mi-espacio"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110"
              >
                <NotebookPen className="size-4" />
                Abrir mi espacio
              </Link>
              <Link
                href="/biblia"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 py-3 text-sm font-semibold transition hover:border-accent/40 hover:text-accent"
              >
                <BookOpen className="size-4" />
                Leer la Biblia
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page pb-14">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="card p-5">
            <TreeMark className="size-5 text-accent" />
            <p className="mt-3 font-display text-lg font-semibold">Datos honestos</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Cuando la Biblia no revela una edad o una fecha, lo indicamos con «No revelado» en
              lugar de inventarlo. Las edades deducidas se marcan con «≈».
            </p>
          </div>
          <div className="card p-5">
            <BookOpen className="size-5 text-accent" />
            <p className="mt-3 font-display text-lg font-semibold">Citas verificadas</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Cada ficha enlaza al pasaje exacto del texto bíblico incluido en la app.{" "}
              {totalCitations} referencias indexadas.
            </p>
          </div>
          <div className="card p-5">
            <WifiOff className="size-5 text-accent" />
            <p className="mt-3 font-display text-lg font-semibold">Siempre disponible</p>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              La aplicación no necesita conexión ni una computadora encendida: la Biblia, los
              personajes, los lugares y tus notas viven en tu teléfono.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
