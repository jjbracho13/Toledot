import { NextResponse } from "next/server";
import { allPeople } from "@/data";
import { getBibleBooks } from "@/data/bible";
import { lineages } from "@/data/lineages";
import { places } from "@/data/places";
import { studyPlans } from "@/data/study-plans";


type Entry = {
  path: string;
  changefreq: "daily" | "weekly" | "monthly" | "yearly";
  priority: number;
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function sections(): Record<string, Entry[]> {
  const staticPages: [string, number][] = [
    ["/", 1],
    ["/biblia", 0.9],
    ["/personajes", 0.9],
    ["/linajes", 0.8],
    ["/genealogias", 0.8],
    ["/cronologia", 0.8],
    ["/lugares", 0.8],
    ["/arbol", 0.8],
    ["/parentesco", 0.8],
    ["/planes", 0.7],
    ["/colecciones", 0.6],
    ["/buscar", 0.7],
    ["/estadisticas", 0.6],
    ["/en", 0.4],
  ];
  return {
    estaticas: staticPages.map(([path, priority]) => ({
      path,
      changefreq: path === "/" ? "daily" : "weekly",
      priority,
    })),
    personas: allPeople.map((person) => ({
      path: `/persona/${person.id}`,
      changefreq: "monthly" as const,
      priority: 0.6,
    })),
    linajes: lineages.map((lineage) => ({
      path: `/linaje/${lineage.id}`,
      changefreq: "monthly" as const,
      priority: 0.7,
    })),
    biblia: getBibleBooks().flatMap((book) =>
      book.chapters.map((_, index) => ({
        path: `/biblia/${book.slug}/${index + 1}`,
        changefreq: "monthly" as const,
        priority: 0.5,
      })),
    ),
    planes: studyPlans.map((plan) => ({
      path: `/planes/${plan.id}`,
      changefreq: "monthly" as const,
      priority: 0.6,
    })),
    lugares: places.map((place) => ({
      path: `/lugares#lugar-${place.id}`,
      changefreq: "monthly" as const,
      priority: 0.5,
    })),
  };
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ section: string }> },
) {
  const { section } = await params;
  // La ruta pública es /sitemaps/personas.xml, por lo que el parámetro incluye la extensión.
  const entries = sections()[section.replace(/\.xml$/i, "")];
  if (!entries) {
    return new NextResponse("Sitemap no encontrado", { status: 404 });
  }
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const today = new Date().toISOString().slice(0, 10);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(`${base}${entry.path}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority.toFixed(1)}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
