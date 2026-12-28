import { allEvents, allPeople, buildSearchText, lineages } from "@/data";
import { places, placesForPerson } from "@/data/places";
import { studyPlans } from "@/data/study-plans";
import type { Person } from "@/db";
import type { SeedPerson } from "@/data/types";
import type { Graph } from "@/lib/queries";
import { normalizeText } from "@/lib/utils";
import { searchPeople } from "./search";

/**
 * Adaptador de datos offline: replica el sembrado de la base de datos
 * (años deducidos, matrimonios, citas y grafo familiar) en memoria.
 */

type Years = { birthYear?: number; deathYear?: number };

function computeYears(people: SeedPerson[]): Map<string, Years> {
  const byId = new Map(people.map((p) => [p.id, p]));
  const years = new Map<string, Years>();
  for (const p of people) {
    years.set(p.id, { birthYear: p.birthYear });
  }

  // Propagación de años de nacimiento por la edad de engendramiento.
  for (let pass = 0; pass < 40; pass++) {
    let changed = false;
    for (const p of people) {
      const current = years.get(p.id)!;
      if (current.birthYear == null && p.father && p.ageAtFatherhood != null) {
        const fatherYears = years.get(p.father);
        if (fatherYears?.birthYear != null) {
          current.birthYear = fatherYears.birthYear + p.ageAtFatherhood;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  for (const p of people) {
    const y = years.get(p.id)!;
    if (y.deathYear == null && y.birthYear != null && p.ageAtDeath != null) {
      y.deathYear = y.birthYear + p.ageAtDeath;
    }
    if (y.birthYear == null && byId.has(p.father ?? "")) {
      // Sin datos suficientes: se deja nulo.
    }
  }

  return years;
}

const yearsById = computeYears(allPeople);

/** Filas de personajes con la misma forma que la tabla `people`. */
export const peopleRows: Person[] = allPeople.map((p) => {
  const years = yearsById.get(p.id)!;
  return {
    id: p.id,
    name: p.name,
    altNames: p.altNames ?? [],
    gender: p.gender ?? "male",
    title: p.title ?? null,
    meaning: p.meaning ?? null,
    description: p.description ?? null,
    nation: p.nation ?? null,
    tribe: p.tribe ?? null,
    testament: p.testament ?? "AT",
    generation: p.generation ?? null,
    birthYear: years.birthYear ?? null,
    deathYear: years.deathYear ?? null,
    ageAtDeath: p.ageAtDeath ?? null,
    ageAtFatherhood: p.ageAtFatherhood ?? null,
    ageEstimated: p.ageEstimated ?? false,
    fatherId: p.father ?? null,
    motherId: p.mother ?? null,
    tags: p.tags ?? [],
    disambiguation: p.disambiguation ?? null,
    sortOrder: p.sortOrder ?? 0,
    messiahLine: p.messiahLine ?? false,
    isAncestorHead: p.isAncestorHead ?? false,
    searchText: buildSearchText(p),
  };
});

const spouseByPerson = new Map(allPeople.map((p) => [p.id, p.spouses ?? []]));

function buildGraph(rows: Person[]): Graph {
  const byId = new Map(rows.map((p) => [p.id, p]));
  const childrenOf = new Map<string, Person[]>();
  const spousesOf = new Map<string, string[]>();

  for (const p of rows) {
    for (const parentId of [p.fatherId, p.motherId]) {
      if (!parentId) continue;
      const list = childrenOf.get(parentId) ?? [];
      list.push(p);
      childrenOf.set(parentId, list);
    }
  }
  for (const list of childrenOf.values()) {
    list.sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      if (a.birthYear != null && b.birthYear != null) return a.birthYear - b.birthYear;
      return a.name.localeCompare(b.name, "es");
    });
  }

  const seenMarriages = new Set<string>();
  for (const p of rows) {
    for (const spouseId of spouseByPerson.get(p.id) ?? []) {
      const key = [p.id, spouseId].sort().join("|");
      if (seenMarriages.has(key)) continue;
      if (!byId.has(spouseId)) continue;
      seenMarriages.add(key);
      spousesOf.set(p.id, [...(spousesOf.get(p.id) ?? []), spouseId]);
      spousesOf.set(spouseId, [...(spousesOf.get(spouseId) ?? []), p.id]);
    }
  }

  return { rows, byId, childrenOf, spousesOf };
}

export const graph: Graph = buildGraph(peopleRows);

export type OfflineCitation = {
  id: number;
  personId: string;
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd: number | null;
  note: string | null;
  sortOrder: number;
};

export const citationsByPerson = new Map<string, OfflineCitation[]>();
let citationId = 1;
for (const p of allPeople) {
  const list: OfflineCitation[] = p.citations.map((citation, index) => ({
    id: citationId++,
    personId: p.id,
    book: citation.book,
    chapter: citation.chapter,
    verseStart: citation.verseStart,
    verseEnd: citation.verseEnd ?? null,
    note: citation.note ?? null,
    sortOrder: index,
  }));
  citationsByPerson.set(p.id, list);
}

export type OfflineEvent = {
  id: string;
  title: string;
  description: string | null;
  yearAm: number | null;
  yearLabel: string;
  era: string;
  category: string;
  book: string | null;
  chapter: number | null;
  verseStart: number | null;
  verseEnd: number | null;
  sortOrder: number;
};

export const events: OfflineEvent[] = allEvents.map((event, index) => ({
  id: event.id,
  title: event.title,
  description: event.description ?? null,
  yearAm: event.yearAm ?? null,
  yearLabel: event.yearLabel,
  era: event.era,
  category: event.category,
  book: event.book ?? null,
  chapter: event.chapter ?? null,
  verseStart: event.verseStart ?? null,
  verseEnd: event.verseEnd ?? null,
  sortOrder: event.sortOrder ?? index,
}));

export const marriagesCount = (() => {
  const pairs = new Set<string>();
  for (const p of peopleRows) {
    for (const spouseId of spouseByPerson.get(p.id) ?? []) {
      if (graph.byId.has(spouseId)) pairs.add([p.id, spouseId].sort().join("|"));
    }
  }
  return pairs.size;
})();

export const totalCitations = citationId - 1;

export { lineages, places, placesForPerson, studyPlans };
export { allEvents, allPeople };
export type { Person };

/** Lista de personajes ordenada alfabéticamente para selectores. */
export const peopleAlphabetical: Person[] = [...peopleRows].sort((a, b) =>
  a.name.localeCompare(b.name, "es"),
);

/** Etiquetas temáticas con su número de personajes. */
export const tagCounts: { tag: string; count: number }[] = (() => {
  const counts = new Map<string, number>();
  for (const p of peopleRows) {
    for (const tag of p.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "es"));
})();

/** Primeras letras disponibles en el directorio. */
export const availableInitials: string[] = [...new Set(
  peopleRows.map((p) => normalizeText(p.name).charAt(0).toUpperCase()).filter(Boolean),
)].sort((a, b) => a.localeCompare(b, "es"));


/* ------------------------------------------------------------------ */
/*  Consultas en memoria equivalentes a `src/lib/queries.ts`           */
/* ------------------------------------------------------------------ */

export type AncestorNode = {
  person: Person;
  father?: AncestorNode;
  mother?: AncestorNode;
};

export type DescendantNode = {
  person: Person;
  children: DescendantNode[];
};

export function buildAncestorNode(
  id: string,
  g: Graph,
  depth: number,
  seen: Set<string>,
): AncestorNode | undefined {
  if (depth < 0 || seen.has(id)) return undefined;
  const person = g.byId.get(id);
  if (!person) return undefined;
  seen.add(id);
  return {
    person,
    father: person.fatherId ? buildAncestorNode(person.fatherId, g, depth - 1, seen) : undefined,
    mother: person.motherId ? buildAncestorNode(person.motherId, g, depth - 1, seen) : undefined,
  };
}

export function ancestorChain(person: Person, g: Graph, max = 80): Person[] {
  const chain: Person[] = [];
  const seen = new Set<string>();
  let current: Person | undefined = person;
  while (current && chain.length < max) {
    const parentId = current.fatherId ?? current.motherId;
    if (!parentId || seen.has(parentId)) break;
    const parent = g.byId.get(parentId);
    if (!parent) break;
    seen.add(parent.id);
    chain.push(parent);
    current = parent;
  }
  return chain;
}

export function descendantTree(person: Person, g: Graph, depth = 3): DescendantNode {
  const children = depth <= 0 ? [] : (g.childrenOf.get(person.id) ?? []);
  return {
    person,
    children: children.map((child) => descendantTree(child, g, depth - 1)),
  };
}

export function countDescendants(person: Person, g: Graph): number {
  const seen = new Set<string>();
  const stack = [...(g.childrenOf.get(person.id) ?? [])];
  while (stack.length) {
    const next = stack.pop()!;
    if (seen.has(next.id)) continue;
    seen.add(next.id);
    stack.push(...(g.childrenOf.get(next.id) ?? []));
  }
  return seen.size;
}

export function siblingsOf(person: Person, g: Graph): Person[] {
  if (!person.fatherId && !person.motherId) return [];
  return g.rows
    .filter(
      (candidate) =>
        candidate.id !== person.id &&
        ((person.fatherId != null && candidate.fatherId === person.fatherId) ||
          (person.motherId != null && candidate.motherId === person.motherId)),
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function ancestorLevels(person: Person, g: Graph, maxDepth = 4): Person[][] {
  const levels: Person[][] = [];
  const seen = new Set<string>([person.id]);
  let current: Person[] = [person];
  for (let depth = 0; depth < maxDepth; depth++) {
    const next: Person[] = [];
    for (const node of current) {
      for (const parentId of [node.fatherId, node.motherId]) {
        if (!parentId || seen.has(parentId)) continue;
        const parent = g.byId.get(parentId);
        if (!parent) continue;
        seen.add(parent.id);
        next.push(parent);
      }
    }
    if (next.length === 0) break;
    next.sort((a, b) => a.sortOrder - b.sortOrder);
    levels.push(next);
    current = next;
  }
  return levels;
}

export function getStats() {
  const withAgeRows = peopleRows.filter((p) => p.ageAtDeath != null);
  const avgAge =
    withAgeRows.length > 0
      ? Math.round(
          (withAgeRows.reduce((sum, p) => sum + (p.ageAtDeath ?? 0), 0) / withAgeRows.length) * 10,
        ) / 10
      : 0;
  const maxAge = withAgeRows.reduce((max, p) => Math.max(max, p.ageAtDeath ?? 0), 0);
  const oldest = [...withAgeRows]
    .sort((a, b) => (b.ageAtDeath ?? 0) - (a.ageAtDeath ?? 0))
    .slice(0, 12);
  const youngest = withAgeRows
    .filter((p) => (p.ageAtDeath ?? 0) >= 20)
    .sort((a, b) => (a.ageAtDeath ?? 0) - (b.ageAtDeath ?? 0))
    .slice(0, 8);

  const byTestament = ["AT", "NT"].map((testament) => ({
    testament,
    count: peopleRows.filter((p) => p.testament === testament).length,
  }));

  const generationCounts = new Map<number, number>();
  for (const p of peopleRows) {
    if (p.generation == null) continue;
    generationCounts.set(p.generation, (generationCounts.get(p.generation) ?? 0) + 1);
  }
  const byGeneration = [...generationCounts.entries()]
    .map(([generation, count]) => ({ generation, count }))
    .sort((a, b) => a.generation - b.generation);

  const tribeCounts = new Map<string, number>();
  for (const p of peopleRows) {
    if (!p.tribe) continue;
    tribeCounts.set(p.tribe, (tribeCounts.get(p.tribe) ?? 0) + 1);
  }
  const tribes = [...tribeCounts.entries()]
    .map(([tribe, count]) => ({ tribe, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 16);

  const mostChildren = graph.rows
    .map((person) => ({ person, children: (graph.childrenOf.get(person.id) ?? []).length }))
    .filter((item) => item.children > 0)
    .sort((a, b) => b.children - a.children)
    .slice(0, 10);

  return {
    counts: {
      people: peopleRows.length,
      withAge: withAgeRows.length,
      avgAge,
      maxAge,
      citations: totalCitations,
      marriages: marriagesCount,
      events: events.length,
    },
    oldest,
    youngest,
    byTestament,
    byGeneration,
    tribes,
    mostChildren,
  };
}

export type PersonSearchOptions = {
  q?: string;
  testament?: string;
  gender?: string;
  onlyAges?: boolean;
  tag?: string;
  orderBy?: "relevance" | "name" | "birth" | "longevity";
  limit?: number;
};

/** Ordena y filtra personajes por los filtros del directorio (con búsqueda tolerante). */
export function listPeople(options: PersonSearchOptions = {}): Person[] {
  let rows = [...peopleRows];
  if (options.testament) rows = rows.filter((p) => p.testament === options.testament);
  if (options.gender) rows = rows.filter((p) => p.gender === options.gender);
  if (options.onlyAges) rows = rows.filter((p) => p.ageAtDeath != null);
  if (options.tag) rows = rows.filter((p) => p.tags.includes(options.tag!));

  const query = options.q?.trim() ?? "";
  const order = options.orderBy ?? (query.length >= 2 ? "relevance" : "name");
  let result: Person[];

  if (query.length >= 2) {
    const outcome = searchPeople(rows, query, {
      order:
        order === "name"
          ? "nombre"
          : order === "birth"
            ? "nacimiento"
            : order === "longevity"
              ? "longevidad"
              : "relevancia",
    });
    result = outcome.results.map((item) => item.person);
  } else if (order === "birth") {
    result = rows.sort(
      (a, b) =>
        (a.birthYear ?? Number.POSITIVE_INFINITY) - (b.birthYear ?? Number.POSITIVE_INFINITY) ||
        a.name.localeCompare(b.name, "es"),
    );
  } else if (order === "longevity") {
    result = rows.sort(
      (a, b) =>
        (b.ageAtDeath ?? -Infinity) - (a.ageAtDeath ?? -Infinity) ||
        a.name.localeCompare(b.name, "es"),
    );
  } else {
    result = rows.sort((a, b) => a.name.localeCompare(b.name, "es"));
  }
  return options.limit != null ? result.slice(0, options.limit) : result;
}

export { lineageById } from "@/data/lineages";
export { placeById } from "@/data/places";
export { studyPlanById } from "@/data/study-plans";
