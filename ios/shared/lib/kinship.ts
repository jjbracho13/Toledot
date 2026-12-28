import type { Graph } from "@/lib/queries";
import type { Person } from "@/db";

export type KinshipStep = {
  from: Person;
  to: Person;
  /** Cómo se llama «to» respecto de «from» */
  label: string;
};

export type KinshipResult = {
  steps: KinshipStep[];
  path: Person[];
  distance: number;
  summary: string;
};

/**
 * Encuentra la ruta más corta entre dos personas en el grafo familiar
 * (padres, hijos y cónyuges) mediante BFS. Devuelve la cadena y etiquetas.
 */
export function findKinship(
  graph: Graph,
  fromId: string,
  toId: string,
  maxDepth = 600,
): KinshipResult | null {
  if (!graph.byId.has(fromId) || !graph.byId.has(toId)) return null;

  type Link = { id: string; relation: "child" | "parent" | "spouse" };
  const neighbours = (id: string): Link[] => {
    const person = graph.byId.get(id);
    if (!person) return [];
    const links: Link[] = [];
    if (person.fatherId) links.push({ id: person.fatherId, relation: "parent" });
    if (person.motherId) links.push({ id: person.motherId, relation: "parent" });
    for (const child of graph.childrenOf.get(id) ?? []) {
      links.push({ id: child.id, relation: "child" });
    }
    for (const spouseId of graph.spousesOf.get(id) ?? []) {
      links.push({ id: spouseId, relation: "spouse" });
    }
    return links;
  };

  if (fromId === toId) {
    const person = graph.byId.get(fromId)!;
    return {
      steps: [],
      path: [person],
      distance: 0,
      summary:
        person.gender === "female"
          ? "Es la misma persona (identidad)."
          : "Es la misma persona (identidad).",
    };
  }

  const queue: { id: string; path: string[]; links: Link[] }[] = [
    { id: fromId, path: [fromId], links: [] },
  ];
  const visited = new Set<string>([fromId]);
  let found: { path: string[]; links: Link[] } | null = null;

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.path.length - 1 >= maxDepth) continue;
    for (const link of neighbours(current.id)) {
      if (visited.has(link.id)) continue;
      const next = {
        path: [...current.path, link.id],
        links: [...current.links, link],
      };
      if (link.id === toId) {
        found = next;
        queue.length = 0;
        break;
      }
      visited.add(link.id);
      queue.push({ ...next, id: link.id });
    }
    if (found) break;
  }

  if (!found) return null;
  const result = found as { path: string[]; links: Link[] };

  const path = result.path.map((id) => graph.byId.get(id)!);
  const steps: KinshipStep[] = result.links.map((link, index) => {
    const from = path[index];
    const to = path[index + 1];
    let label: string;
    if (link.relation === "parent") {
      label =
        link.id === from.fatherId
          ? "hijo/a de"
          : "hijo/a de";
    } else if (link.relation === "child") {
      label = to.gender === "female" ? "hija" : "hijo";
    } else {
      label = to.gender === "female" ? "esposa" : "esposo";
    }
    return { from, to, label };
  });

  // Resumen legible en términos de la relación de «to» respecto de «from».
  const summary = describeRelationship(steps, path);
  return { steps, path, distance: result.links.length, summary };
}

function describeRelationship(steps: KinshipStep[], path: Person[]): string {
  if (steps.length === 0) return "La misma persona.";
  const up = steps.filter((s) => s.label === "hijo/a de").length;
  const down = steps.filter((s) => s.label === "hijo" || s.label === "hija").length;
  const spouse = steps.filter((s) => s.label === "esposo" || s.label === "esposa").length;
  const target = path[path.length - 1];
  const female = target.gender === "female";

  if (up > 0 && down === 0 && spouse === 0) {
    const names = ["", "padre/madre", "abuelo/a", "bisabuelo/a", "tatarabuelo/a"];
    return `Es ${names[Math.min(up, 4)] ?? `${up}.º ascendiente`} de ${path[0].name}: ${up} ${up === 1 ? "generación" : "generaciones"} por encima.`;
  }
  if (down > 0 && up === 0 && spouse === 0) {
    const names = ["", "hijo/a", "nieto/a", "bisnieto/a", "tataranieto/a"];
    return `Es ${names[Math.min(down, 4)] ?? `${down}.º descendiente`} de ${path[0].name}: ${down} ${down === 1 ? "generación" : "generaciones"} por debajo.`;
  }
  if (up > 0 && down > 0 && spouse === 0) {
    return `Es pariente colateral de ${path[0].name}: ${up} ${up === 1 ? "generación" : "generaciones"} arriba y ${down} abajo hasta ${target.name}.`;
  }
  if (spouse === 1 && up === 0 && down === 0) {
    return female ? `Es la esposa de ${path[0].name}.` : `Es el esposo de ${path[0].name}.`;
  }
  return `Ruta de ${steps.length} ${steps.length === 1 ? "vínculo" : "vínculos"} familiares entre ${path[0].name} y ${target.name}.`;
}
