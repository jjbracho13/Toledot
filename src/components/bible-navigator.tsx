import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { BibleBook } from "@/data/bible";

const GROUPS: { testament: "AT" | "NT"; title: string }[] = [
  { testament: "AT", title: "Antiguo Testamento" },
  { testament: "NT", title: "Nuevo Testamento" },
];

/** Árbol de libros y capítulos para moverse por toda la Biblia sin salir de la app. */
export function BibleNavigator({
  books,
  currentBookSlug,
  currentChapter,
}: {
  books: BibleBook[];
  currentBookSlug?: string;
  currentChapter?: number;
}) {
  return (
    <nav aria-label="Libros de la Biblia" className="space-y-5">
      {GROUPS.map((group) => {
        const groupBooks = books.filter((book) => book.testament === group.testament);
        return (
          <div key={group.testament}>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
              {group.title}
            </p>
            <div className="mt-2 space-y-0.5">
              {groupBooks.map((book) => {
                const isCurrent = book.slug === currentBookSlug;
                return (
                  <details key={book.slug} open={isCurrent} className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm transition hover:bg-surface-2 [&::-webkit-details-marker]:hidden">
                      <ChevronRight
                        className={`size-3.5 shrink-0 text-muted/60 transition group-open:rotate-90 ${
                          isCurrent ? "text-accent" : ""
                        }`}
                      />
                      <span
                        className={`min-w-0 flex-1 truncate ${
                          isCurrent ? "font-semibold text-accent" : "text-fg"
                        }`}
                      >
                        {book.name}
                      </span>
                      <span className="shrink-0 text-[10px] tabular-nums text-muted/70">
                        {book.chapters.length}
                      </span>
                    </summary>
                    <div className="mb-2 ml-5 mt-1 grid grid-cols-6 gap-1">
                      {book.chapters.map((_, index) => {
                        const chapter = index + 1;
                        const active = isCurrent && chapter === currentChapter;
                        return (
                          <Link
                            key={chapter}
                            href={`/biblia/${book.slug}/${chapter}`}
                            aria-current={active ? "page" : undefined}
                            aria-label={`${book.name} ${chapter}`}
                            className={`grid h-7 place-items-center rounded-md text-[11px] font-semibold tabular-nums transition ${
                              active
                                ? "bg-accent text-white"
                                : "bg-surface-2/70 text-muted hover:bg-accent-soft hover:text-accent"
                            }`}
                          >
                            {chapter}
                          </Link>
                        );
                      })}
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
