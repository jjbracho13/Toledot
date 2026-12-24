import { NextResponse } from "next/server";

export const dynamic = "force-static";

const SECTIONS = ["personas", "linajes", "biblia", "estaticas", "planes"];

export function GET() {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const today = new Date().toISOString().slice(0, 10);
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${SECTIONS.map(
  (section) => `  <sitemap>
    <loc>${base}/sitemaps/${section}.xml</loc>
    <lastmod>${today}</lastmod>
  </sitemap>`,
).join("\n")}
</sitemapindex>`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
