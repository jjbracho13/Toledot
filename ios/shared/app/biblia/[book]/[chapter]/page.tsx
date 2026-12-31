import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBibleBooks, getRedLetterChapter, type BibleBook } from "@/data/bible";
import {
  BIBLE_ATTRIBUTION,
  BIBLE_LICENSE_URL,
  BIBLE_NAME,
  BIBLE_VERSION,
} from "@/lib/bible-meta";
import { findBibleBookBySlug } from "@/lib/bible-links";
import { parseVerseSelection, serializeVerseSelection } from "@/lib/verse-selection";
import { BibleNavigator } from "@/components/bible-navigator";
import { BibleChapterReader } from "@/components/bible-chapter-reader";
import { ChapterNav, type ChapterNavTarget } from "@/components/chapter-nav";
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

function toNavTarget(ref: ChapterRef | null): ChapterNavTarget | null {
  if (!ref) return null;
  return {
    name: `${ref.book.name} ${ref.chapter}`,
    href: `/biblia/${ref.book.slug}/${ref.chapter}`,
  };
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

export default async function BibleChapterPage({ params, searchParams }: Props) {
  const resolved = resolveChapter(await params);
  if (!resolved) notFound();

  const { book, chapter } = resolved;
  const books = getBibleBooks();
  const bookIndex = books.findIndex((candidate) => candidate.slug === book.slug);
  const chapterVerses = book.chapters[chapter - 1];
  const redLetter = getRedLetterChapter(book.order, chapter);
  const { previous, next } = getNeighbors(books, bookIndex, chapter);
  const previousNav = toNavTarget(previous);
  const nextNav = toNavTarget(next);

  const sp = await searchParams;
  const rawVerses = typeof sp.v === "string" ? sp.v : undefined;
  const requestedVerses = parseVerseSelection(rawVerses, chapterVerses.length);
  const filterRequested = sp.filtrar === "1" || sp.filtrar === "true";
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
              <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight md:text-4xl">
                {book.name} <span className="text-accent">{chapter}</span>
              </h1>
              <p className="mt-2 text-sm text-muted">
                Capítulo {chapter} de {book.chapters.length} ·{" "}
                {numberFormat.format(chapterVerses.length)}{" "}
                {chapterVerses.length === 1 ? "versículo" : "versículos"}
              </p>
            </div>
            <ChapterNav previous={previousNav} next={nextNav} />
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
          <details className="card mb-5 p-4">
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

          <BibleChapterReader
            key={`${chapter}:${filterRequested ? "f" : "h"}:${serializeVerseSelection(requestedVerses)}`}
            books={books.map((item) => ({
              slug: item.slug,
              name: item.name,
              testament: item.testament,
              chapterCount: item.chapters.length,
            }))}
            book={{ id: book.id, slug: book.slug, name: book.name }}
            chapter={chapter}
            verses={chapterVerses}
            redLetter={redLetter}
            initialSelected={requestedVerses}
            initialFilter={filterRequested}
            previous={previousNav}
            next={nextNav}
          />
        </div>
      </section>
    </>
  );
}
