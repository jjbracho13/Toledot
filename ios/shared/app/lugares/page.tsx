import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Navigation } from "lucide-react";
import { places, type PlaceRegion } from "@/data/places";
import { getGraph, getVersesForRanges, pickVersesForRange } from "@/lib/queries";
import { CitationList } from "@/components/citation-list";
import { Breadcrumbs, PageHeader, Tag } from "@/components/ui";
import { PlacesMapLoader } from "@/components/places-map-loader";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Lugares bíblicos",
  description:
    "Mapa y guía de los lugares de la Biblia: Edén, Ur, Harán, Jerusalén, Belén, Nazaret, Éfeso, Roma y más, con citas y personajes vinculados.",
};

const REGIONS: { id: PlaceRegion | "todos"; label: string }[] = [
  { id: "todos", label: "Todos" },
  { id: "Mesopotamia", label: "Mesopotamia" },
  { id: "Canaán y Levante", label: "Canaán y Levante" },
  { id: "Egipto", label: "Egipto" },
  { id: "Desierto y Sinaí", label: "Desierto y Sinaí" },
  { id: "Asia Menor y Grecia", label: "Asia Menor y Grecia" },
  { id: "Italia", label: "Italia" },
];

const REGION_COLORS: Record<PlaceRegion, string> = {
  Mesopotamia: "#95671c",
  "Canaán y Levante": "#8a3a2c",
  Egipto: "#3f6f5f",
  "Desierto y Sinaí": "#b07a2a",
  "Asia Menor y Grecia": "#4d5f8a",
  Italia: "#6b4c7a",
};

// Proyección esquemática (lon -12…52, lat 12…48) sobre un lienzo de 800×440.
function project(lon: number, lat: number) {
  return {
    x: ((lon + 12) / 64) * 800,
    y: ((48 - lat) / 36) * 440,
  };
}

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function PlacesPage({ searchParams }: Props) {
  const sp = await searchParams;
  const regionParam = typeof sp.region === "string" ? sp.region : "";
  const activeRegion = REGIONS.some((r) => r.id === regionParam) ? regionParam : "todos";
  const view = sp.mapa === "esquematico" ? "esquematico" : "real";
  const hrefFor = (region: string, nextView: "real" | "esquematico") => {
    const params = new URLSearchParams();
    if (region !== "todos") params.set("region", region);
    if (nextView === "esquematico") params.set("mapa", "esquematico");
    const query = params.toString();
    return query ? `/lugares?${query}` : "/lugares";
  };
  const mapPoints = places.map((place) => ({
    id: place.id,
    name: place.name,
    region: place.region,
    lon: place.lon,
    lat: place.lat,
    modernName: place.modernName,
  }));

  const allRanges = places.flatMap((place) => place.citations);
  const [allVerses, graph] = await Promise.all([
    getVersesForRanges(allRanges),
    getGraph(),
  ]);

  const filtered =
    activeRegion === "todos"
      ? places
      : places.filter((place) => place.region === activeRegion);

  const ordered = [...places].sort((a, b) => {
    if (a.region !== b.region) {
      return (
        REGIONS.findIndex((r) => r.id === a.region) -
        REGIONS.findIndex((r) => r.id === b.region)
      );
    }
    return a.name.localeCompare(b.name, "es");
  });

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { label: "Lugares" },
            ]}
          />
        </div>
      </div>

      <PageHeader
        eyebrow="Geografía sagrada"
        title="Lugares de la Biblia"
        description="Un mapa geográfico interactivo, una vista esquemática y una guía de los lugares donde ocurre la historia bíblica. Cada lugar reúne sus citas, el texto bíblico y los personajes vinculados."
      >
        <div className="flex flex-wrap gap-1.5">
          {REGIONS.map((region) => (
            <Link
              key={region.id}
              href={hrefFor(region.id, view)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                activeRegion === region.id
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-surface text-muted hover:border-accent/40 hover:text-accent"
              }`}
            >
              {region.label}
            </Link>
          ))}
        </div>
      </PageHeader>

      <section className="container-page py-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.5fr_1fr]">
          <div className="card min-w-0 overflow-hidden p-3 md:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-3">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <Navigation className="size-4 text-accent" />
                {view === "real" ? "Mapa geográfico" : "Mapa esquemático"}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-muted">
                  {view === "real"
                    ? "OpenStreetMap · coordenadas aproximadas"
                    : "Del Mediterráneo central a Persia · posiciones aproximadas"}
                </span>
                <div
                  className="inline-flex rounded-lg border border-line bg-surface/70 p-0.5"
                  role="group"
                  aria-label="Vista del mapa"
                >
                  <Link
                    href={hrefFor(activeRegion, "real")}
                    aria-current={view === "real" ? "page" : undefined}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      view === "real"
                        ? "bg-accent text-white"
                        : "text-muted hover:bg-surface-2 hover:text-fg"
                    }`}
                  >
                    Real
                  </Link>
                  <Link
                    href={hrefFor(activeRegion, "esquematico")}
                    aria-current={view === "esquematico" ? "page" : undefined}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                      view === "esquematico"
                        ? "bg-accent text-white"
                        : "text-muted hover:bg-surface-2 hover:text-fg"
                    }`}
                  >
                    Esquemático
                  </Link>
                </div>
              </div>
            </div>
            {view === "real" ? (
              <PlacesMapLoader
                points={mapPoints}
                activeRegion={activeRegion}
                regionColors={REGION_COLORS}
                schematicHref={hrefFor(activeRegion, "esquematico")}
              />
            ) : (
            <div className="overflow-x-auto rounded-xl border border-line/70 bg-[#f1e7d2] dark:bg-[#1d1912]">
              <svg
                viewBox="0 0 800 440"
                className="h-auto w-full min-w-[36rem]"
                role="img"
                aria-label="Mapa esquemático de lugares bíblicos desde Italia hasta Susa"
              >
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path
                      d="M 40 0 L 0 0 0 40"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.08"
                    />
                  </pattern>
                </defs>
                <rect width="800" height="440" fill="url(#grid)" className="text-fg" />
                <path
                  d="M0 220 C 120 200, 220 240, 320 230 S 520 250, 800 235 L 800 300 C 640 310, 520 295, 360 305 S 120 300, 0 320 Z"
                  fill="#7c9a92"
                  fillOpacity="0.16"
                />
                <text x="20" y="30" className="fill-muted text-[11px]">
                  Mar Mediterráneo
                </text>
                <text x="640" y="420" className="fill-muted text-[11px]">
                  Golfo Pérsico
                </text>
                {places.map((place) => {
                  const { x, y } = project(place.lon, place.lat);
                  const active = activeRegion === "todos" || place.region === activeRegion;
                  return (
                    <g
                      key={place.id}
                      opacity={active ? 1 : 0.25}
                      className="transition-opacity"
                    >
                      <a href={`#lugar-${place.id}`} aria-label={`Ir a ${place.name}`}>
                        <circle
                          cx={x}
                          cy={y}
                          r={12}
                          fill={REGION_COLORS[place.region]}
                          fillOpacity="0.18"
                        />
                        <circle
                          cx={x}
                          cy={y}
                          r={5.5}
                          fill={REGION_COLORS[place.region]}
                          stroke="#fff"
                          strokeWidth="1.6"
                        />
                        <text
                          x={x + 9}
                          y={y - 7}
                          className="fill-current text-[10px] font-semibold"
                        >
                          {place.name}
                        </text>
                      </a>
                    </g>
                  );
                })}
              </svg>
            </div>
            )}
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 px-1 text-[11px] text-muted">
              {(Object.keys(REGION_COLORS) as PlaceRegion[]).map((region) => (
                <span key={region} className="inline-flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: REGION_COLORS[region] }}
                  />
                  {region}
                </span>
              ))}
            </div>
          </div>

          <div className="card min-w-0 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <MapPin className="size-4 text-accent" />
              {activeRegion === "todos" ? "Todos los lugares" : activeRegion}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {filtered.length} {filtered.length === 1 ? "lugar" : "lugares"}. Pulsa un nombre
              para ir a su ficha con las citas y los personajes.
            </p>
            <ul className="mt-4 max-h-[28rem] space-y-1 overflow-y-auto pr-1">
              {[...filtered]
                .sort((a, b) => a.name.localeCompare(b.name, "es"))
                .map((place) => (
                  <li key={place.id}>
                    <a
                      href={`#lugar-${place.id}`}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition hover:bg-accent-soft/40"
                    >
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ backgroundColor: REGION_COLORS[place.region] }}
                      />
                      <span className="min-w-0 flex-1 truncate font-medium">{place.name}</span>
                      <span className="truncate text-[10px] text-muted">{place.region}</span>
                    </a>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="container-page grid grid-cols-1 gap-5 pb-16 md:grid-cols-2">
        {ordered
          .filter((place) => activeRegion === "todos" || place.region === activeRegion)
          .map((place) => {
            const citations = place.citations.map((citation, index) => ({
              id: index + 1,
              personId: "",
              book: citation.book,
              chapter: citation.chapter,
              verseStart: citation.verseStart,
              verseEnd: citation.verseEnd ?? null,
              note: citation.note ?? null,
              sortOrder: index,
              verses: pickVersesForRange(allVerses, {
                book: citation.book,
                chapter: citation.chapter,
                verseStart: citation.verseStart,
                verseEnd: citation.verseEnd,
              }),
            }));
            return (
              <article
                key={place.id}
                id={`lugar-${place.id}`}
                className="card min-w-0 scroll-mt-24 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-semibold">{place.name}</h2>
                    {place.altNames && place.altNames.length > 0 && (
                      <p className="mt-0.5 text-xs text-muted">
                        También: {place.altNames.join(" · ")}
                      </p>
                    )}
                  </div>
                  <Tag tone="accent">
                    <MapPin className="size-3" />
                    {place.region}
                  </Tag>
                </div>
                {place.modernName && (
                  <p className="mt-2 text-[11px] uppercase tracking-[0.14em] text-muted">
                    Hoy: {place.modernName}
                  </p>
                )}
                <p className="mt-3 text-sm leading-relaxed text-fg/90">{place.description}</p>

                <div className="mt-4 border-t border-line/70 pt-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                    Personajes vinculados
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {place.people.map((personId) => (
                      <Link
                        key={personId}
                        href={`/persona/${personId}`}
                        className="rounded-full border border-line bg-surface-2/60 px-2.5 py-1 text-[11px] font-medium transition hover:border-accent/40 hover:text-accent"
                      >
                        {graph.byId.get(personId)?.name ?? personId}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="mt-4">
                  <CitationList citations={citations} />
                </div>
              </article>
            );
          })}
      </section>
    </>
  );
}
