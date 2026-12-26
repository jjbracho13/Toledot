import type { Person } from "@/db";
import { normalizeText } from "@/lib/utils";
import type { Bible } from "./bible";
import { versesForCitation } from "./bible";
import {
  ancestorChain,
  ancestorLevels,
  buildAncestorNode,
  citationsByPerson,
  countDescendants,
  descendantTree,
  graph,
  peopleRows,
  siblingsOf,
  type AncestorNode,
  type DescendantNode,
  type OfflineCitation,
} from "./data";

export type CitationWithVerses = OfflineCitation & {
  verses: { verse: number; text: string }[];
};

export type PersonProfile = {
  person: Person;
  citations: CitationWithVerses[];
  father: Person | null;
  mother: Person | null;
  spouses: Person[];
  children: Person[];
  siblings: Person[];
  ancestors: AncestorNode | null;
  ancestorLevels: Person[][];
  descendants: DescendantNode;
  ancestorChain: Person[];
  descendantsCount: number;
  homonyms: Person[];
};

export function getPersonProfile(id: string, bible: Bible | null): PersonProfile | null {
  const person = graph.byId.get(id);
  if (!person) return null;

  const personCitations = citationsByPerson.get(id) ?? [];
  const citations: CitationWithVerses[] = personCitations.map((citation) => ({
    ...citation,
    verses: bible ? versesForCitation(bible, citation) : [],
  }));

  const spouseIds = graph.spousesOf.get(id) ?? [];
  const spouses = spouseIds
    .map((spouseId) => graph.byId.get(spouseId))
    .filter((p): p is Person => Boolean(p));
  const siblings = siblingsOf(person, graph);
  const parentId = person.fatherId ?? person.motherId ?? null;
  const ancestors = parentId ? buildAncestorNode(parentId, graph, 3, new Set([id])) ?? null : null;

  return {
    person,
    citations,
    father: person.fatherId ? graph.byId.get(person.fatherId) ?? null : null,
    mother: person.motherId ? graph.byId.get(person.motherId) ?? null : null,
    spouses,
    children: graph.childrenOf.get(id) ?? [],
    siblings,
    ancestors,
    ancestorLevels: ancestorLevels(person, graph, 4),
    descendants: descendantTree(person, graph, 3),
    ancestorChain: ancestorChain(person, graph),
    descendantsCount: countDescendants(person, graph),
    homonyms: peopleRows
      .filter(
        (candidate) =>
          candidate.id !== person.id && normalizeText(candidate.name) === normalizeText(person.name),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder),
  };
}
