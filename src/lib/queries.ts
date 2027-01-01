import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, inArray, ne, or, sql, type SQL } from "drizzle-orm";
import { db, citations, events, marriages, people, verses, type BibleVerse, type Person } from "@/db";
import type { BibleBook } from "@/data/bible";
import { escapeLike, normalizeText } from "@/lib/utils";
import { parseBibleReference } from "@/lib/bible-reference";
import { formatNumberList } from "@/lib/verse-filters";
import { buildVocabulary, correctTokens, editDistance, maxFuzzyEdits } from "@/lib/fuzzy";
import {
  stripQuoteWrappers,
  verseSearchPhrase,
  verseSearchTokens,
} from "@/lib/search-query";

export type Graph = {
  rows: Person[];
  byId: Map<string, Person>;
  childrenOf: Map<string, Person[]>;
  spousesOf: Map<string, string[]>;
};

/** Carga el grafo completo de personajes (conjunto pequeño: cientos de filas). */
export const getGraph = cache(async (): Promise<Graph> => {
  const [rows, marriageRows] = await Promise.all([
    db.select().from(people),
    db.select().from(marriages).orderBy(asc(marriages.sortOrder)),
  ]);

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
  for (const m of marriageRows) {
    if (!byId.has(m.husbandId) || !byId.has(m.wifeId)) continue;
    spousesOf.set(m.husbandId, [...(spousesOf.get(m.husbandId) ?? []), m.wifeId]);
    spousesOf.set(m.wifeId, [...(spousesOf.get(m.wifeId) ?? []), m.husbandId]);
  }

  return { rows, byId, childrenOf, spousesOf };
});

export type AncestorNode = {
  person: Person;
  father?: AncestorNode;
  mother?: AncestorNode;
};

function buildAncestorNode(
  id: string,
  graph: Graph,
  depth: number,
  seen: Set<string>,
): AncestorNode | undefined {
  if (depth < 0 || seen.has(id)) return undefined;
  const person = graph.byId.get(id);
  if (!person) return undefined;
  seen.add(id);
  return {
    person,
    father: person.fatherId
      ? buildAncestorNode(person.fatherId, graph, depth - 1, seen)
      : undefined,
    mother: person.motherId
      ? buildAncestorNode(person.motherId, graph, depth - 1, seen)
      : undefined,
  };
}

/** Cadena de ancestros por la línea paterna (o materna si falta el padre). */
export function ancestorChain(person: Person, graph: Graph, max = 80): Person[] {
  const chain: Person[] = [];
  const seen = new Set<string>();
  let current: Person | undefined = person;
  while (current && chain.length < max) {
    const parentId = current.fatherId ?? current.motherId;
    if (!parentId || seen.has(parentId)) break;
    const parent = graph.byId.get(parentId);
    if (!parent) break;
    seen.add(parent.id);
    chain.push(parent);
    current = parent;
  }
  return chain;
}

export type DescendantNode = {
  person: Person;
  children: DescendantNode[];
};

function buildDescendantNode(
  person: Person,
  graph: Graph,
  depth: number,
): DescendantNode {
  const children = depth <= 0 ? [] : (graph.childrenOf.get(person.id) ?? []);
  return {
    person,
    children: children.map((child) => buildDescendantNode(child, graph, depth - 1)),
  };
}

export function descendantTree(person: Person, graph: Graph, depth = 3): DescendantNode {
  return buildDescendantNode(person, graph, depth);
}

export function countDescendants(person: Person, graph: Graph): number {
  const seen = new Set<string>();
  const stack = [...(graph.childrenOf.get(person.id) ?? [])];
  while (stack.length) {
    const next = stack.pop()!;
    if (seen.has(next.id)) continue;
    seen.add(next.id);
    stack.push(...(graph.childrenOf.get(next.id) ?? []));
  }
  return seen.size;
}

export function siblingsOf(person: Person, graph: Graph): Person[] {
  if (!person.fatherId && !person.motherId) return [];
  return graph.rows
    .filter(
      (candidate) =>
        candidate.id !== person.id &&
        ((person.fatherId != null && candidate.fatherId === person.fatherId) ||
          (person.motherId != null && candidate.motherId === person.motherId)),
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function ancestorLevels(person: Person, graph: Graph, maxDepth = 4): Person[][] {
  const levels: Person[][] = [];
  const seen = new Set<string>([person.id]);
  let current: Person[] = [person];
  for (let depth = 0; depth < maxDepth; depth++) {
    const next: Person[] = [];
    for (const node of current) {
      for (const parentId of [node.fatherId, node.motherId]) {
        if (!parentId || seen.has(parentId)) continue;
        const parent = graph.byId.get(parentId);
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

export type VerseRange = {
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd?: number | null;
};

/** Carga en bloque los versículos que cubren una lista de referencias bíblicas. */
export async function getVersesForRanges(ranges: VerseRange[]): Promise<BibleVerse[]> {
  if (ranges.length === 0) return [];
  const books = [...new Set(ranges.map((r) => r.book))];
  const chapters = [...new Set(ranges.map((r) => r.chapter))];

  const rows = await db
    .select()
    .from(verses)
    .where(and(inArray(verses.book, books), inArray(verses.chapter, chapters)))
    .orderBy(asc(verses.book), asc(verses.chapter), asc(verses.verse));

  return rows.filter((row) =>
    ranges.some(
      (range) =>
        range.book === row.book &&
        range.chapter === row.chapter &&
        row.verse >= range.verseStart &&
        row.verse <= (range.verseEnd ?? range.verseStart),
    ),
  );
}

export function pickVersesForRange(
  allVerses: BibleVerse[],
  ref: VerseRange,
): BibleVerse[] {
  const end = ref.verseEnd ?? ref.verseStart;
  return allVerses.filter(
    (v) =>
      v.book === ref.book &&
      v.chapter === ref.chapter &&
      v.verse >= ref.verseStart &&
      v.verse <= end,
  );
}

export type CitationWithVerses = (typeof citations.$inferSelect) & {
  verses: BibleVerse[];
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

export const getPersonProfile = cache(async (id: string): Promise<PersonProfile | null> => {
  const graph = await getGraph();
  const person = graph.byId.get(id);
  if (!person) return null;

  const personCitations = await db
    .select()
    .from(citations)
    .where(eq(citations.personId, id))
    .orderBy(asc(citations.sortOrder), asc(citations.book), asc(citations.chapter));
  const citationVerses = await getVersesForRanges(personCitations);
  const citationsWithVerses: CitationWithVerses[] = personCitations.map((citation) => ({
    ...citation,
    verses: pickVersesForRange(citationVerses, {
      book: citation.book,
      chapter: citation.chapter,
      verseStart: citation.verseStart,
      verseEnd: citation.verseEnd,
    }),
  }));

  const spouseIds = graph.spousesOf.get(id) ?? [];
  const spouses = spouseIds
    .map((spouseId) => graph.byId.get(spouseId))
    .filter((p): p is Person => Boolean(p));
  const siblings = siblingsOf(person, graph);
  const parentId = person.fatherId ?? person.motherId ?? null;
  const ancestors = parentId
    ? buildAncestorNode(parentId, graph, 3, new Set([id])) ?? null
    : null;

  return {
    person,
    citations: citationsWithVerses,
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
    homonyms: graph.rows
      .filter(
        (candidate) =>
          candidate.id !== person.id &&
          normalizeText(candidate.name) === normalizeText(person.name),
      )
      .sort((a, b) => a.sortOrder - b.sortOrder),
  };
});

export type SearchResult = Person & { score: number };

function searchConditions(query: string) {
  const normalized = normalizeText(query);
  const like = `%${escapeLike(normalized)}%`;
  return {
    normalized,
    like,
    match: sql`(${people.searchText} ILIKE ${like} OR similarity(${people.searchText}, ${normalized}) > 0.18)`,
    score: sql<number>`greatest(
      similarity(${people.searchText}, ${normalized}),
      CASE WHEN unaccent(lower(${people.name})) = ${normalized} THEN 1 ELSE 0 END,
      CASE WHEN ${people.searchText} ILIKE ${normalized + "%"} THEN 0.9 ELSE 0 END,
      CASE WHEN ${people.searchText} ILIKE ${like} THEN 0.7 ELSE 0 END
    )`,
  };
}

type FuzzyPersonMatch = { person: Person; distance: number };

/**
 * Búsqueda tolerante a erratas para personajes (p. ej. «matuzalen» →
 * «Matusalén» o «dabid» → «David»). Se usa como respaldo cuando la búsqueda
 * SQL exacta/trigram no encuentra nada.
 */
function fuzzyMatchPeople(candidates: Person[], query: string): FuzzyPersonMatch[] {
  const normalized = normalizeText(query);
  if (normalized.length < 3) return [];
  const max = maxFuzzyEdits(normalized);
  if (max === 0) return [];
  const matches: FuzzyPersonMatch[] = [];
  for (const person of candidates) {
    const names = [person.name, ...(person.altNames ?? [])].map(normalizeText);
    let best = max + 1;
    for (const name of names) {
      for (const target of [name, ...name.split(/\s+/).filter(Boolean)]) {
        const distance = editDistance(normalized, target, max);
        if (distance < best) best = distance;
      }
    }
    if (best <= max) matches.push({ person, distance: best });
  }
  return matches.sort(
    (a, b) => a.distance - b.distance || a.person.name.localeCompare(b.person.name, "es"),
  );
}

export async function searchPeople(
  query: string,
  options: {
    testament?: "AT" | "NT";
    gender?: string;
    onlyAges?: boolean;
    tag?: string;
    limit?: number;
  } = {},
): Promise<SearchResult[]> {
  const { match, score } = searchConditions(query);
  const conditions: SQL[] = [match];
  const filterConditions: SQL[] = [];
  if (options.tag) {
    const condition = sql`${options.tag} = ANY(${people.tags})`;
    conditions.push(condition);
    filterConditions.push(condition);
  }
  if (options.testament) {
    const condition = eq(people.testament, options.testament);
    conditions.push(condition);
    filterConditions.push(condition);
  }
  if (options.gender) {
    const condition = eq(people.gender, options.gender);
    conditions.push(condition);
    filterConditions.push(condition);
  }
  if (options.onlyAges) {
    const condition = sql`${people.ageAtDeath} IS NOT NULL`;
    conditions.push(condition);
    filterConditions.push(condition);
  }

  const limit = options.limit ?? 40;
  const rows = (await db
    .select({ ...getPersonColumns(), score })
    .from(people)
    .where(and(...conditions))
    .orderBy(desc(score), asc(people.sortOrder))
    .limit(limit)) as SearchResult[];

  if (rows.length === 0 && query.trim().length >= 3) {
    const base = db.select({ ...getPersonColumns() }).from(people);
    const filtered =
      filterConditions.length > 0 ? base.where(and(...filterConditions)) : base;
    const candidates = (await filtered
      .orderBy(asc(people.sortOrder))
      .limit(1000)) as Person[];
    return fuzzyMatchPeople(candidates, query)
      .slice(0, limit)
      .map(({ person, distance }) => ({
        ...person,
        score: 1 / (distance + 1),
      }));
  }

  return rows;
}

function getPersonColumns() {
  return {
    id: people.id,
    name: people.name,
    altNames: people.altNames,
    gender: people.gender,
    title: people.title,
    meaning: people.meaning,
    description: people.description,
    nation: people.nation,
    tribe: people.tribe,
    testament: people.testament,
    generation: people.generation,
    birthYear: people.birthYear,
    deathYear: people.deathYear,
    ageAtDeath: people.ageAtDeath,
    ageAtFatherhood: people.ageAtFatherhood,
    ageEstimated: people.ageEstimated,
    fatherId: people.fatherId,
    motherId: people.motherId,
    tags: people.tags,
    disambiguation: people.disambiguation,
    sortOrder: people.sortOrder,
    messiahLine: people.messiahLine,
    isAncestorHead: people.isAncestorHead,
    searchText: people.searchText,
  };
}

export async function listPeople(
  options: {
    q?: string;
    testament?: "AT" | "NT";
    gender?: string;
    onlyAges?: boolean;
    tag?: string;
    orderBy?: "relevance" | "name" | "birth" | "longevity";
    limit?: number;
  } = {},
): Promise<Person[]> {
  const conditions: SQL[] = [];
  const filterConditions: SQL[] = [];
  const query = options.q?.trim() ?? "";

  if (query.length >= 2) {
    const { match } = searchConditions(query);
    conditions.push(match);
  }
  if (options.testament) {
    const condition = eq(people.testament, options.testament);
    conditions.push(condition);
    filterConditions.push(condition);
  }
  if (options.gender) {
    const condition = eq(people.gender, options.gender);
    conditions.push(condition);
    filterConditions.push(condition);
  }
  if (options.onlyAges) {
    const condition = sql`${people.ageAtDeath} IS NOT NULL`;
    conditions.push(condition);
    filterConditions.push(condition);
  }
  if (options.tag) {
    const condition = sql`${options.tag} = ANY(${people.tags})`;
    conditions.push(condition);
    filterConditions.push(condition);
  }

  const base = db.select().from(people);
  const filtered = conditions.length > 0 ? base.where(and(...conditions)) : base;

  const order = options.orderBy ?? (query.length >= 2 ? "relevance" : "name");
  const limit = options.limit ?? 500;

  let rows: Person[];
  if (order === "birth") {
    rows = (await filtered
      .orderBy(sql`${people.birthYear} ASC NULLS LAST`, asc(people.name))
      .limit(limit)) as Person[];
  } else if (order === "longevity") {
    rows = (await filtered
      .orderBy(sql`${people.ageAtDeath} DESC NULLS LAST`, asc(people.name))
      .limit(limit)) as Person[];
  } else if (order === "relevance" && query.length >= 2) {
    const { score } = searchConditions(query);
    rows = (await filtered
      .orderBy(desc(score), asc(people.name))
      .limit(limit)) as Person[];
  } else {
    rows = (await filtered.orderBy(asc(people.name)).limit(limit)) as Person[];
  }

  if (rows.length === 0 && query.length >= 3) {
    const baseCandidates = db.select().from(people);
    const filteredCandidates =
      filterConditions.length > 0
        ? baseCandidates.where(and(...filterConditions))
        : baseCandidates;
    const candidates = (await filteredCandidates
      .orderBy(asc(people.sortOrder))
      .limit(1000)) as Person[];
    return fuzzyMatchPeople(candidates, query)
      .slice(0, limit)
      .map(({ person }) => person);
  }

  return rows;
}

export async function getFeaturedPeople(limit = 6): Promise<Person[]> {
  return db
    .select()
    .from(people)
    .where(
      or(
        eq(people.id, "matusalen"),
        eq(people.id, "noe"),
        eq(people.id, "abram"),
        eq(people.id, "david"),
        eq(people.id, "jesus"),
        eq(people.id, "moises"),
      ),
    )
    .orderBy(asc(people.birthYear))
    .limit(limit);
}

export async function getStats() {
  const [counts] = await db
    .select({
      people: sql<number>`count(*)::int`,
      withAge: sql<number>`count(${people.ageAtDeath})::int`,
      avgAge: sql<number>`coalesce(round(avg(${people.ageAtDeath})::numeric, 1), 0)`,
      maxAge: sql<number>`coalesce(max(${people.ageAtDeath}), 0)`,
    })
    .from(people);

  const [citationCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(citations);
  const [marriageCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(marriages);
  const [eventCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(events);

  const oldest = await db
    .select()
    .from(people)
    .where(sql`${people.ageAtDeath} IS NOT NULL`)
    .orderBy(desc(people.ageAtDeath))
    .limit(12);

  const youngest = await db
    .select()
    .from(people)
    .where(and(sql`${people.ageAtDeath} IS NOT NULL`, sql`${people.ageAtDeath} >= 20`))
    .orderBy(asc(people.ageAtDeath))
    .limit(8);

  const byTestament = await db
    .select({ testament: people.testament, count: sql<number>`count(*)::int` })
    .from(people)
    .groupBy(people.testament);

  const byGeneration = await db
    .select({ generation: people.generation, count: sql<number>`count(*)::int` })
    .from(people)
    .where(sql`${people.generation} IS NOT NULL`)
    .groupBy(people.generation)
    .orderBy(asc(people.generation));

  const tribes = await db
    .select({ tribe: people.tribe, count: sql<number>`count(*)::int` })
    .from(people)
    .where(sql`${people.tribe} IS NOT NULL`)
    .groupBy(people.tribe)
    .orderBy(desc(sql`count(*)`))
    .limit(16);

  const graph = await getGraph();
  const childCounts = graph.rows
    .map((p) => ({ person: p, children: (graph.childrenOf.get(p.id) ?? []).length }))
    .filter((x) => x.children > 0)
    .sort((a, b) => b.children - a.children)
    .slice(0, 10);

  return {
    counts: {
      people: counts.people,
      withAge: counts.withAge,
      avgAge: Number(counts.avgAge),
      maxAge: counts.maxAge,
      citations: citationCount.count,
      marriages: marriageCount.count,
      events: eventCount.count,
    },
    oldest,
    youngest,
    byTestament,
    byGeneration,
    tribes,
    mostChildren: childCounts,
  };
}

export async function getEvents() {
  return db.select().from(events).orderBy(asc(events.sortOrder));
}

export async function getEventsWithVerses() {
  const rows = await getEvents();
  const ranges: VerseRange[] = rows
    .filter((event) => event.book != null)
    .map((event) => ({
      book: event.book as string,
      chapter: event.chapter ?? 1,
      verseStart: event.verseStart ?? 1,
      verseEnd: event.verseEnd ?? event.verseStart ?? 1,
    }));
  const allVerses = await getVersesForRanges(ranges);
  return rows.map((event) => ({
    ...event,
    verses:
      event.book != null
        ? pickVersesForRange(allVerses, {
            book: event.book,
            chapter: event.chapter ?? 1,
            verseStart: event.verseStart ?? 1,
            verseEnd: event.verseEnd ?? event.verseStart ?? 1,
          })
        : [],
  }));
}

export async function getPersonOptions() {
  const rows = await db
    .select({ id: people.id, name: people.name, title: people.title })
    .from(people)
    .orderBy(asc(people.name));
  return rows;
}

export async function getBookCitationIndex() {
  return db
    .select({
      book: citations.book,
      count: sql<number>`count(*)::int`,
    })
    .from(citations)
    .groupBy(citations.book)
    .orderBy(asc(citations.book));
}

export { ne };

/* ------------------------------------------------------------------ */
/*  Búsqueda en el texto bíblico y etiquetas                          */
/* ------------------------------------------------------------------ */

export type VerseSearchResult = {
  book: string;
  bookId: string;
  testament: string;
  chapter: number;
  verse: number;
  text: string;
};

export type VerseSearchMode = "referencia" | "texto" | "filtro";
export type VerseMatchKind = "referencia" | "exacta" | "palabras" | "aproximada" | "filtro";

export type VerseCorrection = { from: string; to: string };
export type VerseBookFacet = { bookId: string; book: string; count: number };

export type VerseSearchOptions = {
  limit?: number;
  offset?: number;
  testament?: "AT" | "NT";
  bookId?: string;
  /** Capítulos seleccionados (1-based). Si está vacío, no limita por capítulo. */
  chapters?: number[];
  /** Versículos seleccionados (1-based). Si está vacío, no limita por versículo. */
  verses?: number[];
};

export type VerseSearchResponse = {
  mode: VerseSearchMode;
  matchKind: VerseMatchKind;
  /** Palabras normalizadas de la consulta, listas para resaltar. */
  tokens: string[];
  /** Consulta corregida cuando se detectaron palabras mal escritas. */
  correctedQuery?: string;
  corrections?: VerseCorrection[];
  /** Libros con coincidencias y su conteo, para navegar sin perderse. */
  bookFacets?: VerseBookFacet[];
  reference?: string;
  results: VerseSearchResult[];
  total: number;
  limit: number;
  offset: number;
};

const MAX_VERSE_PAGE_SIZE = 100;

/** Palabras vacías que no deben decidir por sí solas una coincidencia aproximada. */
const RELAXED_STOPWORDS = new Set([
  "para",
  "porque",
  "como",
  "cuando",
  "donde",
  "sobre",
  "entre",
  "hasta",
  "desde",
  "segun",
  "tambien",
  "todo",
  "toda",
  "todos",
  "todas",
  "este",
  "esta",
  "estos",
  "estas",
  "esto",
  "ese",
  "esa",
  "esos",
  "esas",
  "eso",
  "aquel",
  "aquella",
  "aquellos",
  "aquellas",
  "ellos",
  "ellas",
  "nosotros",
  "vosotros",
  "ustedes",
  "pero",
  "sino",
  "aunque",
  "mientras",
  "pues",
  "luego",
  "entonces",
  "siempre",
  "nunca",
  "tampoco",
  "quien",
  "quienes",
  "cual",
  "cuales",
  "cuyo",
  "cuya",
  "sera",
  "seran",
  "estaba",
  "estaban",
  "habia",
  "habian",
  "tiene",
  "tienen",
  "hace",
  "hacen",
  "dice",
  "dijo",
  "dijeron",
]);

let bibleVocabularyPromise: Promise<ReadonlyMap<string, number>> | null = null;

function* bibleTextGenerator(books: BibleBook[]): Generator<string> {
  for (const book of books) {
    for (const chapter of book.chapters) {
      for (const text of chapter) yield text;
    }
  }
}

/** Vocabulario normalizado de toda la Biblia, construido una sola vez. */
function getBibleVocabulary(books: BibleBook[]): Promise<ReadonlyMap<string, number>> {
  if (!bibleVocabularyPromise) {
    bibleVocabularyPromise = Promise.resolve().then(() =>
      buildVocabulary(bibleTextGenerator(books)),
    );
  }
  return bibleVocabularyPromise;
}

function positiveInteger(value: number | undefined): number | undefined {
  return typeof value === "number" && Number.isInteger(value) && value >= 1
    ? value
    : undefined;
}

export async function searchVerses(
  query: string,
  options: number | VerseSearchOptions = {},
): Promise<VerseSearchResponse> {
  const opts: VerseSearchOptions = typeof options === "number" ? { limit: options } : options;
  const limit = Math.min(MAX_VERSE_PAGE_SIZE, Math.max(1, opts.limit ?? 40));
  const offset = Math.max(0, opts.offset ?? 0);
  const cleanQuery = stripQuoteWrappers(query);
  const tokens = verseSearchTokens(cleanQuery);
  const selectedChapters = (opts.chapters ?? []).filter((value) => positiveInteger(value));
  const selectedVerses = (opts.verses ?? []).filter((value) => positiveInteger(value));
  const hasFilters = Boolean(
    opts.testament ||
      opts.bookId ||
      selectedChapters.length > 0 ||
      selectedVerses.length > 0,
  );
  const hasQuery = cleanQuery.length >= 2 && tokens.length > 0;
  const empty = (): VerseSearchResponse => ({
    mode: "texto",
    matchKind: "exacta",
    tokens,
    results: [],
    total: 0,
    limit,
    offset,
  });

  if (!hasQuery && !hasFilters) return empty();

  const { getBibleBooks } = await import("@/data/bible");
  const books = getBibleBooks();

  const baseFilters: SQL[] = [];
  if (opts.testament) baseFilters.push(eq(verses.testament, opts.testament));
  if (opts.bookId) baseFilters.push(eq(verses.bookId, opts.bookId));
  if (selectedChapters.length > 0) baseFilters.push(inArray(verses.chapter, selectedChapters));
  if (selectedVerses.length > 0) baseFilters.push(inArray(verses.verse, selectedVerses));

  function toResult(row: {
    book: string;
    bookId: string;
    testament: string;
    chapter: number;
    verse: number;
    text: string;
  }): VerseSearchResult {
    return {
      book: row.book,
      bookId: row.bookId,
      testament: row.testament,
      chapter: row.chapter,
      verse: row.verse,
      text: row.text,
    };
  }

  const normalizedText = sql`unaccent(lower(${verses.text}))`;
  const bookOrder = sql`case ${verses.bookId} ${sql.join(
    books.map((book, index) => sql`when ${book.id} then ${index}`),
    sql` `,
  )} else 999 end`;

  // Relevancia editorial: los versículos citados en las fichas de personajes
  // (y por tanto destacados en Toledot) se muestran antes que el resto.
  const citationScore = sql<number>`(
    select count(*)::int
    from ${citations}
    where ${citations.book} = ${verses.book}
      and ${citations.chapter} = ${verses.chapter}
      and ${verses.verse} >= ${citations.verseStart}
      and ${verses.verse} <= coalesce(${citations.verseEnd}, ${citations.verseStart})
  )`;

  async function runTextQuery(
    where: SQL,
    orderBy: SQL[] = [],
    includeCitationRelevance = true,
  ) {
    const [countRow, rows] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(verses)
        .where(where),
      db
        .select()
        .from(verses)
        .where(where)
        .orderBy(
          ...orderBy,
          ...(includeCitationRelevance ? [sql`${citationScore} desc`] : []),
          bookOrder,
          asc(verses.chapter),
          asc(verses.verse),
        )
        .limit(limit)
        .offset(offset),
    ]);
    return { rows, total: Number(countRow[0]?.count ?? 0) };
  }

  async function getBookFacets(where: SQL): Promise<VerseBookFacet[]> {
    const rows = await db
      .select({
        bookId: verses.bookId,
        book: verses.book,
        count: sql<number>`count(*)::int`,
      })
      .from(verses)
      .where(where)
      .groupBy(verses.bookId, verses.book);
    const order = new Map(books.map((book, index) => [book.id, index]));
    return rows
      .map((row) => ({ bookId: row.bookId, book: row.book, count: Number(row.count) }))
      .sort(
        (a, b) => (order.get(a.bookId) ?? 999) - (order.get(b.bookId) ?? 999),
      );
  }

  async function responseFor({
    matchKind,
    highlightTokens,
    where,
    outcome,
    corrections,
    correctedQuery,
  }: {
    matchKind: VerseMatchKind;
    highlightTokens: string[];
    where: SQL;
    outcome: { rows: (typeof verses.$inferSelect)[]; total: number };
    corrections?: VerseCorrection[];
    correctedQuery?: string;
  }): Promise<VerseSearchResponse> {
    return {
      mode: "texto",
      matchKind,
      tokens: highlightTokens,
      correctedQuery,
      corrections: corrections && corrections.length > 0 ? corrections : undefined,
      bookFacets: await getBookFacets(where),
      results: outcome.rows.map(toResult),
      total: outcome.total,
      limit,
      offset,
    };
  }

  async function searchWithTokens(searchTokens: string[]) {
    if (searchTokens.length === 0) return null;
    const phrase = verseSearchPhrase(searchTokens);
    const phraseLike = `%${escapeLike(phrase)}%`;
    const phraseWhere = and(sql`${normalizedText} LIKE ${phraseLike}`, ...baseFilters)!;
    const phraseOutcome = await runTextQuery(phraseWhere);
    if (phraseOutcome.total > 0) {
      return {
        outcome: phraseOutcome,
        matchKind: "exacta" as VerseMatchKind,
        where: phraseWhere,
      };
    }

    // Si la frase completa no aparece, se prueban todas las palabras por separado.
    const fallbackTokens = searchTokens.filter((token) => token.length >= 2);
    if (searchTokens.length > 1 && fallbackTokens.length > 1) {
      const tokenWhere = and(
        ...fallbackTokens.map(
          (token) => sql`${normalizedText} LIKE ${`%${escapeLike(token)}%`}`,
        ),
        ...baseFilters,
      )!;
      const tokenOutcome = await runTextQuery(tokenWhere);
      if (tokenOutcome.total > 0) {
        return {
          outcome: tokenOutcome,
          matchKind: "palabras" as VerseMatchKind,
          where: tokenWhere,
        };
      }
    }

    return { outcome: phraseOutcome, matchKind: "exacta" as VerseMatchKind, where: phraseWhere };
  }

  // 1) ¿Es una referencia del tipo «Juan 3:16», «Apocalipsis 1.7» o «1 Samuel 17»?
  if (hasQuery) {
    const parsed = parseBibleReference(cleanQuery, books);
    if (parsed) {
      const { book } = parsed;
      // Un capítulo fuera del libro solicitado no debe desbordar al siguiente.
      const chapterNumber = Math.min(parsed.chapter, book.chapters.length);
      const chapterText = book.chapters[parsed.chapter - 1];
      if (chapterText) {
        const start = parsed.verseStart ?? 1;
        const end = parsed.verseEnd
          ? Math.min(chapterText.length, parsed.verseEnd)
          : parsed.verseStart != null
            ? Math.min(chapterText.length, parsed.verseStart + 8)
            : chapterText.length;
        const all: VerseSearchResult[] = [];
        for (let verseNumber = start; verseNumber <= end; verseNumber++) {
          const text = chapterText[verseNumber - 1];
          if (text == null) continue;
          all.push({
            book: book.name,
            bookId: book.id,
            testament: book.testament,
            chapter: parsed.chapter,
            verse: verseNumber,
            text,
          });
        }
        const filtered = all.filter(
          (row) =>
            (!opts.testament || row.testament === opts.testament) &&
            (!opts.bookId || row.bookId === opts.bookId) &&
            (selectedChapters.length === 0 || selectedChapters.includes(row.chapter)) &&
            (selectedVerses.length === 0 || selectedVerses.includes(row.verse)),
        );
        const reference =
          parsed.verseStart != null
            ? `${book.name} ${parsed.chapter}:${start}${end > start ? `-${end}` : ""}`
            : `${book.name} ${chapterNumber}`;
        return {
          mode: "referencia",
          matchKind: "referencia",
          tokens: [],
          reference,
          results: filtered.slice(offset, offset + limit),
          total: filtered.length,
          limit,
          offset,
        };
      }
    }
  }

  // 2) Sin texto de búsqueda: listar los versículos que cumplen los filtros.
  if (!hasQuery) {
    const outcome = await runTextQuery(and(...baseFilters)!, [], false);
    const filteredBook = opts.bookId
      ? books.find((candidate) => candidate.id === opts.bookId)
      : undefined;
    const reference = filteredBook
      ? `${filteredBook.name}${selectedChapters.length > 0 ? ` ${formatNumberList(selectedChapters)}` : ""}${selectedVerses.length > 0 ? `:${formatNumberList(selectedVerses)}` : ""}`
      : selectedChapters.length > 0
        ? `${selectedChapters.length === 1 ? "Capítulo" : "Capítulos"} ${formatNumberList(selectedChapters)}${selectedVerses.length > 0 ? `, ${selectedVerses.length === 1 ? "versículo" : "versículos"} ${formatNumberList(selectedVerses)}` : ""}`
        : selectedVerses.length > 0
          ? `${selectedVerses.length === 1 ? "Versículo" : "Versículos"} ${formatNumberList(selectedVerses)}`
          : undefined;
    return {
      mode: "filtro",
      matchKind: "filtro",
      tokens: [],
      reference,
      results: outcome.rows.map(toResult),
      total: outcome.total,
      limit,
      offset,
    };
  }

  // 3) Búsqueda de texto libre, sin distinguir mayúsculas ni acentos.
  const vocabulary = await getBibleVocabulary(books);
  const correction = correctTokens(tokens, vocabulary);
  const hasCorrections = correction.corrections.length > 0;
  const correctedTokens = hasCorrections ? correction.tokens : tokens;
  const correctedQuery = hasCorrections ? verseSearchPhrase(correctedTokens) : undefined;
  const corrections = hasCorrections ? correction.corrections : undefined;

  const direct = await searchWithTokens(tokens);
  if (direct && direct.outcome.total > 0) {
    return responseFor({
      matchKind: direct.matchKind,
      highlightTokens: tokens,
      where: direct.where,
      outcome: direct.outcome,
    });
  }

  // 4) ¿Alguna palabra está mal escrita? Probar la consulta corregida.
  if (hasCorrections) {
    const corrected = await searchWithTokens(correctedTokens);
    if (corrected && corrected.outcome.total > 0) {
      return responseFor({
        matchKind: "aproximada",
        highlightTokens: correctedTokens,
        where: corrected.where,
        outcome: corrected.outcome,
        corrections,
        correctedQuery,
      });
    }
  }

  const activeTokens = correctedTokens;
  const activePhrase = verseSearchPhrase(activeTokens);

  // 5) Variantes morfológicas (plurales, conjugaciones) con lematización española.
  const ftsVector = sql`to_tsvector('spanish', unaccent(${verses.text}))`;
  const ftsQuery = sql`plainto_tsquery('spanish', ${activePhrase})`;
  const ftsWhere = and(sql`${ftsVector} @@ ${ftsQuery}`, ...baseFilters)!;
  const ftsOutcome = await runTextQuery(ftsWhere, [
    sql`ts_rank_cd(${ftsVector}, ${ftsQuery}) desc`,
  ]);
  if (ftsOutcome.total > 0) {
    return responseFor({
      matchKind: "aproximada",
      highlightTokens: activeTokens,
      where: ftsWhere,
      outcome: ftsOutcome,
      corrections,
      correctedQuery,
    });
  }

  // 6) Coincidencias parciales: al menos la mitad de las palabras con contenido.
  const significant = activeTokens.filter(
    (token) => token.length >= 4 && !RELAXED_STOPWORDS.has(token),
  );
  const relaxedTokens =
    significant.length > 0
      ? significant
      : activeTokens.filter((token) => token.length >= 2);
  if (relaxedTokens.length > 0) {
    const tokenConditions = relaxedTokens.map(
      (token) => sql`${normalizedText} LIKE ${`%${escapeLike(token)}%`}`,
    );
    const matchCount = sql`(${sql.join(
      tokenConditions.map(
        (condition) => sql`case when ${condition} then 1 else 0 end`,
      ),
      sql` + `,
    )})`;
    const minMatches =
      relaxedTokens.length === 1 ? 1 : Math.max(2, Math.ceil(relaxedTokens.length / 2));
    const relaxedWhere = and(sql`${matchCount} >= ${minMatches}`, ...baseFilters)!;
    const relaxedOutcome = await runTextQuery(relaxedWhere, [sql`${matchCount} desc`]);
    if (relaxedOutcome.total > 0) {
      return responseFor({
        matchKind: "aproximada",
        highlightTokens: activeTokens,
        where: relaxedWhere,
        outcome: relaxedOutcome,
        corrections,
        correctedQuery,
      });
    }
  }

  return {
    mode: "texto",
    matchKind: "exacta",
    tokens: activeTokens,
    correctedQuery,
    corrections,
    results: [],
    total: 0,
    limit,
    offset,
  };
}

export async function getPopularTags(limit = 14): Promise<{ tag: string; count: number }[]> {
  const rows = await db.execute(
    sql`select tag, count(*)::int as count from people, unnest(tags) as tag group by tag order by count desc, tag asc limit ${limit}`,
  );
  return (rows as unknown as { tag: string; count: number }[]).map((row) => ({
    tag: row.tag,
    count: Number(row.count),
  }));
}
