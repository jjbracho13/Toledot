import { Fragment } from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, ChevronDown } from "lucide-react";
import { BIBLE_ATTRIBUTION, BIBLE_LICENSE_URL, BIBLE_VERSION } from "@/lib/bible-meta";
import { bibleHref } from "@/lib/bible-links";
import { formatCitation, normalizeText } from "@/lib/utils";
import { getBibleBooks, getRedLetterChapter } from "@/data/bible";
import { splitRedLetter, type RedLetterRange } from "@/lib/red-letter";
import { ShareTextButtons } from "@/components/share-text-buttons";
import { formatPassageText } from "@/lib/share-text";

type CitationItem = {
  id: number;
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd: number | null;
  note: string | null;
  verses?: { verse: number; text: string }[];
};

function RedLetterText({
  text,
  ranges,
}: {
  text: string;
  ranges?: RedLetterRange[];
}) {
  return (
    <>
      {splitRedLetter(text, ranges).map((part, index) =>
        part.red ? (
          <span key={index} className="jesus-words">
            {part.text}
          </span>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        ),
      )}
    </>
  );
}

export function CitationList({
  citations,
  compact = false,
  showAttribution = true,
}: {
  citations: CitationItem[];
  compact?: boolean;
  showAttribution?: boolean;
}) {
  if (citations.length === 0) {
    return (
      <p className="text-sm text-muted">
        Este personaje no tiene citas registradas todavía.
      </p>
    );
  }

  const orderByName = new Map(
    getBibleBooks().map((book) => [normalizeText(book.name), book.order]),
  );
  const chapterCache = new Map<string, Record<number, RedLetterRange[]>>();
  function redLetterFor(
    bookName: string,
    chapterNumber: number,
    verseNumber: number,
  ): RedLetterRange[] | undefined {
    const order = orderByName.get(normalizeText(bookName));
    if (!order) return undefined;
    const key = `${order}:${chapterNumber}`;
    let ranges = chapterCache.get(key);
    if (!ranges) {
      ranges = getRedLetterChapter(order, chapterNumber);
      chapterCache.set(key, ranges);
    }
    return ranges[verseNumber];
  }

  return (
    <div>
      <ul className={compact ? "space-y-1.5" : "space-y-2.5"}>
        {citations.map((citation) => {
          const reference = formatCitation(citation);
          const verses = citation.verses ?? [];
          const defaultOpen = verses.length > 0 && verses.length <= 3;
          const firstVerse = verses[0];
          const shareText = formatPassageText({
            bookName: citation.book,
            chapter: citation.chapter,
            verses,
          });
          const sharePassage = {
            bookName: citation.book,
            chapter: citation.chapter,
            verses: verses.map((verse) => ({
              verse: verse.verse,
              text: verse.text,
              red: redLetterFor(citation.book, citation.chapter, verse.verse),
            })),
          };

          return (
            <li key={citation.id}>
              <details
                open={defaultOpen}
                className="group rounded-xl border border-line/70 bg-surface/60 transition open:border-accent/35 open:bg-surface"
              >
                <summary className="flex cursor-pointer list-none items-start gap-3 px-3 py-2.5 [&::-webkit-details-marker]:hidden">
                  <BookOpen className="mt-0.5 size-4 shrink-0 text-accent" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-semibold text-fg group-hover:text-accent">
                        {reference}
                      </span>
                      {verses.length === 0 && (
                        <span className="text-[10px] font-medium uppercase tracking-wider text-muted/70">
                          Texto no disponible
                        </span>
                      )}
                    </span>
                    {citation.note && (
                      <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                        {citation.note}
                      </span>
                    )}
                    {!defaultOpen && firstVerse && (
                      <span className="mt-1 block truncate text-xs italic text-muted/90">
                        «
                        <RedLetterText
                          text={firstVerse.text}
                          ranges={redLetterFor(
                            citation.book,
                            citation.chapter,
                            firstVerse.verse,
                          )}
                        />
                        »
                      </span>
                    )}
                  </span>
                  <ChevronDown className="mt-1 size-4 shrink-0 text-muted/60 transition group-open:rotate-180" />
                </summary>

                <div className="border-t border-line/70 px-3 pb-3 pt-2.5 pl-10">
                  {verses.length > 0 ? (
                    <div className="space-y-2">
                      {verses.map((verse) => (
                        <p
                          key={verse.verse}
                          className="text-sm leading-relaxed text-fg/90"
                        >
                          <sup className="mr-1 font-sans text-[10px] font-bold text-accent">
                            {verse.verse}
                          </sup>
                          <RedLetterText
                            text={verse.text}
                            ranges={redLetterFor(
                              citation.book,
                              citation.chapter,
                              verse.verse,
                            )}
                          />
                        </p>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted">
                      El texto de esta referencia no está disponible en la versión
                      embebida. Puedes leer el capítulo completo en la Biblia integrada.
                    </p>
                  )}

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] text-muted/70">{BIBLE_VERSION}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      {verses.length > 0 && (
                        <ShareTextButtons
                          text={shareText}
                          passage={sharePassage}
                          compact
                          copyLabel="Copiar"
                          whatsappLabel={`Compartir ${reference} por WhatsApp`}
                          className="no-print"
                        />
                      )}
                      <Link
                        href={bibleHref(
                          citation.book,
                          citation.chapter,
                          citation.verseStart,
                          citation.verseEnd ?? citation.verseStart,
                        )}
                        prefetch={false}
                        aria-label={`Leer ${reference} en la Biblia`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline"
                      >
                        Leer en la Biblia
                        <ArrowRight className="size-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              </details>
            </li>
          );
        })}
      </ul>

      {showAttribution && (
        <p className="mt-3 text-[10px] leading-relaxed text-muted/70">
          Texto bíblico:{" "}
          <a
            href={BIBLE_LICENSE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-accent"
          >
            {BIBLE_ATTRIBUTION}
          </a>
          .
        </p>
      )}
    </div>
  );
}
