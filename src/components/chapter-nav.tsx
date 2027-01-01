import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type ChapterNavTarget = {
  name: string;
  href: string;
};

/** Navegación entre capítulos anterior y siguiente del lector bíblico. */
export function ChapterNav({
  previous,
  next,
  compact = false,
}: {
  previous: ChapterNavTarget | null;
  next: ChapterNavTarget | null;
  /** Variante reducida para acompañar la insignia de versión en móvil. */
  compact?: boolean;
}) {
  const itemClass = compact
    ? "inline-flex min-w-0 flex-1 items-center gap-1.5 rounded-lg px-2 py-1.5"
    : "inline-flex min-w-0 items-center gap-2 rounded-xl px-3 py-2";
  const labelClass = compact
    ? "block text-[9px] font-semibold uppercase tracking-[0.1em] text-muted"
    : "block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted";
  const nameClass = compact
    ? "block truncate text-[11px] font-semibold"
    : "block truncate text-xs font-semibold";

  return (
    <nav
      aria-label="Navegación entre capítulos"
      className={
        compact
          ? "flex min-w-0 items-center justify-between gap-1.5"
          : "flex flex-wrap items-center justify-between gap-2"
      }
    >
      {previous ? (
        <Link
          href={previous.href}
          aria-label={`Capítulo anterior: ${previous.name}`}
          className={`${itemClass} border border-line bg-surface text-left transition hover:border-accent/45 hover:text-accent`}
        >
          <ChevronLeft className="size-4 shrink-0" />
          <span className="min-w-0">
            <span className={labelClass}>Anterior</span>
            <span className={nameClass}>{previous.name}</span>
          </span>
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={`${itemClass} border border-line/60 text-muted/50`}
        >
          <ChevronLeft className="size-4 shrink-0" />
          {compact ? (
            <span className="truncate text-[11px]">Principio</span>
          ) : (
            <span className="text-xs">Principio de la Biblia</span>
          )}
        </span>
      )}

      {next ? (
        <Link
          href={next.href}
          aria-label={`Capítulo siguiente: ${next.name}`}
          className={`${itemClass} border border-line bg-surface text-right transition hover:border-accent/45 hover:text-accent`}
        >
          <span className="min-w-0">
            <span className={labelClass}>Siguiente</span>
            <span className={nameClass}>{next.name}</span>
          </span>
          <ChevronRight className="size-4 shrink-0" />
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className={`${itemClass} justify-end border border-line/60 text-muted/50`}
        >
          {compact ? (
            <span className="truncate text-[11px]">Fin</span>
          ) : (
            <span className="text-xs">Fin de la Biblia</span>
          )}
          <ChevronRight className="size-4 shrink-0" />
        </span>
      )}
    </nav>
  );
}
