import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { getBibleBooks, type BibleBook } from "@/data/bible";
import {
  BIBLE_ATTRIBUTION,
  BIBLE_LICENSE_URL,
  BIBLE_NAME,
  BIBLE_VERSION,
} from "@/lib/bible-meta";
import {
  bibleVerseFilterHref,
  findBibleBookBySlug,
  parseVerseHighlight,
} from "@/lib/bible-links";
import { BibleNavigator } from "@/components/bible-navigator";
import { Breadcrumbs } from "@/components/ui";

export const dynamic = "force-dynamic";

type Params = { book: string; chapter: string };
type Props = {
  params: Promise<Params>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};
type ChapterRef = { book: BibleBook; chapter: number };

function resolveChapter({ book, chapter }: Params) {
  const bibleBook = findBibleBookBySlug(book);
  if (!bibleBook || !/^[1-9]\d*$/.test(chapter)) return null;
  const chapterNumber = Number(chapter);
  if (chapterNumber < 1 || chapterNumber > bibleBook.chapters.length) return null;
  return { book: bibleBook, chapter: chapterNumber };
}

function getNeighbors(books: BibleBook[], bookIndex: number, chapter: number) {
  const current = books[bookIndex];
  let previous: ChapterRef | null = null;
  let next: ChapterRef | null = null;

  if (chapter > 1) {
    previous = { book: current, chapter: chapter - 1 };
  } else if (bookIndex > 0) {
    const previousBook = books[bookIndex - 1];
    previous = { book: previousBook, chapter: previousBook.chapters.length };
  }

  if (chapter < current.chapters.length) {
    next = { book: current, chapter: chapter + 1 };
  } else if (bookIndex < books.length - 1) {
    next = { book: books[bookIndex + 1], chapter: 1 };
  }

  return { previous, next };
}

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const resolved = resolveChapter(await params);
  if (!resolved) return { title: "Capítulo no encontrado" };
  const { book, chapter } = resolved;
  const verseCount = book.chapters[chapter - 1]?.length ?? 0;
  return {
    title: `${book.name} ${chapter} · Biblia ${BIBLE_VERSION}`,
    description: `Lee ${book.name} ${chapter} completo en la Biblia integrada de Toledot (${BIBLE_NAME}): ${verseCount} versículos.`,
    alternates: { canonical: `/biblia/${book.slug}/${chapter}` },
  };
}

function ChapterNav({
  previous,
  next,
}: {
  previous: ChapterRef | null;
  next: ChapterRef | null;
}) {
  return (
    <nav
      aria-label="Navegación entre capítulos"
      className="flex flex-wrap items-center justify-between gap-2"
    >
      {previous ? (
        <Link
          href={`/biblia/${previous.book.slug}/${previous.chapter}`}
          aria-label={`Capítulo anterior: ${previous.book.name} ${previous.chapter}`}
          className="inline-flex min-w-0 items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-left transition hover:border-accent/45 hover:text-accent"
        >
          <ChevronLeft className="size-4 shrink-0" />
          <span className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              Anterior
            </span>
            <span className="block truncate text-xs font-semibold">
              {previous.book.name} {previous.chapter}
            </span>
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
          href={`/biblia/${next.book.slug}/${next.chapter}`}
          aria-label={`Capítulo siguiente: ${next.book.name} ${next.chapter}`}
          className="inline-flex min-w-0 items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-right transition hover:border-accent/45 hover:text-accent"
        >
          <span className="min-w-0">
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
              Siguiente
            </span>
            <span className="block truncate text-xs font-semibold">
              {next.book.name} {next.chapter}
            </span>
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

export default async function BibleChapterPage({ params, searchParams }: Props) {
  const resolved = resolveChapter(await params);
  if (!resolved) notFound();

  const { book, chapter } = resolved;
  const books = getBibleBooks();
  const bookIndex = books.findIndex((candidate) => candidate.slug === book.slug);
  const chapterVerses = book.chapters[chapter - 1];
  const { previous, next } = getNeighbors(books, bookIndex, chapter);
  const sp = await searchParams;
  const rawHighlight = typeof sp.v === "string" ? sp.v : undefined;
  const highlight = parseVerseHighlight(rawHighlight, chapterVerses.length);
  const filterRequested = sp.filtrar === "1" || sp.filtrar === "true";
  const activeFilter = filterRequested && highlight ? highlight : null;
  const visibleVerses = chapterVerses
    .map((text, index) => ({ verse: index + 1, text }))
    .filter(
      (row) =>
        !activeFilter || (row.verse >= activeFilter.start && row.verse <= activeFilter.end),
    );
  const filterLabel =
    activeFilter == null
      ? ""
      : activeFilter.start === activeFilter.end
        ? `el versículo ${activeFilter.start}`
        : `los versículos ${activeFilter.start}–${activeFilter.end}`;
  const numberFormat = new Intl.NumberFormat("es-ES");

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-5">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { href: "/biblia", label: "Biblia" },
              { label: `${book.name} ${chapter}` },
            ]}
          />
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent">
                {book.testament === "AT" ? "Antiguo Testamento" : "Nuevo Testamento"} · Libro{" "}
                {book.order} de {books.length}
              </p>
              <h1 className="mt-1.5 font-display text-4xl font-semibold tracking-tight md:text-5xl">
                {book.name} <span className="text-accent">{chapter}</span>
              </h1>
              <p className="mt-2 text-sm text-muted">
                Capítulo {chapter} de {book.chapters.length} ·{" "}
                {numberFormat.format(chapterVerses.length)}{" "}
                {chapterVerses.length === 1 ? "versículo" : "versículos"}
              </p>
            </div>
            <ChapterNav previous={previous} next={next} />
          </div>
        </div>
      </div>

      <section className="container-page grid gap-8 py-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <details className="card p-4 lg:hidden">
            <summary className="cursor-pointer text-sm font-semibold text-fg">
              Ir a otro libro o capítulo
            </summary>
            <div className="mt-4 max-h-[65dvh] overflow-y-auto pr-1">
              <BibleNavigator
                books={books}
                currentBookSlug={book.slug}
                currentChapter={chapter}
              />
            </div>
          </details>

          <div className="card hidden max-h-[calc(100dvh-6rem)] overflow-y-auto p-4 lg:block">
            <BibleNavigator
              books={books}
              currentBookSlug={book.slug}
              currentChapter={chapter}
            />
          </div>

          <div className="card hidden p-4 text-xs leading-relaxed text-muted lg:block">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">
              Versión
            </p>
            <p className="mt-1.5 font-semibold text-fg">{BIBLE_NAME}</p>
            <p className="mt-2">
              <a
                href={BIBLE_LICENSE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-accent"
              >
                {BIBLE_ATTRIBUTION}
              </a>
            </p>
          </div>
        </aside>

        <div className="min-w-0">
          <details className="card mb-5 p-4" open={book.chapters.length <= 12}>
            <summary className="cursor-pointer text-sm font-semibold text-fg">
              Capítulos de {book.name}
              <span className="ml-1.5 text-xs font-normal text-muted">
                ({book.chapters.length})
              </span>
            </summary>
            <nav
              aria-label={`Capítulos de ${book.name}`}
              className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1.5"
            >
              {book.chapters.map((_, index) => {
                const number = index + 1;
                const active = number === chapter;
                return (
                  <Link
                    key={number}
                    href={`/biblia/${book.slug}/${number}`}
                    aria-current={active ? "page" : undefined}
                    aria-label={`Capítulo ${number} de ${book.name}`}
                    className={`grid h-8 place-items-center rounded-lg text-xs font-semibold tabular-nums transition ${
                      active
                        ? "bg-accent text-white shadow-sm"
                        : "bg-surface-2/70 text-muted hover:bg-accent-soft hover:text-accent"
                    }`}
                  >
                    {number}
                  </Link>
                );
              })}
            </nav>
          </details>

          <details className="group card mb-5 p-4" open>
            <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-lg text-sm transition [&::-webkit-details-marker]:hidden">
              <ChevronRight className="size-3.5 shrink-0 text-accent transition group-open:rotate-90" />
              <span className="min-w-0 flex-1 truncate font-semibold text-accent">
                Versículos de {book.name} {chapter}
              </span>
              <span className="shrink-0 text-[10px] tabular-nums text-muted/70">
                {chapterVerses.length}
              </span>
            </summary>
            <nav
              aria-label={`Versículos de ${book.name} ${chapter}`}
              className="mt-3 grid max-h-64 grid-cols-[repeat(auto-fill,minmax(2.25rem,1fr))] gap-1.5 overflow-y-auto pr-1"
            >
              {chapterVerses.map((_, index) => {
                const verse = index + 1;
                const active =
                  activeFilter != null &&
                  verse >= activeFilter.start &&
                  verse <= activeFilter.end;
                return (
                  <Link
                    key={verse}
                    href={bibleVerseFilterHref(book, chapter, verse)}
                    aria-current={active ? "page" : undefined}
                    aria-label={`Versículo ${verse} de ${book.name} ${chapter}`}
                    className={`grid h-8 place-items-center rounded-lg text-xs font-semibold tabular-nums transition ${
                      active
                        ? "bg-accent text-white shadow-sm"
                        : "bg-surface-2/70 text-muted hover:bg-accent-soft hover:text-accent"
                    }`}
                  >
                    {verse}
                  </Link>
                );
              })}
            </nav>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-3 text-[11px] text-muted">
              <span>
                Pulsa un número para mostrar solo ese versículo
                {activeFilter ? " o vuelve al capítulo completo." : "."}
              </span>
              <div className="flex flex-wrap items-center gap-3">
                {activeFilter && (
                  <Link
                    href={`/biblia/${book.slug}/${chapter}`}
                    className="font-semibold text-accent hover:underline"
                  >
                    Ver capítulo completo
                  </Link>
                )}
                <Link
                  href={`/buscar?tipo=versiculos&libro=${book.id}&capitulo=${chapter}`}
                  className="inline-flex items-center gap-1 font-semibold text-accent hover:underline"
                >
                  <Search className="size-3" />
                  Buscar en este capítulo
                </Link>
              </div>
            </div>
          </details>

          <article
            aria-label={`${book.name} ${chapter}`}
            className="card p-5 md:p-9"
          >
            <header className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-4">
              <p className="ornament">Libro de {book.name} · capítulo {chapter}</p>
              <span className="rounded-full border border-line px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                {BIBLE_VERSION}
              </span>
            </header>

            {activeFilter && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-accent/30 bg-accent-soft/30 px-3 py-2 text-xs text-muted">
                <p>
                  <strong className="text-fg">Filtro activo:</strong> mostrando solo{" "}
                  {filterLabel} de {book.name} {chapter}.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  {activeFilter.start > 1 && (
                    <Link
                      href={bibleVerseFilterHref(book, chapter, activeFilter.start - 1)}
                      className="font-semibold text-accent hover:underline"
                    >
                      ← Versículo {activeFilter.start - 1}
                    </Link>
                  )}
                  <Link
                    href={`/biblia/${book.slug}/${chapter}`}
                    className="font-semibold text-accent hover:underline"
                  >
                    Ver capítulo completo
                  </Link>
                  {activeFilter.start < chapterVerses.length && (
                    <Link
                      href={bibleVerseFilterHref(book, chapter, activeFilter.start + 1)}
                      className="font-semibold text-accent hover:underline"
                    >
                      Versículo {activeFilter.start + 1} →
                    </Link>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-1">
              {visibleVerses.map(({ verse, text }) => {
                const highlighted =
                  highlight != null && verse >= highlight.start && verse <= highlight.end;
                return (
                  <p
                    key={verse}
                    id={`v${verse}`}
                    data-verse={verse}
                    data-highlighted={highlighted ? "true" : undefined}
                    className={`verse -mx-2 scroll-mt-24 rounded-lg px-2 py-1.5 font-display text-[1.08rem] leading-8 text-fg/95 md:text-lg md:leading-9 ${
                      highlighted ? "bg-accent-soft ring-1 ring-accent/30" : ""
                    }`}
                  >
                    <sup className="mr-2 select-none font-sans text-[10px] font-bold text-accent">
                      <a
                        href={`#v${verse}`}
                        aria-label={`Enlazar al versículo ${verse}`}
                        className="hover:underline"
                      >
                        {verse}
                      </a>
                    </sup>
                    {text}
                  </p>
                );
              })}
            </div>

            <footer className="mt-8 border-t border-line/70 pt-5">
              <ChapterNav previous={previous} next={next} />
              <p className="mt-5 text-[11px] leading-relaxed text-muted/80">
                Texto bíblico: {BIBLE_ATTRIBUTION}.{" "}
                <Link href="/biblia" className="underline hover:text-accent">
                  Ver todos los libros
                </Link>
                .
              </p>
            </footer>
          </article>
        </div>
      </section>
    </>
  );
}
