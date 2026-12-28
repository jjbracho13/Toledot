import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import type { Person } from "@/db";
import { lifespanLabel } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { PersonAvatar, Tag } from "./ui";

export function PersonCard({
  person,
  subtitle,
  compact = false,
  className,
}: {
  person: Person;
  subtitle?: string | null;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={`/persona/${person.id}`}
      className={cn(
        "group card flex min-w-0 items-start gap-2.5 p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg hover:shadow-accent/5",
        className,
      )}
    >
      <PersonAvatar name={person.name} gender={person.gender} size={compact ? "sm" : "md"} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate font-display text-[15px] font-semibold leading-snug group-hover:text-accent">
              {person.name}
              {person.messiahLine && (
                <Star className="size-3 shrink-0 fill-accent/20 text-accent" aria-label="Línea mesiánica" />
              )}
            </p>
            <p className="mt-0.5 truncate text-[11px] leading-snug text-muted">
              {subtitle ?? person.title ?? "Personaje bíblico"}
            </p>
          </div>
          <ArrowUpRight className="size-3.5 shrink-0 text-muted/50 transition group-hover:text-accent" />
        </div>

        {!compact && (
          <div className="mt-2 flex flex-wrap items-center gap-1">
            {person.ageAtDeath != null && (
              <Tag tone="accent" className="px-2 py-0.5 text-[10px]">
                {lifespanLabel(person.ageAtDeath, person.ageEstimated)}
              </Tag>
            )}
            {person.tribe && (
              <Tag className="px-2 py-0.5 text-[10px]">{person.tribe}</Tag>
            )}
            {person.testament === "NT" && (
              <Tag tone="brick" className="px-2 py-0.5 text-[10px]">
                Nuevo Testamento
              </Tag>
            )}
            {person.birthYear != null && (
              <Tag className="px-2 py-0.5 text-[10px]">
                n. {person.birthYear.toLocaleString("es-ES")} AM
              </Tag>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}

export function PersonRow({
  person,
  relation,
}: {
  person: Person;
  relation?: string;
}) {
  return (
    <Link
      href={`/persona/${person.id}`}
      className="group flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-surface-2"
    >
      <PersonAvatar name={person.name} gender={person.gender} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium group-hover:text-accent">
          {person.name}
        </span>
        <span className="block truncate text-[11px] text-muted">
          {relation ?? person.title ?? "Personaje bíblico"}
        </span>
      </span>
      {person.ageAtDeath != null && (
        <span className="shrink-0 text-[11px] tabular-nums text-muted">
          {person.ageAtDeath} años
        </span>
      )}
    </Link>
  );
}
