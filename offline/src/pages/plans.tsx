import Link from "next/link";
import { ArrowRight, BookOpenCheck, CheckCircle2, Clock3, GraduationCap } from "lucide-react";
import { studyPlans } from "@/data/study-plans";
import { Breadcrumbs, PageHeader, Tag } from "@/components/ui";
import { usePlanProgress } from "../lib/store";

export function PlansPage() {
  const { progress } = usePlanProgress();

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { label: "Planes de estudio" },
            ]}
          />
        </div>
      </div>

      <PageHeader
        eyebrow="Itinerarios de lectura"
        title="Planes de estudio"
        description="Recorridos guiados de siete días por los grandes tramos de la Escritura. Cada día propone lecturas, personajes y citas para meditar. Marca tu progreso: se guarda en tu teléfono."
      />

      <section className="container-page py-10">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {studyPlans.map((plan) => {
            const done = progress[plan.id]?.length ?? 0;
            const percent = Math.round((done / plan.steps.length) * 100);
            const peopleCount = new Set(plan.steps.flatMap((step) => step.people)).size;
            return (
              <Link
                key={plan.id}
                href={`/planes/${plan.id}`}
                className="group card flex flex-col p-6 transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg"
              >
                <div className="flex items-center justify-between gap-2">
                  <Tag tone="accent">
                    <GraduationCap className="size-3" />
                    Nivel {plan.level}
                  </Tag>
                  <span className="text-xs text-muted">{plan.days} días</span>
                </div>
                <h2 className="mt-3 font-display text-2xl font-semibold leading-tight group-hover:text-accent">
                  {plan.name}
                </h2>
                <p className="mt-0.5 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
                  {plan.subtitle}
                </p>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-muted">{plan.description}</p>

                <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock3 className="size-3.5" />
                    {plan.steps.length} pasos
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpenCheck className="size-3.5" />
                    {peopleCount} personajes
                  </span>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span>{done} de {plan.steps.length} completados</span>
                    <span className="font-semibold text-accent">{percent}%</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
                  {done > 0 ? "Continuar plan" : "Comenzar plan"}
                  <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
        <p className="mt-8 text-xs leading-relaxed text-muted">
          <CheckCircle2 className="mr-1 inline size-3.5 text-accent" />
          Los planes son orientativos: puedes adaptarlos a tu ritmo. El progreso se guarda en tu
          teléfono y se muestra en «Mi espacio», sin cuentas ni conexión.
        </p>
      </section>
    </>
  );
}
