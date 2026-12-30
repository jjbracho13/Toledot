import { NextResponse } from "next/server";
import { searchPeople, searchVerses } from "@/lib/queries";
import { getBibleBooks, getRedLetterChapter } from "@/data/bible";
import { parseBibleReference } from "@/lib/bible-reference";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limit = rateLimit(`search:${clientIp(request.headers)}`, 240, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        results: [],
        verses: [],
        error: "Demasiadas búsquedas. Inténtalo de nuevo en unos segundos.",
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) {
    return NextResponse.json({
      results: [],
      verses: [],
      verseTotal: 0,
      verseMode: "texto",
      verseMatchKind: "exacta",
      verseTokens: [],
      verseCorrectedQuery: null,
      verseCorrections: [],
    });
  }

  try {
    const [people, verseSearch] = await Promise.all([
      searchPeople(query, { limit: 6 }),
      searchVerses(query, { limit: 6 }),
    ]);
    const books = getBibleBooks();
    const orderById = new Map(books.map((book) => [book.id, book.order]));
    const parsedReference =
      verseSearch.mode === "referencia" ? parseBibleReference(query, books) : null;
    return NextResponse.json({
      results: people.map((person) => ({
        id: person.id,
        name: person.name,
        title: person.title,
        birthYear: person.birthYear,
        deathYear: person.deathYear,
        ageAtDeath: person.ageAtDeath,
        ageEstimated: person.ageEstimated,
      })),
      verses: verseSearch.results.map((verse) => {
        const order = orderById.get(verse.bookId);
        return {
          book: verse.book,
          bookId: verse.bookId,
          testament: verse.testament,
          chapter: verse.chapter,
          verse: verse.verse,
          text: verse.text,
          redLetter: order ? getRedLetterChapter(order, verse.chapter)[verse.verse] : undefined,
        };
      }),
      verseTotal: verseSearch.total,
      verseMode: verseSearch.mode,
      verseMatchKind: verseSearch.matchKind,
      verseTokens: verseSearch.tokens,
      verseCorrectedQuery: verseSearch.correctedQuery ?? null,
      verseCorrections: verseSearch.corrections ?? [],
      verseBookFacets: verseSearch.bookFacets ?? [],
      verseReference: parsedReference?.reference ?? verseSearch.reference ?? null,
    });
  } catch (error) {
    console.error("Error en /api/search", error);
    return NextResponse.json({ results: [], verses: [] }, { status: 500 });
  }
}
