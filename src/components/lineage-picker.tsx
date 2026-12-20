"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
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

  function toggle(id: string) {
    setChosen((current) => {
      if (current.includes(id)) {
        return current.length > 1 ? current.filter((item) => item !== id) : current;
      }
      if (current.length >= 4) return [...current.slice(1), id];
      return [...current, id];
    });
  }

  function apply() {
    router.push(`/genealogias?l=${chosen.join(",")}`);
  }

  return (
    <div className="card p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
        Elige de 1 a 4 genealogías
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
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:brightness-110"
      >
        Comparar genealogías
      </button>
    </div>
  );
}
