import { useState, type FormEvent } from "react";
import Link from "next/link";
import { GitBranch, GitCompareArrows, Network, Route } from "lucide-react";
import { findKinship } from "@/lib/kinship";
import { lineages, lineageById } from "@/data/lineages";
import { Breadcrumbs, PageHeader, PersonAvatar, Tag } from "@/components/ui";
import {
  UnifiedTree,
  type UnifiedTreeEdge,
  type UnifiedTreeNode,
} from "@/components/unified-tree";
import type { Person } from "@/db";
import { graph, peopleAlphabetical } from "../lib/data";
import { useRouter } from "../lib/router";

const DEPTH_OPTIONS = [3, 5, 7, 9, 12, 16, 20, 30, 60];

function edgeKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export function TreePage({ query }: { query: URLSearchParams }) {
  const { navigate } = useRouter();
  const people = peopleAlphabetical;
  const rawRoot = query.get("raiz") ?? "";
  const rootId = graph.byId.has(rawRoot) ? rawRoot : "adam";
  const rawLineage = query.get("linaje") ?? "";
  const lineage = lineageById.get(rawLineage) ?? null;
  const rawTestament = query.get("testamento") ?? "";
  const testament = rawTestament === "AT" || rawTestament === "NT" ? rawTestament : "";
  const parsedDepth = Number.parseInt(query.get("profundidad") || "9", 10);
  const depth = Number.isFinite(parsedDepth) ? Math.max(1, Math.min(60, parsedDepth)) : 9;
  const rawA = query.get("a") ?? "";
  const rawB = query.get("b") ?? "";
  const routeRequested = Boolean(rawA && rawB && graph.byId.has(rawA) && graph.byId.has(rawB));
  const route = routeRequested ? findKinship(graph, rawA, rawB) : null;

  const [linajeSel, setLinajeSel] = useState(lineage?.id ?? "");
  const [rootSel, setRootSel] = useState(rootId);
  const [depthSel, setDepthSel] = useState(String(depth));
  const [testamentSel, setTestamentSel] = useState(testament);
  const [aSel, setASel] = useState(rawA && graph.byId.has(rawA) ? rawA : "");
  const [bSel, setBSel] = useState(rawB && graph.byId.has(rawB) ? rawB : "");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (linajeSel) params.set("linaje", linajeSel);
    else {
      if (rootSel && rootSel !== "adam") params.set("raiz", rootSel);
      if (depthSel && depthSel !== "9") params.set("profundidad", depthSel);
    }
    if (testamentSel) params.set("testamento", testamentSel);
    if (aSel && bSel) {
      params.set("a", aSel);
      params.set("b", bSel);
    }
    const text = params.toString();
    navigate(text ? `/arbol?${text}` : "/arbol");
  }

  // Capa (generación) de cada personaje: columna curada o deducida de sus padres.
  const maxGeneration = Math.max(1, ...graph.rows.map((person) => person.generation ?? 1));
  const layers = new Map<string, number>();
  for (const person of graph.rows) {
    if (person.generation != null) layers.set(person.id, Math.max(0, person.generation - 1));
  }
  const visiting = new Set<string>();
  const resolveLayer = (id: string): number => {
    const known = layers.get(id);
    if (known != null) return known;
    if (visiting.has(id)) return maxGeneration;
    visiting.add(id);
    const person = graph.byId.get(id);
    let layer = maxGeneration;
    if (person) {
      const parentLayers: number[] = [];
      if (person.fatherId && graph.byId.has(person.fatherId)) {
        parentLayers.push(resolveLayer(person.fatherId));
      }
      if (person.motherId && graph.byId.has(person.motherId)) {
        parentLayers.push(resolveLayer(person.motherId));
      }
      if (parentLayers.length > 0) layer = Math.max(...parentLayers) + 1;
    }
    visiting.delete(id);
    layers.set(id, layer);
    return layer;
  };

  const visibleIds = new Set<string>();
  if (lineage) {
    for (const id of lineage.people) {
      if (graph.byId.has(id)) visibleIds.add(id);
    }
  } else {
    const queue: { id: string; distance: number }[] = [{ id: rootId, distance: 0 }];
    visibleIds.add(rootId);
    while (queue.length > 0) {
      const current = queue.shift()!;
      if (current.distance >= depth) continue;
      for (const child of graph.childrenOf.get(current.id) ?? []) {
        if (visibleIds.has(child.id)) continue;
        visibleIds.add(child.id);
        queue.push({ id: child.id, distance: current.distance + 1 });
      }
    }
  }
  if (testament) {
    for (const id of [...visibleIds]) {
      if (graph.byId.get(id)?.testament !== testament) visibleIds.delete(id);
    }
  }

  const routeNodeIds: string[] = [];
  const routeEdgeKeys: string[] = [];
  if (route) {
    const pathIds = [rawA, ...route.steps.map((step) => step.to.id)];
    for (const id of pathIds) {
      routeNodeIds.push(id);
      visibleIds.add(id);
    }
    for (const step of route.steps) {
      routeEdgeKeys.push(edgeKey(step.from.id, step.to.id));
    }
  }

  const nodes: UnifiedTreeNode[] = [...visibleIds]
    .map((id) => graph.byId.get(id))
    .filter((person): person is Person => Boolean(person))
    .map((person) => ({
      id: person.id,
      name: person.name,
      gender: person.gender,
      title: person.title,
      layer: resolveLayer(person.id),
      birthYear: person.birthYear,
      ageAtDeath: person.ageAtDeath,
      ageEstimated: person.ageEstimated,
      testament: person.testament,
    }));

  const edges: UnifiedTreeEdge[] = [];
  for (const node of nodes) {
    const person = graph.byId.get(node.id);
    if (!person) continue;
    for (const parentId of [person.fatherId, person.motherId]) {
      if (!parentId || !visibleIds.has(parentId)) continue;
      edges.push({ from: parentId, to: person.id, key: edgeKey(parentId, person.id) });
    }
  }

  const lineagePeople = lineage ? lineage.people.filter((id) => graph.byId.has(id)).length : 0;
  const depthOptions = DEPTH_OPTIONS.includes(depth)
    ? DEPTH_OPTIONS
    : [...DEPTH_OPTIONS, depth].sort((a, b) => a - b);

  return (
    <>
      <div className="border-b border-line/70 bg-surface/40">
        <div className="container-page py-6">
          <Breadcrumbs
            items={[
              { href: "/", label: "Inicio" },
              { href: "/genealogias", label: "Genealogías" },
              { label: "Árbol unificado" },
            ]}
          />
        </div>
      </div>

      <PageHeader
        eyebrow="Red familiar completa"
        title="Árbol genealógico unificado"
        description="Visualiza la red de padres e hijos como un solo mapa por generaciones. Filtra por linaje o por descendencia desde un personaje, y destaca la ruta familiar entre dos personas."
      />

      <section className="container-page py-8">
        <form onSubmit={submit} className="card space-y-4 p-4 md:p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">Linaje</span>
              <select
                value={linajeSel}
                onChange={(event) => setLinajeSel(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-accent/60"
              >
                <option value="">Sin filtro (descendientes de la raíz)</option>
                {lineages.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                Personaje raíz
              </span>
              <select
                value={rootSel}
                onChange={(event) => setRootSel(event.target.value)}
                disabled={Boolean(linajeSel)}
                className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-accent/60 disabled:opacity-50"
              >
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name} {person.title ? `— ${person.title}` : ""} (
                    {person.testament === "NT" ? "NT" : "AT"})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                Profundidad de descendencia
              </span>
              <select
                value={depthSel}
                onChange={(event) => setDepthSel(event.target.value)}
                disabled={Boolean(linajeSel)}
                className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-accent/60 disabled:opacity-50"
              >
                {depthOptions.map((value) => (
                  <option key={value} value={value}>
                    {value >= 60 ? "Toda la descendencia" : `${value} generaciones`}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                Testamento
              </span>
              <select
                value={testamentSel}
                onChange={(event) => setTestamentSel(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-accent/60"
              >
                <option value="">Ambos</option>
                <option value="AT">Antiguo Testamento</option>
                <option value="NT">Nuevo Testamento</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-line/70 pt-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                Resaltar ruta: desde
              </span>
              <select
                value={aSel}
                onChange={(event) => setASel(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-accent/60"
              >
                <option value="">Sin ruta</option>
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name} {person.title ? `— ${person.title}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                Resaltar ruta: hasta
              </span>
              <select
                value={bSel}
                onChange={(event) => setBSel(event.target.value)}
                className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none focus:border-accent/60"
              >
                <option value="">Sin ruta</option>
                {people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name} {person.title ? `— ${person.title}` : ""}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-white transition hover:brightness-110"
            >
              <Network className="size-4" />
              Ver árbol
            </button>
          </div>
          <p className="text-[11px] leading-relaxed text-muted">
            El linaje tiene prioridad sobre la raíz y la profundidad. Si indicas una ruta, sus
            personajes se añaden siempre al árbol aunque queden fuera del filtro.
          </p>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>Ejemplos:</span>
          <Link href="/arbol?raiz=adam&profundidad=9" className="chip hover:border-accent/40 hover:text-accent">
            Desde Adán (9 generaciones)
          </Link>
          <Link href="/arbol?linaje=adan-a-noe" className="chip hover:border-accent/40 hover:text-accent">
            Linaje de Adán a Noé
          </Link>
          <Link href="/arbol?raiz=david&profundidad=15" className="chip hover:border-accent/40 hover:text-accent">
            Descendencia de David
          </Link>
          <Link
            href="/arbol?raiz=adam&profundidad=9&a=rut&b=david"
            className="chip hover:border-accent/40 hover:text-accent"
          >
            Ruta Rut → David
          </Link>
        </div>

        {routeRequested && !route && (
          <p className="mt-6 rounded-xl border border-brick/30 bg-brick/5 px-4 py-3 text-sm text-brick">
            No se encontró una ruta familiar entre los personajes seleccionados.
          </p>
        )}

        {route && (
          <div className="mt-6 card overflow-hidden">
            <div className="border-b border-line/70 bg-accent-soft/30 p-4 md:p-5">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
                <Route className="size-4" />
                Ruta destacada
              </div>
              <p className="mt-2 font-display text-lg font-semibold leading-snug md:text-xl">
                {route.summary}
              </p>
              <p className="mt-1 text-xs text-muted">
                {route.distance === 0
                  ? "Misma persona."
                  : `${route.distance} ${route.distance === 1 ? "vínculo" : "vínculos"} en la ruta más corta.`}{" "}
                <Link
                  href={`/parentesco?a=${encodeURIComponent(rawA)}&b=${encodeURIComponent(rawB)}`}
                  className="font-semibold text-accent hover:underline"
                >
                  Ver el paso a paso
                </Link>
              </p>
            </div>
            {route.steps.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 p-4 text-xs md:p-5">
                <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
                  <PersonAvatar
                    name={graph.byId.get(rawA)!.name}
                    gender={graph.byId.get(rawA)!.gender}
                    size="sm"
                  />
                  {graph.byId.get(rawA)!.name}
                </span>
                {route.steps.map((step, index) => (
                  <span key={index} className="inline-flex items-center gap-2">
                    <span className="text-muted">→</span>
                    <Tag tone="accent">{step.label}</Tag>
                    <span className="text-muted">→</span>
                    <Link href={`/persona/${step.to.id}`} className="font-semibold hover:text-accent">
                      {step.to.name}
                    </Link>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
              <GitBranch className="size-4 text-accent" />
              {lineage ? lineage.name : `Descendencia de ${graph.byId.get(rootId)?.name ?? "Adán"}`}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-surface ring-1 ring-line" /> Varón
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-brick/20 ring-1 ring-brick/60" /> Mujer
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-accent-soft ring-1 ring-accent" /> Ruta
              </span>
            </div>
          </div>
          {lineage && (
            <p className="mb-3 text-xs text-muted">
              {lineage.description} ({lineage.citation} · {lineagePeople} eslabones en los datos)
            </p>
          )}
          <UnifiedTree
            nodes={nodes}
            edges={edges}
            routeNodeIds={routeNodeIds}
            routeEdgeKeys={routeEdgeKeys}
          />
        </div>

        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
          <GitCompareArrows className="mt-0.5 size-4 shrink-0 text-accent" />
          <span>
            Cada columna horizontal es una generación. Las líneas conectan a los padres con sus
            hijos; si un personaje tiene padre y madre registrados aparecen ambos vínculos. Para
            estudiar un linaje concreto usa los filtros o abre las{" "}
            <Link href="/genealogias" className="font-semibold text-accent hover:underline">
              genealogías paralelas
            </Link>
            .
          </span>
        </p>
      </section>
    </>
  );
}
