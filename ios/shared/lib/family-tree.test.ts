import { describe, expect, it } from "vitest";
import { buildAncestorTree, buildDescendantTree } from "@/lib/family-tree";
import type { Graph } from "@/lib/queries";
import type { Person } from "@/db";

function person(id: string, fatherId: string | null = null): Person {
  return {
    id,
    name: id,
    altNames: [],
    gender: "male",
    title: null,
    meaning: null,
    description: null,
    nation: null,
    tribe: null,
    testament: "AT",
    generation: null,
    birthYear: null,
    deathYear: null,
    ageAtDeath: null,
    ageAtFatherhood: null,
    ageEstimated: false,
    fatherId,
    motherId: null,
    tags: [],
    disambiguation: null,
    sortOrder: 0,
    messiahLine: false,
    isAncestorHead: false,
    searchText: "",
  };
}

const rows = [person("a"), person("b", "a"), person("c", "b"), person("d", "b")];
const byId = new Map(rows.map((p) => [p.id, p]));
const childrenOf = new Map<string, Person[]>();
for (const p of rows) {
  if (p.fatherId) childrenOf.set(p.fatherId, [...(childrenOf.get(p.fatherId) ?? []), p]);
}
const graph: Graph = { rows, byId, childrenOf, spousesOf: new Map() };

describe("árbol familiar", () => {
  it("construye ascendencia con presupuesto de nodos", () => {
    const tree = buildAncestorTree("c", graph, 4);
    expect(tree?.name).toBe("c");
    expect(tree?.children[0].name).toBe("b");
    expect(tree?.children[0].children[0].name).toBe("a");
    expect(tree?.children[0].children[0].children).toHaveLength(0);
  });

  it("construye descendencia en ramas", () => {
    const tree = buildDescendantTree("a", graph, 4);
    expect(tree?.name).toBe("a");
    expect(tree?.children.map((c) => c.name)).toEqual(["b"]);
    expect(tree?.children[0].children.map((c) => c.name)).toEqual(["c", "d"]);
  });

  it("devuelve null para personajes inexistentes", () => {
    expect(buildAncestorTree("z", graph)).toBeNull();
    expect(buildDescendantTree("z", graph)).toBeNull();
  });
});
