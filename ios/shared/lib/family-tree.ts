import type { Graph } from "@/lib/queries";

export type FamilyTreeNode = {
  id: string;
  name: string;
  gender: string;
  title: string | null;
  birthYear: number | null;
  deathYear: number | null;
  ageAtDeath: number | null;
  ageEstimated: boolean;
  children: FamilyTreeNode[];
};

function toNode(person: {
  id: string;
  name: string;
  gender: string;
  title: string | null;
  birthYear: number | null;
  deathYear: number | null;
  ageAtDeath: number | null;
  ageEstimated: boolean;
}): FamilyTreeNode {
  return {
    id: person.id,
    name: person.name,
    gender: person.gender,
    title: person.title,
    birthYear: person.birthYear,
    deathYear: person.deathYear,
    ageAtDeath: person.ageAtDeath,
    ageEstimated: person.ageEstimated,
    children: [],
  };
}

/** Árbol de ascendencia (padres y madres) con presupuesto de nodos. */
export function buildAncestorTree(
  rootId: string,
  graph: Graph,
  depth = 4,
): FamilyTreeNode | null {
  const root = graph.byId.get(rootId);
  if (!root) return null;
  const budget = { left: 90 };
  const seen = new Set<string>([rootId]);

  function build(id: string, remaining: number): FamilyTreeNode | null {
    const person = graph.byId.get(id);
    if (!person || budget.left <= 0) return null;
    budget.left -= 1;
    const node = toNode(person);
    if (remaining > 0) {
      for (const parentId of [person.fatherId, person.motherId]) {
        if (!parentId || seen.has(parentId)) continue;
        seen.add(parentId);
        const child = build(parentId, remaining - 1);
        if (child) node.children.push(child);
      }
    }
    return node;
  }

  return build(rootId, depth);
}

/** Árbol de descendencia con presupuesto de nodos. */
export function buildDescendantTree(
  rootId: string,
  graph: Graph,
  depth = 4,
): FamilyTreeNode | null {
  const root = graph.byId.get(rootId);
  if (!root) return null;
  const budget = { left: 90 };
  const seen = new Set<string>([rootId]);

  function build(id: string, remaining: number): FamilyTreeNode | null {
    const person = graph.byId.get(id);
    if (!person || budget.left <= 0) return null;
    budget.left -= 1;
    const node = toNode(person);
    if (remaining > 0) {
      for (const child of graph.childrenOf.get(id) ?? []) {
        if (seen.has(child.id) || budget.left <= 0) continue;
        seen.add(child.id);
        const branch = build(child.id, remaining - 1);
        if (branch) node.children.push(branch);
      }
    }
    return node;
  }

  return build(rootId, depth);
}
