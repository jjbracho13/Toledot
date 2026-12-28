"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Crosshair, Minus, Plus } from "lucide-react";
import type { FamilyTreeNode } from "@/lib/family-tree";
import { formatYear } from "@/lib/utils";

type LayoutMode = "vertical" | "horizontal" | "radial";

type Positioned = {
  node: FamilyTreeNode;
  x: number;
  y: number;
  depth: number;
};

type Edge = { from: Positioned; to: Positioned };

const NODE_W = 132;
const NODE_H = 44;
const VIEW_W = 900;
const VIEW_H = 540;

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function computeLayout(root: FamilyTreeNode, layout: LayoutMode, ancestors: boolean) {
  const positioned: Positioned[] = [];
  const edges: Edge[] = [];
  const placed = new Map<FamilyTreeNode, Positioned>();

  const addEdges = (node: FamilyTreeNode) => {
    const from = placed.get(node);
    for (const child of node.children) {
      const to = placed.get(child);
      if (from && to) edges.push({ from, to });
      addEdges(child);
    }
  };

  if (layout === "radial") {
    const leaves: FamilyTreeNode[] = [];
    const collectLeaves = (node: FamilyTreeNode) => {
      if (node.children.length === 0) leaves.push(node);
      else node.children.forEach(collectLeaves);
    };
    collectLeaves(root);
    const leafCount = Math.max(1, leaves.length);

    const walk = (node: FamilyTreeNode, depth: number): number => {
      let angle: number;
      if (node.children.length === 0) {
        const index = leaves.indexOf(node);
        angle = (index / leafCount) * Math.PI * 2 - Math.PI / 2;
      } else {
        const angles = node.children.map((child) => walk(child, depth + 1));
        const first = angles[0];
        const last = angles[angles.length - 1];
        let average = (first + last) / 2;
        if (Math.abs(first - last) > Math.PI) {
          average = (first + last + Math.PI * 2) / 2;
          if (average > Math.PI) average -= Math.PI * 2;
        }
        angle = average;
      }
      const radius = depth * 138;
      const position: Positioned = {
        node,
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        depth,
      };
      placed.set(node, position);
      positioned.push(position);
      return angle;
    };
    walk(root, 0);
    addEdges(root);
  } else {
    let cursor = 0;
    const leafGap = layout === "vertical" ? 162 : 92;
    const levelGap = layout === "vertical" ? 92 : 182;
    const direction = ancestors ? -1 : 1;

    const walk = (node: FamilyTreeNode, depth: number): number => {
      let primary: number;
      if (node.children.length === 0) {
        primary = cursor * leafGap;
        cursor += 1;
      } else {
        const childPrimaries = node.children.map((child) => walk(child, depth + 1));
        primary = (childPrimaries[0] + childPrimaries[childPrimaries.length - 1]) / 2;
      }
      const depthCoordinate = depth * levelGap * direction;
      const position: Positioned = {
        node,
        x: layout === "vertical" ? primary : depthCoordinate,
        y: layout === "vertical" ? depthCoordinate : primary,
        depth,
      };
      placed.set(node, position);
      positioned.push(position);
      return primary;
    };
    walk(root, 0);
    addEdges(root);
  }

  return { positioned, edges };
}

function nodeYearLabel(node: FamilyTreeNode): string {
  if (node.ageAtDeath != null) {
    return `${node.ageEstimated ? "≈ " : ""}${node.ageAtDeath} años`;
  }
  if (node.birthYear != null) return formatYear(node.birthYear);
  return node.title ? truncate(node.title, 20) : "—";
}

export function InteractiveTree({
  root,
  ancestors = false,
  height = 540,
}: {
  root: FamilyTreeNode;
  ancestors?: boolean;
  height?: number;
}) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [layout, setLayout] = useState<LayoutMode>("vertical");
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const { positioned, edges } = useMemo(
    () => computeLayout(root, layout, ancestors),
    [root, layout, ancestors],
  );

  const fitView = useCallback(
    (mode: "fit" | "readable" = "fit") => {
      if (positioned.length === 0) return;
      const xs = positioned.map((p) => p.x);
      const ys = positioned.map((p) => p.y);
      const minX = Math.min(...xs) - NODE_W / 2;
      const maxX = Math.max(...xs) + NODE_W / 2;
      const minY = Math.min(...ys) - NODE_H / 2;
      const maxY = Math.max(...ys) + NODE_H / 2;
      const width = Math.max(1, maxX - minX);
      const heightRange = Math.max(1, maxY - minY);

      // El SVG usa `slice`: la escala real en pantalla puede ser 1 (o mayor) y
      // solo se ve una parte del lienzo de 900×540. Calculamos el área visible
      // real para que «Ajustar» encaje de verdad y para que la vista inicial
      // sea legible en el teléfono (sin nodos microscópicos).
      const rect = svgRef.current?.getBoundingClientRect();
      let visibleW = VIEW_W;
      let visibleH = VIEW_H;
      let cssScale = 1;
      if (rect && rect.width > 0 && rect.height > 0) {
        cssScale = Math.max(rect.width / VIEW_W, rect.height / VIEW_H);
        visibleW = rect.width / cssScale;
        visibleH = rect.height / cssScale;
      }

      const pad = 36;
      const fitScale = Math.min(
        Math.max(1, visibleW - pad) / width,
        Math.max(1, visibleH - pad) / heightRange,
        1.15,
      );
      let k = Math.max(0.28, Math.min(1.15, fitScale));
      if (mode === "readable" && cssScale > 0) {
        const readableK = 120 / (NODE_W * cssScale);
        k = Math.max(k, Math.min(3.2, readableK));
      }
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      setView({ x: VIEW_W / 2 - cx * k, y: VIEW_H / 2 - cy * k, k });
    },
    [positioned],
  );

  useEffect(() => {
    fitView("readable");
  }, [fitView]);

  // Rueda del ratón con listener nativo no pasivo para evitar el desplazamiento de la página.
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
        const nextK = Math.max(0.2, Math.min(4, current.k * factor));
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
      const nextK = Math.max(0.2, Math.min(4, current.k * factor));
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
      moved: false,
    };
  }

  function onPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = ((event.clientX - drag.startX) / rect.width) * VIEW_W;
    const dy = ((event.clientY - drag.startY) / rect.height) * VIEW_H;
    if (Math.abs(event.clientX - drag.startX) + Math.abs(event.clientY - drag.startY) > 4) {
      drag.moved = true;
    }
    setView((current) => ({ ...current, x: drag.originX + dx, y: drag.originY + dy }));
  }

  function onPointerUp(event: React.PointerEvent<SVGSVGElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      svgRef.current?.releasePointerCapture(event.pointerId);
    }
  }

  const layouts: { id: LayoutMode; label: string }[] = [
    { id: "vertical", label: "Vertical" },
    { id: "horizontal", label: "Horizontal" },
    { id: "radial", label: "Radial" },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex rounded-lg border border-line bg-surface/70 p-0.5"
          role="group"
          aria-label="Disposición del árbol"
        >
          {layouts.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLayout(item.id)}
              aria-pressed={layout === item.id}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                layout === item.id
                  ? "bg-accent text-white"
                  : "text-muted hover:bg-surface-2 hover:text-fg"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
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
            onClick={() => fitView("fit")}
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
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          role="application"
          aria-label="Árbol genealógico interactivo. Arrastra para mover, usa la rueda para ampliar y pulsa un nombre para abrir su ficha."
        >
          <defs>
            <pattern id="tree-grid" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="var(--line)" strokeOpacity="0.35" />
            </pattern>
          </defs>
          <rect width={VIEW_W} height={VIEW_H} fill="url(#tree-grid)" />
          <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
            {edges.map((edge, index) => {
              const { from, to } = edge;
              let d: string;
              if (layout === "radial") {
                d = `M ${from.x} ${from.y} L ${to.x} ${to.y}`;
              } else if (layout === "vertical") {
                const midY = (from.y + to.y) / 2;
                d = `M ${from.x} ${from.y} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.y}`;
              } else {
                const midX = (from.x + to.x) / 2;
                d = `M ${from.x} ${from.y} C ${midX} ${from.y}, ${midX} ${to.y}, ${to.x} ${to.y}`;
              }
              return (
                <path
                  key={index}
                  d={d}
                  fill="none"
                  stroke="var(--line)"
                  strokeWidth={1.6}
                />
              );
            })}

            {positioned.map((position) => {
              const { node } = position;
              const isRoot = position === positioned[0];
              const female = node.gender === "female";
              const stroke = isRoot ? "var(--accent)" : female ? "var(--brick)" : "var(--line)";
              const fill = isRoot
                ? "var(--accent-soft)"
                : female
                  ? "color-mix(in oklab, var(--brick) 10%, var(--surface))"
                  : "var(--surface)";
              return (
                <g
                  key={node.id}
                  data-tree-node
                  transform={`translate(${position.x - NODE_W / 2} ${position.y - NODE_H / 2})`}
                  role="link"
                  tabIndex={0}
                  aria-label={`${node.name}, ${node.title ?? "personaje bíblico"}`}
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
                    event.currentTarget.querySelector("rect")?.setAttribute("stroke-width", "1.4")
                  }
                >
                  <rect
                    width={NODE_W}
                    height={NODE_H}
                    rx={10}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={1.4}
                  />
                  <text
                    x={10}
                    y={18}
                    fontSize={11.5}
                    fontWeight={650}
                    fill="var(--fg)"
                    style={{ fontFamily: "var(--font-sans)" }}
                  >
                    {truncate(node.name, 19)}
                  </text>
                  <text
                    x={10}
                    y={33}
                    fontSize={9}
                    fill="var(--muted)"
                    style={{ fontFamily: "var(--font-sans)" }}
                  >
                    {nodeYearLabel(node)}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <p className="text-[11px] text-muted">
        Arrastra para desplazarte, usa la rueda o los botones para ampliar y pulsa un nodo para
        abrir la ficha. {positioned.length} nodos visibles.
      </p>
    </div>
  );
}
