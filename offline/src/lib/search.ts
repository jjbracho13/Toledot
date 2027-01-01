import type { Person } from "@/db";
import type { Person as _Person } from "@/db";
import type { Bible, BibleBook, BibleVerseIndex } from "./bible";
import { verseKey } from "./bible";
import { correctTokens, suggestCorrection } from "@/lib/fuzzy";
import { normalizeText } from "@/lib/utils";
import { verseSearchTokens } from "@/lib/search-query";
import type { ParsedBibleReference } from "@/lib/bible-reference";

/** Corrector de erratas para nombres de personajes (vocabulario propio). */
let personVocabulary: Map<string, number> | null = null;

function getPersonVocabulary(people: Person[]): Map<string, number> {
  if (personVocabulary) return personVocabulary;
  const vocabulary = new Map<string, number>();
  for (const person of people) {
    for (const token of new Set(person.searchText.match(/[a-z0-9]+/g) ?? [])) {
      vocabulary.set(token, (vocabulary.get(token) ?? 0) + 1);
    }
    for (const token of normalizeText(person.name).match(/[a-z0-9]+/g) ?? []) {
      vocabulary.set(token, (vocabulary.get(token) ?? 0) + 50);
    }
  }
  personVocabulary = vocabulary;
  return vocabulary;
}

export type PersonSearchResult = { person: Person; score: number };

export type PersonSearchOptions = {
  testament?: string;
  gender?: string;
  tag?: string;
  initial?: string;
  order?: "relevancia" | "nombre" | "nacimiento" | "longevidad";
  limit?: number;
  offset?: number;
};

export type PersonSearchOutcome = {
  results: PersonSearchResult[];
  total: number;
  correctedTokens: string[];
  suggestion: string | null;
  tokens: string[];
};

/**
 * Busca personajes por nombre, nombres alternos, título, descripción,
 * nación, tribu o etiquetas; tolera acentos y errores de escritura.
 */
export function searchPeople(
  people: Person[],
  rawQuery: string,
  options: PersonSearchOptions = {},
): PersonSearchOutcome {
  const query = normalizeText(rawQuery);
  const tokens: string[] = query.match(/[a-z0-9]+/g) ?? [];
  const filtered = people.filter((person) => {
    if (options.testament && person.testament !== options.testament) return false;
    if (options.gender && person.gender !== options.gender) return false;
    if (options.tag && !person.tags.includes(options.tag)) return false;
    if (
      options.initial &&
      !normalizeText(person.name).startsWith(normalizeText(options.initial))
    ) {
      return false;
    }
    return true;
  });

  const run = (searchTokens: string[]): PersonSearchResult[] => {
    if (searchTokens.length === 0) {
      return filtered.map((person) => ({ person, score: 0 }));
    }
    const normalizedName = new Map(filtered.map((person) => [person.id, normalizeText(person.name)]));
    const scored: PersonSearchResult[] = [];
    for (const person of filtered) {
      const text = person.searchText;
      if (!searchTokens.every((token) => text.includes(token))) continue;
      const name = normalizedName.get(person.id) ?? "";
      let score = 100;
      if (name === query) score += 2000;
      else if (name.startsWith(query)) score += 900;
      else if (name.includes(query)) score += 500;
      if (person.altNames.some((alt) => normalizeText(alt).includes(query))) score += 300;
      if (normalizeText(person.title ?? "").includes(query)) score += 120;
      score += Math.max(0, 60 - name.length);
      scored.push({ person, score });
    }
    return scored.sort((a, b) => b.score - a.score || a.person.name.localeCompare(b.person.name, "es"));
  };

  let correctedTokens: string[] = [];
  let results = run(tokens);
  let usedTokens: string[] = tokens;

  if (tokens.length > 0 && results.length === 0) {
    // Primero corrección de la consulta completa; si no, palabra por palabra.
    const vocabulary = getPersonVocabulary(people);
    const direct = suggestCorrection(tokens, vocabulary);
    if (direct) {
      const corrected = run(direct.tokens);
      if (corrected.length > 0) {
        results = corrected;
        correctedTokens = direct.tokens;
        usedTokens = direct.tokens;
      }
    }
    if (results.length === 0) {
      const partial = correctTokens(tokens, vocabulary);
      if (partial.corrections.length > 0) {
        const loose = tokens.map((token) =>
          vocabulary.has(token) ? token : partial.tokens[tokens.indexOf(token)] ?? token,
        );
        const corrected = run(loose);
        if (corrected.length > 0) {
          results = corrected;
          correctedTokens = loose;
          usedTokens = loose;
        }
      }
    }
  }

  // Ordenación solicitada.
  const order = options.order ?? "relevancia";
  if (order === "nombre") {
    results.sort((a, b) => a.person.name.localeCompare(b.person.name, "es"));
  } else if (order === "nacimiento") {
    results.sort(
      (a, b) =>
        (a.person.birthYear ?? Number.POSITIVE_INFINITY) -
          (b.person.birthYear ?? Number.POSITIVE_INFINITY) ||
        a.person.name.localeCompare(b.person.name, "es"),
    );
  } else if (order === "longevidad") {
    results.sort(
      (a, b) =>
        (b.person.ageAtDeath ?? -1) - (a.person.ageAtDeath ?? -1) ||
        a.person.name.localeCompare(b.person.name, "es"),
    );
  } else if (usedTokens.length === 0) {
    // Sin consulta: orden canónico del directorio.
    results.sort((a, b) => a.person.name.localeCompare(b.person.name, "es"));
  }

  const total = results.length;
  const offset = options.offset ?? 0;
  const limited =
    options.limit != null ? results.slice(offset, offset + options.limit) : results.slice(offset);

  return {
    results: limited,
    total,
    correctedTokens,
    suggestion: correctedTokens.length > 0 ? correctedTokens.join(" ") : null,
    tokens: usedTokens,
  };
}

export type BibleSearchMode = "vacio" | "referencia" | "exacta" | "palabras" | "aproximada" | "filtro";

export type BibleSearchOutcome = {
  mode: BibleSearchMode;
  parsed: ParsedBibleReference<BibleBook> | null;
  results: BibleVerseIndex[];
  total: number;
  phrase: string;
  tokens: string[];
  corrections: { from: string; to: string }[];
};

export type BibleSearchFilters = {
  testament?: string;
  bookId?: string;
  chapters?: number[];
  verses?: number[];
  limit?: number;
  offset?: number;
};

function matchesFilters(verse: BibleVerseIndex, filters: BibleSearchFilters): boolean {
  if (filters.testament && verse.book.testament !== filters.testament) return false;
  if (filters.bookId && verse.book.id !== filters.bookId) return false;
  if (filters.chapters?.length && !filters.chapters.includes(verse.chapter)) return false;
  if (filters.verses?.length && !filters.verses.includes(verse.verse)) return false;
  return true;
}

/**
 * Busca en los 31 104 versículos: frase exacta, todas las palabras,
 * corrección de erratas y, como último recurso, coincidencias parciales.
 */
export function searchBible(
  bible: Bible,
  rawQuery: string,
  filters: BibleSearchFilters = {},
  parsed: ParsedBibleReference<BibleBook> | null = null,
): BibleSearchOutcome {
  const clean = rawQuery.trim();
  const tokens = verseSearchTokens(clean);
  const limit = filters.limit ?? 25;
  const offset = filters.offset ?? 0;

  if (parsed) {
    return {
      mode: "referencia",
      parsed,
      results: [],
      total: 0,
      phrase: "",
      tokens,
      corrections: [],
    };
  }

  const filteredVerses = bible.verses.filter((verse) => matchesFilters(verse, filters));

  if (tokens.length === 0) {
    if (
      !filters.testament &&
      !filters.bookId &&
      !filters.chapters?.length &&
      !filters.verses?.length
    ) {
      return {
        mode: "vacio",
        parsed: null,
        results: [],
        total: 0,
        phrase: "",
        tokens: [],
        corrections: [],
      };
    }
    return {
      mode: "filtro",
      parsed: null,
      results: filteredVerses.slice(offset, offset + limit),
      total: filteredVerses.length,
      phrase: "",
      tokens: [],
      corrections: [],
    };
  }

  const phrase = tokens.join(" ");
  const collect = (
    searchTokens: string[],
    strategy: "frase" | "todas" | "alguna",
  ): BibleVerseIndex[] => {
    const searchPhrase = searchTokens.join(" ");
    const matches: { verse: BibleVerseIndex; score: number }[] = [];
    for (const verse of filteredVerses) {
      let score = 0;
      if (strategy === "frase") {
        const index = verse.norm.indexOf(searchPhrase);
        if (index < 0) continue;
        score = 200;
        // Una frase al inicio del versículo suele ser más relevante.
        if (index < 20) score += 12;
      } else if (strategy === "todas") {
        let hits = 0;
        for (const token of searchTokens) {
          if (verse.norm.includes(token)) hits += 1;
        }
        if (hits !== searchTokens.length) continue;
        score = 100 + hits * 10;
      } else {
        let hits = 0;
        for (const token of searchTokens) {
          if (verse.norm.includes(token)) hits += 1;
        }
        if (hits === 0) continue;
        score = hits * 10;
      }
      if (bible.citedRefs.has(verseKey(verse.book.name, verse.chapter, verse.verse))) {
        score += 20;
      }
      matches.push({ verse, score });
    }
    matches.sort((a, b) => b.score - a.score || a.verse.order - b.verse.order);
    return matches.map((match) => match.verse);
  };

  let mode: BibleSearchMode = "exacta";
  let results = collect(tokens, "frase");
  let usedTokens: string[] = tokens;
  let corrections: { from: string; to: string }[] = [];

  if (results.length === 0) {
    const corrected = correctTokens(tokens, bible.vocabulary);
    if (corrected.corrections.length > 0) {
      const correctedPhrase = collect(corrected.tokens, "frase");
      if (correctedPhrase.length > 0) {
        results = correctedPhrase;
        usedTokens = corrected.tokens;
        corrections = corrected.corrections;
      } else {
        const correctedWords = collect(corrected.tokens, "todas");
        if (correctedWords.length > 0) {
          results = correctedWords;
          usedTokens = corrected.tokens;
          corrections = corrected.corrections;
          mode = "palabras";
        }
      }
    }
  }

  if (results.length === 0) {
    mode = "palabras";
    results = collect(tokens, "todas");
  }

  if (results.length === 0) {
    mode = "aproximada";
    results = collect(tokens, "alguna");
  }

  return {
    mode,
    parsed: null,
    results: results.slice(offset, offset + limit),
    total: results.length,
    phrase: usedTokens.join(" "),
    tokens: usedTokens,
    corrections,
  };
}

export function popularTags(people: Person[], limit = 16): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const person of people) {
    for (const tag of person.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, "es"))
    .slice(0, limit);
}
