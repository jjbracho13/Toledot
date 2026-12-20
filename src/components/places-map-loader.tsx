"use client";

import dynamic from "next/dynamic";
import type { MapPlace } from "./places-map";

const PlacesMap = dynamic(() => import("./places-map").then((mod) => mod.PlacesMap), {
  ssr: false,
  loading: () => (
    <div
      className="grid h-[24rem] w-full place-items-center rounded-xl border border-line/70 bg-[#dfe9e3] text-sm text-muted md:h-[30rem] dark:bg-[#1b2421]"
      role="status"
      aria-live="polite"
    >
      Cargando mapa geográfico…
    </div>
  ),
});

export function PlacesMapLoader(props: {
  points: MapPlace[];
  activeRegion: string;
  regionColors: Record<string, string>;
  schematicHref: string;
}) {
  return <PlacesMap {...props} />;
}
