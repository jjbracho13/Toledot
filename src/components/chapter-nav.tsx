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
}: {
  previous: ChapterNavTarget | null;
  next: ChapterNavTarget | null;
}) {
  return (
    <nav
      aria-label="Navegación entre capítulos"
      className="flex flex-wrap items-center justify-between gap-2"
    >
      {previous ? (
        <Link
          href={previous.href}
          aria-label={`Capítulo anterior: ${previous.name}`}
          className="inline-flex min-w-0 items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-left transition hover:border-accent/45 hover:text-accent"
        >
          <ChevronLeft className="size-4 shrink-0" />
          <span className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              Anterior
            </span>
            <span className="block truncate text-xs font-semibold">{previous.name}</span>
          </span>
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="inline-flex items-center gap-2 rounded-xl border border-line/60 px-3 py-2 text-xs text-muted/50"
        >
          <ChevronLeft className="size-4" />
          Principio de la Biblia
        </span>
      )}

      {next ? (
        <Link
          href={next.href}
          aria-label={`Capítulo siguiente: ${next.name}`}
          className="inline-flex min-w-0 items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-right transition hover:border-accent/45 hover:text-accent"
        >
          <span className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              Siguiente
            </span>
            <span className="block truncate text-xs font-semibold">{next.name}</span>
          </span>
          <ChevronRight className="size-4 shrink-0" />
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="inline-flex items-center gap-2 rounded-xl border border-line/60 px-3 py-2 text-xs text-muted/50"
        >
          Fin de la Biblia
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
