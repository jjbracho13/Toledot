import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ArrowLeft, CheckCircle2, Circle, Compass } from "lucide-react";
import { db, planProgress } from "@/db";
import { getGraph, getVersesForRanges, pickVersesForRange } from "@/lib/queries";
import { getSessionUser } from "@/lib/auth";
import { studyPlanById, studyPlans } from "@/data/study-plans";
import { togglePlanStepAction } from "@/lib/actions";
import { CitationList } from "@/components/citation-list";
import { Breadcrumbs, PageHeader, PersonAvatar, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const plan = studyPlanById.get(slug);
  if (!plan) return { title: "Plan no encontrado" };
  return { title: plan.name, description: plan.description };
}

export default async function PlanPage({ params }: Props) {
  const { slug } = await params;
  const plan = studyPlanById.get(slug);
  if (!plan) notFound();

  const user = await getSessionUser();
  const [graph, progressRows, allVerses] = await Promise.all([
    getGraph(),
    user
      ? db
          .select()
          .from(planProgress)
          .where(and(eq(planProgress.userId, user.id), eq(planProgress.planId, plan.id)))
      : Promise.resolve([]),
    getVersesForRanges(plan.steps.flatMap((step) => step.citations)),
  ]);
  const completed = new Set(progressRows.map((row) => row.stepIndex));
  const percent = Math.round((completed.size / plan.steps.length) * 100);
  const otherPlans = studyPlans.filter((item) => item.id !== plan.id);

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { href: "/planes", label: "Planes de estudio" },
              { label: plan.name },
            ]}
          />
        </div>
      </div>

      <PageHeader eyebrow={`${plan.subtitle} · ${plan.days} días`} title={plan.name} description={plan.description}>
        <div className="flex flex-wrap items-center gap-3">
          <Tag tone="accent">Nivel {plan.level}</Tag>
          <Tag>{plan.accent}</Tag>
          {user ? (
            <span className="text-sm text-muted">
              Tu progreso: <strong className="text-fg">{completed.size}</strong> de{" "}
              {plan.steps.length} pasos ({percent}%)
            </span>
          ) : (
            <Link href={`/entrar?next=/planes/${plan.id}`} className="text-sm font-semibold text-accent hover:underline">
              Inicia sesión para marcar tu progreso
            </Link>
          )}
        </div>
        <div className="mt-3 h-2 max-w-xl overflow-hidden rounded-full bg-surface-2">
          <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${percent}%` }} />
        </div>
      </PageHeader>

      <section className="container-page grid gap-8 py-10 lg:grid-cols-[1fr_18rem]">
        <ol className="min-w-0 space-y-4">
          {plan.steps.map((step, index) => {
            const isDone = completed.has(index);
            const citations = step.citations.map((citation, citationIndex) => ({
              id: citationIndex + 1,
              personId: "",
              book: citation.book,
              chapter: citation.chapter,
              verseStart: citation.verseStart,
              verseEnd: citation.verseEnd ?? null,
              note: null,
              sortOrder: citationIndex,
              verses: pickVersesForRange(allVerses, {
                book: citation.book,
                chapter: citation.chapter,
                verseStart: citation.verseStart,
                verseEnd: citation.verseEnd,
              }),
            }));
            return (
              <li key={index} id={`dia-${index + 1}`} className="card scroll-mt-24 p-5 md:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
                      Día {index + 1} · {step.focus}
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold">{step.title}</h2>
                  </div>
                  {user && (
                    <form action={togglePlanStepAction.bind(null, plan.id, index)}>
                      <button
                        type="submit"
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                          isDone
                            ? "border-accent/40 bg-accent-soft text-accent"
                            : "border-line bg-surface text-muted hover:border-accent/40 hover:text-accent"
                        }`}
                      >
                        {isDone ? <CheckCircle2 className="size-4" /> : <Circle className="size-4" />}
                        {isDone ? "Completado" : "Marcar como leído"}
                      </button>
                    </form>
                  )}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-fg/90">{step.description}</p>

                <div className="mt-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                    Personajes del día
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {step.people.map((personId) => {
                      const person = graph.byId.get(personId);
                      if (!person) return null;
                      return (
                        <Link
                          key={personId}
                          href={`/persona/${person.id}`}
                          className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/70 py-1 pl-1 pr-2.5 text-xs font-medium transition hover:border-accent/40 hover:text-accent"
                        >
                          <PersonAvatar name={person.name} gender={person.gender} size="sm" />
                          {person.name}
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                    Lecturas
                  </p>
                  <div className="mt-2">
                    <CitationList citations={citations} compact />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              <Compass className="size-4 text-accent" />
              Días del plan
            </h2>
            <ol className="mt-3 space-y-1.5">
              {plan.steps.map((step, index) => (
                <li key={index}>
                  <a
                    href={`#dia-${index + 1}`}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition hover:bg-accent-soft/40"
                  >
                    {completed.has(index) ? (
                      <CheckCircle2 className="size-4 shrink-0 text-accent" />
                    ) : (
                      <span className="grid size-4 shrink-0 place-items-center rounded-full border border-line text-[9px] font-semibold text-muted">
                        {index + 1}
                      </span>
                    )}
                    <span className="min-w-0 truncate">{step.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </div>

          <div className="card p-5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
              Otros planes
            </h2>
            <ul className="mt-3 space-y-2">
              {otherPlans.map((other) => (
                <li key={other.id}>
                  <Link
                    href={`/planes/${other.id}`}
                    className="group block rounded-lg border border-line/70 px-3 py-2 transition hover:border-accent/40 hover:bg-accent-soft/30"
                  >
                    <span className="block text-sm font-medium group-hover:text-accent">
                      {other.name}
                    </span>
                    <span className="block text-[11px] text-muted">{other.subtitle}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href="/planes"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline"
            >
              <ArrowLeft className="size-3.5" />
              Volver a todos los planes
            </Link>
          </div>
        </aside>
      </section>
    </>
  );
}
