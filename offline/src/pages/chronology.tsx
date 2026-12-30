import Link from "next/link";
import { ArrowRight, CalendarClock } from "lucide-react";
import { eraLabel } from "@/lib/utils";
import { CitationList } from "../components/citation-list";
import { PageHeader, Tag } from "@/components/ui";
import {
  CHRONOLOGY_SYSTEMS,
  formatEventYear,
  isChronologySystem,
  type ChronologySystem,
} from "@/lib/chronology";
import { useBible } from "../lib/bible";
import { getEventsWithVerses } from "../lib/events";

const ERA_ORDER = ["antediluviano", "patriarcal", "exodo", "jueces", "reinos", "exilio", "nt"];
const ERA_DESCRIPTIONS: Record<string, string> = {
  antediluviano: "De la creación al diluvio: los patriarcas antediluvianos y las primeras generaciones.",
  patriarcal: "De la dispersión de Babel al establecimiento de Israel en Egipto.",
  exodo: "La liberación de Egipto, el pacto del Sinaí y la peregrinación por el desierto.",
  jueces: "La conquista de Canaán y los ciclos de fidelidad e idolatría antes de la monarquía.",
  reinos: "Saúl, David, Salomón, la división del reino y la caída de Samaria.",
  exilio: "La destrucción de Jerusalén, el cautiverio en Babilonia y el retorno.",
  nt: "El nacimiento de Jesús, su ministerio, muerte y resurrección, y el nacimiento de la iglesia.",
};

const RELATED_PERSON: Record<string, string> = {
  creacion: "adam",
  caida: "adam",
  "cain-abel": "cain",
  "enoc-transladado": "enoc",
  diluvio: "noe",
  babel: "nimrod",
  "llamado-abraham": "abram",
  "pacto-abraham": "abram",
  "sacrificio-isaac": "isaac",
  "jacob-israel": "jacob",
  "jose-egipto": "jose",
  exodo: "moises",
  sinai: "moises",
  conquista: "josue",
  "saul-rey": "saul",
  "david-rey": "david",
  "templo-salomon": "salomon",
  "reino-dividido": "roboam",
  "caida-jerusalen": "sedequias",
  retorno: "zorobabel",
  "nacimiento-jesus": "jesus",
  "bautismo-jesus": "juan-bautista",
  crucifixion: "jesus",
};

function scrollToEra(id: string) {
  const element = document.getElementById(id);
  if (element) element.scrollIntoView({ behavior: "smooth", block: "start" });
}

export function ChronologyPage({ query }: { query: URLSearchParams }) {
  const { bible } = useBible();
  const systemParam = query.get("sistema") ?? undefined;
  const system: ChronologySystem = isChronologySystem(systemParam) ? systemParam : "masoretica";
  const activeSystem = CHRONOLOGY_SYSTEMS.find((item) => item.id === system)!;
  const events = getEventsWithVerses(bible);
  const grouped = ERA_ORDER.map((era) => ({
    era,
    label: eraLabel(era),
    description: ERA_DESCRIPTIONS[era],
    events: events.filter((event) => event.era === era),
  })).filter((group) => group.events.length > 0);

  return (
    <>
      <PageHeader
        eyebrow="Historia sagrada"
        title="Línea de tiempo bíblica"
        description="Veintiséis hitos que estructuran el relato de la Escritura, desde la creación hasta Pentecostés. Cada acontecimiento enlaza a sus protagonistas y muestra el texto bíblico. Elige una escuela cronológica para comparar las fechas."
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
              Sistema cronológico
            </p>
            <div className="flex flex-wrap gap-1.5">
              {CHRONOLOGY_SYSTEMS.map((item) => (
                <Link
                  key={item.id}
                  href={item.id === "masoretica" ? "/cronologia" : `/cronologia?sistema=${item.id}`}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    item.id === system
                      ? "border-accent bg-accent text-white"
                      : "border-line bg-surface text-muted hover:border-accent/40 hover:text-accent"
                  }`}
                >
                  {item.label}
                  <span className="ml-1.5 hidden opacity-70 sm:inline">· {item.short}</span>
                </Link>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-accent/20 bg-accent-soft/30 px-4 py-3">
            <p className="text-sm font-medium">{activeSystem.description}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{activeSystem.note}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {grouped.map((group) => (
              <button
                key={group.era}
                type="button"
                onClick={() => scrollToEra(group.era)}
                className="chip hover:border-accent/40 hover:text-accent"
              >
                {group.label}
              </button>
            ))}
          </div>
        </div>
      </PageHeader>

      <section className="container-page py-10">
        <div className="space-y-14">
          {grouped.map((group) => (
            <div key={group.era} id={group.era} className="scroll-mt-24">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line/70 pb-3">
                <div>
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
                    <CalendarClock className="size-4" />
                    {group.label}
                  </p>
                  <p className="mt-1 max-w-2xl text-sm text-muted">{group.description}</p>
                </div>
                <span className="text-xs text-muted">{group.events.length} hitos</span>
              </div>

              <ol className="mt-6 space-y-3">
                {group.events.map((event, index) => {
                  const personId = RELATED_PERSON[event.id];
                  return (
                    <li
                      key={event.id}
                      className="relative grid grid-cols-1 gap-3 md:grid-cols-[9rem_1fr]"
                    >
                      <div className="min-w-0 md:pt-4 md:text-right">
                        <p className="text-xs font-bold uppercase tracking-[0.14em] text-accent">
                          {formatEventYear(event, system)}
                        </p>
                      </div>
                      <div className="relative min-w-0 border-l border-line pb-6 pl-5 md:pl-7">
                        <span className="absolute -left-[5px] top-6 size-2.5 rounded-full border-2 border-bg bg-accent" />
                        <div className="card p-4 transition hover:border-accent/30 md:p-5">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <h3 className="font-display text-lg font-semibold md:text-xl">
                              {event.title}
                            </h3>
                            <Tag>
                              <span className="capitalize">{event.category}</span>
                            </Tag>
                          </div>
                          {event.description && (
                            <p className="mt-2 text-sm leading-relaxed text-muted">
                              {event.description}
                            </p>
                          )}

                          {event.book && (
                            <div className="mt-3">
                              <CitationList
                                compact
                                showAttribution={index === 0 && group.era === "antediluviano"}
                                citations={[
                                  {
                                    id: index + 1,
                                    book: event.book,
                                    chapter: event.chapter ?? 1,
                                    verseStart: event.verseStart ?? 1,
                                    verseEnd: event.verseEnd ?? null,
                                    note: null,
                                    verses: event.verses,
                                  },
                                ]}
                              />
                            </div>
                          )}

                          {personId && (
                            <Link
                              href={`/persona/${personId}`}
                              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-accent"
                            >
                              Ver protagonista
                              <ArrowRight className="size-3.5" />
                            </Link>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>

        <p className="mt-10 rounded-xl border border-line bg-surface/50 p-4 text-xs leading-relaxed text-muted">
          <strong className="text-fg">Nota cronológica ({activeSystem.label}):</strong>{" "}
          {activeSystem.note} Los años «AM» de la era patriarcal se calculan a partir de las
          edades que da Génesis. Las fechas de la era monárquica y del Nuevo Testamento son
          aproximaciones históricas y pueden variar según la escuela cronológica. Toledot las
          ofrece como referencia, no como dogma. El texto bíblico citado pertenece a la
          Reina-Valera 1960 (RVR1960), © 1960 Sociedades Bíblicas en América Latina; renovado
          © 1988 Sociedades Bíblicas Unidas. Uso privado y personal.
        </p>
      </section>
    </>
  );
}
