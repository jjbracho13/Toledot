"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker, MarkerClusterGroup } from "leaflet";

export type MapPlace = {
  id: string;
  name: string;
  region: string;
  lon: number;
  lat: number;
  modernName?: string;
};

type Props = {
  points: MapPlace[];
  activeRegion: string;
  regionColors: Record<string, string>;
  schematicHref: string;
};

/**
 * Mapa geográfico real con teselas de OpenStreetMap (Leaflet cargado en el
 * cliente). Si las teselas no están disponibles, se muestra un aviso y se
 * ofrece la vista esquemática que ya incorpora la página.
 */
export function PlacesMap({ points, activeRegion, regionColors, schematicHref }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markersRef = useRef<MarkerClusterGroup | null>(null);
  const pointsRef = useRef(points);
  pointsRef.current = points;
  const [ready, setReady] = useState(false);
  const [tileError, setTileError] = useState(false);

  useEffect(() => {
    let disposed = false;
    let map: LeafletMap | null = null;

    (async () => {
      const mod = await import("leaflet");
      const L = mod.default;
      await import("leaflet.markercluster");
      if (disposed || !containerRef.current) return;

      map = L.map(containerRef.current, {
        scrollWheelZoom: false,
        worldCopyJump: true,
        minZoom: 3,
        maxZoom: 12,
      }).setView([31.8, 35.2], 5);
      mapRef.current = map;

      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      });
      tiles.on("tileerror", () => setTileError(true));
      tiles.addTo(map);

      const clusters = L.markerClusterGroup({
        showCoverageOnHover: false,
        maxClusterRadius: 40,
        spiderfyOnMaxZoom: true,
        zoomToBoundsOnClick: true,
      });
      clusters.addTo(map);
      markersRef.current = clusters;
      setReady(true);
    })();

    return () => {
      disposed = true;
      map?.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;

    (async () => {
      const mod = await import("leaflet");
      const L = mod.default;
      const map = mapRef.current;
      const layer = markersRef.current;
      if (cancelled || !map || !layer) return;

      layer.clearLayers();
      const visible =
        activeRegion === "todos"
          ? pointsRef.current
          : pointsRef.current.filter((place) => place.region === activeRegion);

      const markers: Marker[] = [];
      for (const place of visible) {
        const color = regionColors[place.region] ?? "#95671c";
        const icon = L.divIcon({
          className: "toledot-marker",
          html: `<span style="display:block;width:16px;height:16px;border-radius:9999px;background:${color};border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.45)"></span>`,
          iconSize: [16, 16],
          iconAnchor: [8, 8],
          popupAnchor: [0, -10],
        });
        const marker = L.marker([place.lat, place.lon], {
          icon,
          title: place.name,
          alt: `${place.name} (${place.region})`,
        });
        marker.bindPopup(buildPopup(place, color));
        markers.push(marker);
      }
      layer.clearLayers();
      layer.addLayers(markers);

      if (visible.length > 0) {
        const bounds = L.latLngBounds(
          visible.map((place) => [place.lat, place.lon] as [number, number]),
        );
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 7 });
      } else {
        map.setView([31.8, 35.2], 5);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, activeRegion, regionColors]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className="leaflet-host h-[24rem] w-full rounded-xl border border-line/70 md:h-[30rem]"
        role="application"
        aria-label="Mapa geográfico interactivo de lugares bíblicos"
      />
      {tileError && (
        <div className="absolute inset-x-3 top-3 z-[500] flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brick/30 bg-surface/95 px-3 py-2 text-xs text-fg shadow-lg">
          <span>
            No se pudieron cargar algunas teselas del mapa. Los marcadores siguen siendo
            interactivos.
          </span>
          <a href={schematicHref} className="font-semibold text-accent hover:underline">
            Ver mapa esquemático
          </a>
        </div>
      )}
    </div>
  );
}

function buildPopup(place: MapPlace, color: string): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "toledot-popup space-y-1";

  const title = document.createElement("p");
  title.className = "font-display text-base font-semibold";
  title.textContent = place.name;
  wrapper.appendChild(title);

  const region = document.createElement("p");
  region.className = "text-[11px] font-bold uppercase tracking-[0.14em] opacity-70";
  region.textContent = place.region;
  region.style.color = color;
  wrapper.appendChild(region);

  if (place.modernName) {
    const modern = document.createElement("p");
    modern.className = "text-xs opacity-80";
    modern.textContent = `Hoy: ${place.modernName}`;
    wrapper.appendChild(modern);
  }

  const link = document.createElement("a");
  link.href = `#lugar-${place.id}`;
  link.className = "mt-1 inline-block text-xs font-semibold underline";
  link.textContent = "Ver ficha completa →";
  link.addEventListener("click", () => {
    window.setTimeout(() => {
      document.getElementById(`lugar-${place.id}`)?.scrollIntoView({ behavior: "smooth" });
    }, 0);
  });
  wrapper.appendChild(link);
  return wrapper;
}
