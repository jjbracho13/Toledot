import Link from "next/link";
import { ArrowUp, CornerDownRight } from "lucide-react";
import type { Person } from "@/db";
import type { DescendantNode } from "@/lib/queries";
import { formatYear, lifespanLabel } from "@/lib/utils";
import { PersonAvatar } from "./ui";

const LEVEL_LABELS = ["Padres", "Abuelos", "Bisabuelos", "Tatarabuelos", "5.ª generación"];

export function AncestorLadder({ levels }: { levels: Person[][] }) {
  if (levels.length === 0) {
    return (
      <p className="text-sm text-muted">
        No se registran antepasados para este personaje en la Escritura.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {levels.map((level, index) => (
        <div key={index} className="relative">
          <div className="mb-1.5 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
            <ArrowUp className="size-3 text-accent" />
            {LEVEL_LABELS[index] ?? `${index + 1}ª generación`}
          </div>
          <div className="flex flex-wrap gap-2">
            {level.map((person) => (
              <Link
                key={person.id}
                href={`/persona/${person.id}`}
                className="group flex items-center gap-2 rounded-xl border border-line bg-surface/70 px-2.5 py-1.5 transition hover:border-accent/40 hover:bg-accent-soft/40"
              >
                <PersonAvatar name={person.name} gender={person.gender} size="sm" />
                <span>
                  <span className="block text-sm font-medium leading-tight group-hover:text-accent">
                    {person.name}
                  </span>
                  <span className="block text-[10px] text-muted">
                    {person.birthYear != null ? `${formatYear(person.birthYear)}` : person.title ?? "—"}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DescendantOutline({ node }: { node: DescendantNode }) {
  return (
    <div>
      <DescendantRow node={node} isRoot />
    </div>
  );
}

function DescendantRow({ node, isRoot = false }: { node: DescendantNode; isRoot?: boolean }) {
  const visibleChildren = node.children.slice(0, 14);
  const hiddenChildren = node.children.length - visibleChildren.length;

  return (
    <div className={isRoot ? "" : "relative"}>
      <div className="flex items-center gap-2 py-1.5">
        {!isRoot && (
          <span className="absolute -left-4 top-1/2 h-px w-4 bg-line" aria-hidden />
        )}
        <PersonAvatar name={node.person.name} gender={node.person.gender} size="sm" />
        <div className="min-w-0">
          <Link
            href={`/persona/${node.person.id}`}
            className="block truncate text-sm font-medium hover:text-accent"
          >
            {node.person.name}
          </Link>
          <span className="block truncate text-[10px] text-muted">
            {node.person.ageAtDeath != null
              ? lifespanLabel(node.person.ageAtDeath, node.person.ageEstimated)
              : node.person.title ?? "—"}
          </span>
        </div>
      </div>

      {visibleChildren.length > 0 && (
        <div className="ml-4 border-l border-line/80 pl-4">
          {visibleChildren.map((child) => (
            <DescendantRow key={child.person.id} node={child} />
          ))}
          {hiddenChildren > 0 && (
            <p className="py-1.5 pl-1 text-[11px] text-muted">
              + {hiddenChildren} descendientes más…
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function LineageChain({
  people,
  direction = "down",
}: {
  people: Person[];
  direction?: "up" | "down";
}) {
  if (people.length === 0) return null;
  const ordered = direction === "up" ? [...people].reverse() : people;

  return (
    <ol className="relative space-y-0">
      {ordered.map((person, index) => {
        const isLast = index === ordered.length - 1;
        return (
          <li key={person.id} className="relative flex gap-4 pb-4">
            <div className="relative flex w-8 shrink-0 justify-center">
              <span className="z-10 grid size-8 place-items-center rounded-full border border-accent/30 bg-accent-soft text-xs font-bold text-accent">
                {index + 1}
              </span>
              {!isLast && (
                <span className="absolute top-8 h-[calc(100%-1rem)] w-px bg-line" aria-hidden />
              )}
            </div>
            <Link
              href={`/persona/${person.id}`}
              className="group card flex flex-1 flex-wrap items-center gap-3 p-3.5 transition hover:border-accent/40 hover:bg-accent-soft/20"
            >
              <PersonAvatar name={person.name} gender={person.gender} size="md" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-1.5 font-display text-base font-semibold group-hover:text-accent">
                  {person.name}
                  {person.messiahLine && (
                    <span className="rounded-full bg-accent/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-accent">
                      Mesiánica
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-muted">
                  {person.title ?? "Personaje bíblico"}
                  {person.tribe ? ` · ${person.tribe}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-right text-[11px] text-muted">
                <div>
                  <p className="font-semibold text-fg">
                    {person.ageAtDeath != null
                      ? lifespanLabel(person.ageAtDeath, person.ageEstimated)
                      : "Edad no revelada"}
                  </p>
                  <p>
                    {person.birthYear != null
                      ? `${formatYear(person.birthYear)}`
                      : person.testament === "NT"
                        ? "Siglo I"
                        : "Fecha no revelada"}
                  </p>
                </div>
                <CornerDownRight className="size-4 text-line" />
              </div>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
