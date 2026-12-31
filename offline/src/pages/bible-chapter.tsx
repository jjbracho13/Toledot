import Link from "next/link";
import { BIBLE_ATTRIBUTION, BIBLE_LICENSE_URL, BIBLE_NAME } from "@/lib/bible-meta";
import { parseVerseSelection } from "@/lib/verse-selection";
import { BibleNavigator } from "@/components/bible-navigator";
import { ChapterNav, type ChapterNavTarget } from "@/components/chapter-nav";
import { Breadcrumbs } from "@/components/ui";
import { BibleChapterReader } from "../components/bible-chapter-reader";
import { redLetterForChapter, useBible, type BibleBook } from "../lib/bible";
import { NotFound } from "../components/shell";

type ChapterRef = { book: BibleBook; chapter: number };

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
  return { name: `${ref.book.name} ${ref.chapter}`, href: `/biblia/${ref.book.slug}/${ref.chapter}` };
}

export function BibleChapterPage({
  slug,
  chapterParam,
  query,
}: {
  slug: string;
  chapterParam: string;
  query: URLSearchParams;
}) {
  const { bible } = useBible();
  if (!bible) return null;
  const book = bible.bySlug.get(slug);
  const chapterNumber = /^[1-9]\d*$/.test(chapterParam) ? Number(chapterParam) : NaN;
  if (!book || !Number.isInteger(chapterNumber) || chapterNumber < 1 || chapterNumber > book.chapters.length) {
    return <NotFound title="Capítulo no encontrado" description="Ese libro o capítulo no existe en la Biblia incluida en la aplicación." />;
  }
  const chapter = chapterNumber;
  const books = bible.books;
  const bookIndex = books.findIndex((candidate) => candidate.slug === book.slug);
  const chapterVerses = book.chapters[chapter - 1];
  const redLetter = redLetterForChapter(bible, book.order, chapter);
  const { previous, next } = getNeighbors(books, bookIndex, chapter);
  const previousNav = toNavTarget(previous);
  const nextNav = toNavTarget(next);
  const rawVerses = query.get("v") ?? undefined;
  const requestedVerses = parseVerseSelection(rawVerses, chapterVerses.length);
  const filterRequested = query.get("filtrar") === "1" || query.get("filtrar") === "true";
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
              <BibleNavigator books={books} currentBookSlug={book.slug} currentChapter={chapter} />
            </div>
          </details>

          <div className="card hidden max-h-[calc(100dvh-6rem)] overflow-y-auto p-4 lg:block">
            <BibleNavigator books={books} currentBookSlug={book.slug} currentChapter={chapter} />
          </div>

          <div className="card hidden p-4 text-xs leading-relaxed text-muted lg:block">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">Versión</p>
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
              <span className="ml-1.5 text-xs font-normal text-muted">({book.chapters.length})</span>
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
            key={`${book.slug}:${chapter}:${filterRequested ? "f" : "h"}:${requestedVerses.join(",")}`}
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
