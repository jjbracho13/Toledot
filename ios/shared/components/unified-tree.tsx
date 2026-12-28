"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Crosshair, Minus, Plus } from "lucide-react";
import { formatYear } from "@/lib/utils";

export type UnifiedTreeNode = {
  id: string;
  name: string;
  gender: string;
  title: string | null;
  layer: number;
  birthYear: number | null;
  ageAtDeath: number | null;
  ageEstimated: boolean;
  testament: string;
};

export type UnifiedTreeEdge = {
  from: string;
  to: string;
  key: string;
};

type Positioned = UnifiedTreeNode & { x: number; y: number };

const NODE_W = 128;
const NODE_H = 42;
const GAP_X = 152;
const GAP_Y = 84;
const VIEW_W = 900;
const VIEW_H = 540;

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function nodeSubtitle(node: UnifiedTreeNode): string {
  if (node.birthYear != null) return formatYear(node.birthYear);
  if (node.ageAtDeath != null) {
    return `${node.ageEstimated ? "≈ " : ""}${node.ageAtDeath} años`;
  }
  return node.title ? truncate(node.title, 20) : node.testament === "NT" ? "NT" : "AT";
}

function layoutNodes(nodes: UnifiedTreeNode[]): Positioned[] {
  const byLayer = new Map<number, UnifiedTreeNode[]>();
  for (const node of nodes) {
    const list = byLayer.get(node.layer) ?? [];
    list.push(node);
    byLayer.set(node.layer, list);
  }
  const positioned: Positioned[] = [];
  // Comprime las generaciones vacías (por ejemplo, al destacar una ruta lejana)
  // para que los personajes visibles no queden separados por un gran hueco.
  const presentLayers = [...byLayer.keys()].sort((a, b) => a - b);
  const rowByLayer = new Map(presentLayers.map((layer, index) => [layer, index]));
  for (const layer of presentLayers) {
    const list = byLayer.get(layer) ?? [];
    const row = rowByLayer.get(layer) ?? 0;
    list.sort((a, b) => {
      const yearA = a.birthYear ?? Number.POSITIVE_INFINITY;
      const yearB = b.birthYear ?? Number.POSITIVE_INFINITY;
      if (yearA !== yearB) return yearA - yearB;
      return a.name.localeCompare(b.name, "es");
    });
    const width = (list.length - 1) * GAP_X;
    list.forEach((node, index) => {
      positioned.push({
        ...node,
        x: index * GAP_X - width / 2,
        y: row * GAP_Y,
      });
    });
  }
  return positioned;
}

export function UnifiedTree({
  nodes,
  edges,
  routeNodeIds,
  routeEdgeKeys,
  height = 620,
}: {
  nodes: UnifiedTreeNode[];
  edges: UnifiedTreeEdge[];
  routeNodeIds: string[];
  routeEdgeKeys: string[];
  height?: number;
}) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });

  const positioned = useMemo(() => layoutNodes(nodes), [nodes]);
  const positions = useMemo(
    () => new Map(positioned.map((node) => [node.id, node])),
    [positioned],
  );
  const routeNodes = useMemo(() => new Set(routeNodeIds), [routeNodeIds]);
  const routeEdges = useMemo(() => new Set(routeEdgeKeys), [routeEdgeKeys]);
  const hasRoute = routeNodes.size > 0;

  const fitView = useCallback((focus?: Set<string>) => {
    if (positioned.length === 0) return;
    const target =
      focus && focus.size > 0
        ? positioned.filter((node) => focus.has(node.id))
        : positioned;
    if (target.length === 0) return;
    const xs = target.map((node) => node.x);
    const ys = target.map((node) => node.y);
    const minX = Math.min(...xs) - NODE_W / 2 - 20;
    const maxX = Math.max(...xs) + NODE_W / 2 + 20;
    const minY = Math.min(...ys) - NODE_H / 2 - 20;
    const maxY = Math.max(...ys) + NODE_H / 2 + 20;
    const width = Math.max(1, maxX - minX);
    const heightRange = Math.max(1, maxY - minY);
    const scale = Math.min((VIEW_W - 40) / width, (VIEW_H - 40) / heightRange, 1.05);
    const k = Math.max(0.06, Math.min(1.05, scale));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    setView({ x: VIEW_W / 2 - cx * k, y: VIEW_H / 2 - cy * k, k });
  }, [positioned]);

  const fittedRoute = useRef(false);
  useEffect(() => {
    // Si hay una ruta destacada, la primera vista se centra en ella para que
    // sea legible; el botón «Ajustar» muestra después todo el árbol.
    if (!fittedRoute.current && routeNodes.size > 0) {
      fittedRoute.current = true;
      fitView(routeNodes);
    } else {
      fitView();
    }
  }, [fitView, routeNodes]);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const target = element;
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      const rect = target.getBoundingClientRect();
      const px = ((event.clientX - rect.left) / rect.width) * VIEW_W;
      const py = ((event.clientY - rect.top) / rect.height) * VIEW_H;
      setView((current) => {
        const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
        const nextK = Math.max(0.05, Math.min(4, current.k * factor));
        const ratio = nextK / current.k;
        return {
          k: nextK,
          x: px - (px - current.x) * ratio,
          y: py - (py - current.y) * ratio,
        };
      });
    }
    target.addEventListener("wheel", onWheel, { passive: false });
    return () => target.removeEventListener("wheel", onWheel);
  }, []);

  function zoomBy(factor: number) {
    setView((current) => {
      const nextK = Math.max(0.05, Math.min(4, current.k * factor));
      const ratio = nextK / current.k;
      return {
        k: nextK,
        x: VIEW_W / 2 - (VIEW_W / 2 - current.x) * ratio,
        y: VIEW_H / 2 - (VIEW_H / 2 - current.y) * ratio,
      };
    });
  }

  function onPointerDown(event: React.PointerEvent<SVGSVGElement>) {
    if (event.button !== 0) return;
    const target = event.target as Element;
    if (target.closest("[data-tree-node]")) return;
    svgRef.current?.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: view.x,
      originY: view.y,
    };
  }

  function onPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = ((event.clientX - drag.startX) / rect.width) * VIEW_W;
    const dy = ((event.clientY - drag.startY) / rect.height) * VIEW_H;
    setView((current) => ({ ...current, x: drag.originX + dx, y: drag.originY + dy }));
  }

  function onPointerUp(event: React.PointerEvent<SVGSVGElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      svgRef.current?.releasePointerCapture(event.pointerId);
    }
  }

  if (positioned.length === 0) {
    return (
      <p className="rounded-xl border border-line/70 bg-surface/60 px-4 py-8 text-center text-sm text-muted">
        No hay personajes visibles con estos filtros. Prueba a ampliar la profundidad o quitar
        el filtro de testamento.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          <strong className="text-fg">{positioned.length}</strong>{" "}
          {positioned.length === 1 ? "personaje visible" : "personajes visibles"}
          {hasRoute ? " · ruta destacada en color" : ""}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => zoomBy(1.2)}
            aria-label="Acercar"
            className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted transition hover:text-accent"
          >
            <Plus className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(1 / 1.2)}
            aria-label="Alejar"
            className="grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted transition hover:text-accent"
          >
            <Minus className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => fitView()}
            aria-label="Ajustar al espacio disponible"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-semibold text-muted transition hover:text-accent"
          >
            <Crosshair className="size-3.5" />
            Ajustar
          </button>
        </div>
      </div>

      <div
        ref={containerRef}
        className="overflow-hidden rounded-xl border border-line/70 bg-surface/60"
        style={{ height }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          role="application"
          aria-label="Árbol genealógico unificado interactivo. Arrastra para mover, usa la rueda para ampliar y pulsa un personaje para abrir su ficha."
        >
          <defs>
            <pattern id="unified-grid" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="var(--line)" strokeOpacity="0.35" />
            </pattern>
          </defs>
          <rect width={VIEW_W} height={VIEW_H} fill="url(#unified-grid)" />
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {edges.map((edge) => {
              const from = positions.get(edge.from);
              const to = positions.get(edge.to);
              if (!from || !to) return null;
              const isRoute = routeEdges.has(edge.key);
              const midY = (from.y + to.y) / 2;
              return (
                <path
                  key={edge.key}
                  data-edge={edge.key}
                  data-route={isRoute ? "true" : undefined}
                  d={`M ${from.x} ${from.y + NODE_H / 2} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y - NODE_H / 2}`}
                  fill="none"
                  stroke={isRoute ? "var(--accent)" : "var(--line)"}
                  strokeWidth={isRoute ? 3.2 : 1.5}
                  strokeOpacity={hasRoute && !isRoute ? 0.18 : 1}
                />
              );
            })}

            {positioned.map((node) => {
              const isRoute = routeNodes.has(node.id);
              const dimmed = hasRoute && !isRoute;
              const female = node.gender === "female";
              const stroke = isRoute ? "var(--accent)" : female ? "var(--brick)" : "var(--line)";
              const fill = isRoute
                ? "var(--accent-soft)"
                : female
                  ? "color-mix(in oklab, var(--brick) 10%, var(--surface))"
                  : "var(--surface)";
              return (
                <g
                  key={node.id}
                  data-tree-node
                  data-node-id={node.id}
                  data-route={isRoute ? "true" : undefined}
                  transform={`translate(${node.x - NODE_W / 2} ${node.y - NODE_H / 2})`}
                  opacity={dimmed ? 0.25 : 1}
                  role="link"
                  tabIndex={0}
                  aria-label={`${node.name}, ${node.title ?? "personaje bíblico"}${isRoute ? ", en la ruta destacada" : ""}`}
                  className="cursor-pointer outline-none"
                  onClick={() => router.push(`/persona/${node.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      router.push(`/persona/${node.id}`);
                    }
                  }}
                  onFocus={(event) =>
                    event.currentTarget.querySelector("rect")?.setAttribute("stroke-width", "2.5")
                  }
                  onBlur={(event) =>
                    event.currentTarget
                      .querySelector("rect")
                      ?.setAttribute("stroke-width", isRoute ? "2.4" : "1.4")
                  }
                >
                  <rect
                    width={NODE_W}
                    height={NODE_H}
                    rx={10}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isRoute ? 2.4 : 1.4}
                  />
                  <text
                    x={10}
                    y={17}
                    fontSize={11.5}
                    fontWeight={isRoute ? 700 : 600}
                    fill="var(--fg)"
                    style={{ fontFamily: "var(--font-sans)" }}
                  >
                    {truncate(node.name, 17)}
                  </text>
                  <text
                    x={10}
                    y={32}
                    fontSize={9}
                    fill="var(--muted)"
                    style={{ fontFamily: "var(--font-sans)" }}
                  >
                    {nodeSubtitle(node)}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <p className="text-[11px] text-muted">
        Arrastra para desplazarte, usa la rueda o los botones para ampliar y pulsa un nodo para
        abrir la ficha. Las posiciones se agrupan por generación; las líneas unen padres e hijos.
      </p>
    </div>
  );
}
