import { NextResponse } from "next/server";
import { searchPeople } from "@/lib/queries";
import { clientIp, rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const limit = rateLimit(`search:${clientIp(request.headers)}`, 60, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { results: [], error: "Demasiadas búsquedas. Inténtalo de nuevo en unos segundos." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
    );
  }

  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await searchPeople(query, { limit: 8 });
    return NextResponse.json({
      results: results.map((person) => ({
        id: person.id,
        name: person.name,
        title: person.title,
        birthYear: person.birthYear,
        deathYear: person.deathYear,
        ageAtDeath: person.ageAtDeath,
        ageEstimated: person.ageEstimated,
      })),
    });
  } catch (error) {
    console.error("Error en /api/search", error);
    return NextResponse.json({ results: [] }, { status: 500 });
  }
}
