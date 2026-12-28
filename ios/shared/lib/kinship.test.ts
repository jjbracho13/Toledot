import { describe, expect, it } from "vitest";
import { findKinship } from "@/lib/kinship";
import type { Graph } from "@/lib/queries";
import type { Person } from "@/db";

function person(id: string, gender: "male" | "female", father: string | null = null): Person {
  return {
    id,
    name: id,
    altNames: [],
    gender,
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
    fatherId: father,
    motherId: null,
    tags: [],
    disambiguation: null,
    sortOrder: 0,
    messiahLine: false,
    isAncestorHead: false,
    searchText: "",
  };
}

function makeGraph(people: Person[], couples: [string, string][] = []): Graph {
  const rows = people;
  const byId = new Map(rows.map((p) => [p.id, p]));
  const childrenOf = new Map<string, Person[]>();
  const spousesOf = new Map<string, string[]>();
  for (const p of rows) {
    for (const parentId of [p.fatherId, p.motherId]) {
      if (!parentId) continue;
      childrenOf.set(parentId, [...(childrenOf.get(parentId) ?? []), p]);
    }
  }
  for (const [a, b] of couples) {
    spousesOf.set(a, [...(spousesOf.get(a) ?? []), b]);
    spousesOf.set(b, [...(spousesOf.get(b) ?? []), a]);
  }
  return { rows, byId, childrenOf, spousesOf };
}

const abraham = person("abraham", "male");
const isaac = person("isaac", "male", "abraham");
const jacob = person("jacob", "male", "isaac");
const juda = person("juda", "male", "jacob");
const sara = person("sara", "female");
const graph = makeGraph([abraham, sara, isaac, jacob, juda], [["abraham", "sara"]]);

describe("calculadora de parentesco", () => {
  it("reconoce la identidad", () => {
    const result = findKinship(graph, "abraham", "abraham");
    expect(result?.distance).toBe(0);
    expect(result?.summary).toContain("misma persona");
  });

  it("encuentra abuelo y bisabuelo en la ruta más corta", () => {
    const result = findKinship(graph, "juda", "abraham");
    expect(result?.distance).toBe(3);
    expect(result?.path.map((p) => p.id)).toEqual(["juda", "jacob", "isaac", "abraham"]);
    expect(result?.summary).toContain("bisabuelo");
  });

  it("describe la descendencia", () => {
    const result = findKinship(graph, "abraham", "juda");
    expect(result?.summary).toContain("bisnieto");
  });

  it("conecta cónyuges y familia política", () => {
    const spouse = findKinship(graph, "sara", "abraham");
    expect(spouse?.distance).toBe(1);
    const politics = findKinship(graph, "sara", "isaac");
    expect(politics?.distance).toBe(2);
    expect(politics?.path.map((p) => p.id)).toEqual(["sara", "abraham", "isaac"]);
  });

  it("devuelve null si no hay ruta", () => {
    const isolated = person("otro", "male");
    const graph2 = makeGraph([...graph.rows, isolated]);
    expect(findKinship(graph2, "abraham", "otro")).toBeNull();
    expect(findKinship(graph2, "abraham", "inexistente")).toBeNull();
  });
});
