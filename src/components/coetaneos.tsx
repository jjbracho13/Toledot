import Link from "next/link";
import { UsersRound } from "lucide-react";
import type { Person } from "@/db";
import { formatYear } from "@/lib/utils";

export type Contemporary = {
  person: Person;
  start: number;
  end: number;
};

export function buildContemporaries(person: Person, rows: Person[]): Contemporary[] {
  const ownStart = person.birthYear;
  const ownEnd =
    person.deathYear ?? (person.birthYear != null && person.ageAtDeath != null ? person.birthYear + person.ageAtDeath : null);
  if (ownStart == null || ownEnd == null) return [];

  const result: Contemporary[] = [];
  for (const candidate of rows) {
    if (candidate.id === person.id) continue;
    let start = candidate.birthYear;
    let end =
      candidate.deathYear ??
      (candidate.birthYear != null && candidate.ageAtDeath != null
        ? candidate.birthYear + candidate.ageAtDeath
        : null);
    if (start == null && candidate.deathYear != null && candidate.ageAtDeath != null) {
      start = candidate.deathYear - candidate.ageAtDeath;
    }
    if (end == null && start != null && candidate.ageAtDeath != null) {
      end = start + candidate.ageAtDeath;
    }
    if (start == null || end == null) continue;
    if (start <= ownEnd && ownStart <= end) {
      result.push({ person: candidate, start, end });
    }
  }
  return result.sort((a, b) => a.start - b.start);
}

export function CoetaneosTimeline({
  person,
  contemporaries,
  max = 14,
}: {
  person: Person;
  contemporaries: Contemporary[];
  max?: number;
}) {
  const ownStart = person.birthYear;
  const ownEnd =
    person.deathYear ??
    (person.birthYear != null && person.ageAtDeath != null ? person.birthYear + person.ageAtDeath : null);

  if (ownStart == null || ownEnd == null) {
    return (
      <div className="card p-5 text-sm text-muted">
        La Escritura no da fechas de nacimiento y muerte suficientes para este personaje, así
        que no es posible trazar coetáneos con precisión.
      </div>
    );
  }

  const shown = contemporaries.slice(0, max);
  const all = [{ person, start: ownStart, end: ownEnd }, ...shown];
  const min = Math.min(...all.map((item) => item.start));
  const maxEnd = Math.max(...all.map((item) => item.end));
  const span = Math.max(1, maxEnd - min);

  const width = (start: number, end: number) =>
    `${Math.max(1.2, ((end - start) / span) * 100)}%`;
  const left = (start: number) => `${((start - min) / span) * 100}%`;

  return (
    <div className="card p-4 md:p-5">
      {contemporaries.length === 0 ? (
        <p className="text-sm text-muted">
          No hay otros personajes con fechas registradas que coincidan con su vida.
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="w-28 shrink-0 truncate font-semibold text-accent sm:w-40">
                {person.name}
              </span>
              <div className="relative h-5 flex-1 rounded bg-surface-2/70">
                <div
                  className="absolute inset-y-0 rounded bg-accent"
                  style={{ left: left(ownStart), width: width(ownStart, ownEnd) }}
                  title={`${formatYear(ownStart)} – ${formatYear(ownEnd)}`}
                />
              </div>
              <span className="hidden w-24 shrink-0 text-right text-[10px] tabular-nums text-muted sm:block">
                {ownStart}–{ownEnd} AM
              </span>
            </div>
            {shown.map(({ person: other, start, end }) => (
              <div key={other.id} className="flex items-center gap-2 text-xs">
                <Link
                  href={`/persona/${other.id}`}
                  className="w-28 shrink-0 truncate font-medium hover:text-accent sm:w-40"
                >
                  {other.name}
                </Link>
                <div className="relative h-5 flex-1 rounded bg-surface-2/70">
                  <div
                    className="absolute inset-y-0 rounded bg-brick/60"
                    style={{ left: left(start), width: width(start, end) }}
                    title={`${formatYear(start)} – ${formatYear(end)}`}
                  />
                </div>
                <span className="hidden w-24 shrink-0 text-right text-[10px] tabular-nums text-muted sm:block">
                  {start}–{end} AM
                </span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/70 pt-3 text-[10px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <UsersRound className="size-3.5" />
              {contemporaries.length} coetáneos con fechas registradas
            </span>
            <span>
              Escala: {formatYear(min)} – {formatYear(maxEnd)}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
