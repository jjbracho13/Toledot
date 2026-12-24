"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import type { Lineage } from "@/data/lineages";

export function LineagePicker({
  lineages,
  selected,
}: {
  lineages: Pick<Lineage, "id" | "shortName" | "name">[];
  selected: string[];
}) {
  const router = useRouter();
  const [chosen, setChosen] = useState<string[]>(selected);
  const [pending, startTransition] = useTransition();

  // Mantiene la selección local sincronizada cuando la URL cambia (atrás/adelante).
  useEffect(() => {
    setChosen(selected);
  }, [selected]);

  function navigate(next: string[]) {
    setChosen(next);
    const query = next.length > 0 ? `?l=${encodeURIComponent(next.join(","))}` : "";
    startTransition(() => {
      router.push(`/genealogias${query}`, { scroll: false });
    });
  }

  function toggle(id: string) {
    const next = chosen.includes(id)
      ? chosen.length > 1
        ? chosen.filter((item) => item !== id)
        : chosen
      : chosen.length >= 4
        ? [...chosen.slice(1), id]
        : [...chosen, id];
    navigate(next);
  }

  function apply() {
    navigate(chosen);
  }

  return (
    <div className="card p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
        Elige de 1 a 4 genealogías
      </p>
      <p className="mt-1 text-xs text-muted">
        Pulsa una genealogía para añadirla o quitarla: la comparación se actualiza al instante.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {lineages.map((lineage) => {
          const active = chosen.includes(lineage.id);
          return (
            <button
              key={lineage.id}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(lineage.id)}
              title={lineage.name}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-surface text-muted hover:border-accent/50 hover:text-fg"
              }`}
            >
              {lineage.shortName}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={apply}
        disabled={pending}
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-70"
      >
        {pending ? "Actualizando…" : "Comparar genealogías"}
      </button>
    </div>
  );
}
