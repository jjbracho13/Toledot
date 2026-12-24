import "server-only";
import { cache } from "react";
import { and, asc, desc, eq, inArray, ne, or, sql } from "drizzle-orm";
import { db, citations, events, marriages, people, verses, type BibleVerse, type Person } from "@/db";
import { escapeLike, normalizeText } from "@/lib/utils";
import { parseBibleReference } from "@/lib/bible-reference";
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
      CASE WHEN lower(${people.name}) = ${normalized} THEN 1 ELSE 0 END,
      CASE WHEN ${people.searchText} ILIKE ${normalized + "%"} THEN 0.9 ELSE 0 END,
      CASE WHEN ${people.searchText} ILIKE ${like} THEN 0.7 ELSE 0 END
    )`,
  };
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
  const conditions = [match];
  if (options.tag) conditions.push(sql`${options.tag} = ANY(${people.tags})`);
  if (options.testament) conditions.push(eq(people.testament, options.testament));
  if (options.gender) conditions.push(eq(people.gender, options.gender));
  if (options.onlyAges) conditions.push(sql`${people.ageAtDeath} IS NOT NULL`);

  return db
    .select({ ...getPersonColumns(), score })
    .from(people)
    .where(and(...conditions))
    .orderBy(desc(score), asc(people.sortOrder))
    .limit(options.limit ?? 40) as Promise<SearchResult[]>;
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
  const conditions = [];
  const query = options.q?.trim() ?? "";

  if (query.length >= 2) {
    const { match } = searchConditions(query);
    conditions.push(match);
  }
  if (options.testament) conditions.push(eq(people.testament, options.testament));
  if (options.gender) conditions.push(eq(people.gender, options.gender));
  if (options.onlyAges) conditions.push(sql`${people.ageAtDeath} IS NOT NULL`);
  if (options.tag) conditions.push(sql`${options.tag} = ANY(${people.tags})`);

  const base = db.select().from(people);
  const filtered = conditions.length > 0 ? base.where(and(...conditions)) : base;

  const order = options.orderBy ?? (query.length >= 2 ? "relevance" : "name");
  const limit = options.limit ?? 500;

  if (order === "birth") {
    return filtered
      .orderBy(sql`${people.birthYear} ASC NULLS LAST`, asc(people.name))
      .limit(limit) as Promise<Person[]>;
  }
  if (order === "longevity") {
    return filtered
      .orderBy(sql`${people.ageAtDeath} DESC NULLS LAST`, asc(people.name))
      .limit(limit) as Promise<Person[]>;
  }
  if (order === "relevance" && query.length >= 2) {
    const { score } = searchConditions(query);
    return filtered
      .orderBy(desc(score), asc(people.name))
      .limit(limit) as Promise<Person[]>;
  }

  return filtered.orderBy(asc(people.name)).limit(limit) as Promise<Person[]>;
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
export type VerseMatchKind = "referencia" | "exacta" | "palabras" | "filtro";

export type VerseSearchOptions = {
  limit?: number;
  offset?: number;
  testament?: "AT" | "NT";
  bookId?: string;
  chapter?: number;
  verse?: number;
};

export type VerseSearchResponse = {
  mode: VerseSearchMode;
  matchKind: VerseMatchKind;
  /** Palabras normalizadas de la consulta, listas para resaltar. */
  tokens: string[];
  reference?: string;
  results: VerseSearchResult[];
  total: number;
  limit: number;
  offset: number;
};

const MAX_VERSE_PAGE_SIZE = 100;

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
  const phrase = verseSearchPhrase(tokens);
  const chapter = positiveInteger(opts.chapter);
  const verse = positiveInteger(opts.verse);
  const hasFilters = Boolean(opts.testament || opts.bookId || chapter || verse);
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

  const baseFilters = [];
  if (opts.testament) baseFilters.push(eq(verses.testament, opts.testament));
  if (opts.bookId) baseFilters.push(eq(verses.bookId, opts.bookId));
  if (chapter) baseFilters.push(eq(verses.chapter, chapter));
  if (verse) baseFilters.push(eq(verses.verse, verse));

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

  async function runTextQuery(where: ReturnType<typeof and>) {
    const [countRow, rows] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(verses)
        .where(where),
      (async () => {
        // Orden canónico (libro, capítulo, versículo) para que la paginación sea estable.
        const bookCases = books.map((book, index) => sql`when ${book.id} then ${index}`);
        const bookOrder = sql`case ${verses.bookId} ${sql.join(bookCases, sql` `)} else 999 end`;
        return db
          .select()
          .from(verses)
          .where(where)
          .orderBy(bookOrder, asc(verses.chapter), asc(verses.verse))
          .limit(limit)
          .offset(offset);
      })(),
    ]);
    return { rows, total: Number(countRow[0]?.count ?? 0) };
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
            (!chapter || row.chapter === chapter) &&
            (!verse || row.verse === verse),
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
    const outcome = await runTextQuery(and(...baseFilters));
    const filteredBook = opts.bookId
      ? books.find((candidate) => candidate.id === opts.bookId)
      : undefined;
    const reference = filteredBook
      ? `${filteredBook.name}${chapter ? ` ${chapter}${verse ? `:${verse}` : ""}` : ""}`
      : chapter
        ? `Capítulo ${chapter}${verse ? `, versículo ${verse}` : ""}`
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
  // Primero se busca la frase exacta (palabras contiguas).
  const phraseLike = `%${escapeLike(phrase)}%`;
  let outcome = await runTextQuery(
    and(sql`unaccent(lower(${verses.text})) LIKE ${phraseLike}`, ...baseFilters),
  );
  let matchKind: VerseMatchKind = "exacta";

  // Si la frase completa no aparece, se prueban todas las palabras por separado.
  const fallbackTokens = tokens.filter((token) => token.length >= 2);
  if (outcome.total === 0 && tokens.length > 1 && fallbackTokens.length > 1) {
    const tokenConditions = fallbackTokens.map((token) => {
      const tokenLike = `%${escapeLike(token)}%`;
      return sql`unaccent(lower(${verses.text})) LIKE ${tokenLike}`;
    });
    outcome = await runTextQuery(and(...tokenConditions, ...baseFilters));
    matchKind = "palabras";
  }

  return {
    mode: "texto",
    matchKind,
    tokens,
    results: outcome.rows.map(toResult),
    total: outcome.total,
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
