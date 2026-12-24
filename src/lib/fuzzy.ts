import { normalizeText } from "./utils";

/**
 * Corrección aproximada de palabras para búsquedas en el texto bíblico.
 *
 * La búsqueda exacta ya ignora mayúsculas y tildes. Cuando una palabra no
 * aparece escrita tal cual (por ejemplo «corrona» o «misericordya»), aquí se
 * busca la palabra conocida más parecida del vocabulario de la Biblia usando
 * distancia de edición (inserción, borrado, sustitución y transposición).
 */

export type FuzzySuggestion = {
  token: string;
  distance: number;
};

export type FuzzyCorrection = {
  tokens: string[];
  changed: boolean;
};

/**
 * Distancia de edición óptima de cadenas (Damerau-Levenshtein limitada).
 * Si la distancia supera `max`, devuelve `max + 1` sin seguir calculando.
 */
export function editDistance(a: string, b: string, max = Infinity): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > max) return max + 1;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev2: number[] = [];
  let prev: number[] = Array.from({ length: n + 1 }, (_, index) => index);

  for (let i = 1; i <= m; i++) {
    const current: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(prev[j]! + 1, current[j - 1]! + 1, prev[j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, prev2[j - 2]! + 1);
      }
      current[j] = value;
      if (value < rowMin) rowMin = value;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = current;
  }
  return prev[n]!;
}

/** Erratas permitidas según la longitud: palabras muy cortas no se corrigen. */
export function maxFuzzyEdits(token: string): number {
  if (token.length < 4) return 0;
  if (token.length <= 6) return 1;
  return 2;
}

/**
 * Sugiere la palabra más parecida del vocabulario. Ante empate de distancia
 * prefiere la más frecuente en la Biblia y, si persiste, la más corta.
 */
export function suggestToken(
  token: string,
  vocabulary: ReadonlyMap<string, number>,
): FuzzySuggestion | null {
  if (vocabulary.has(token)) return { token, distance: 0 };
  const max = maxFuzzyEdits(token);
  if (max === 0) return null;

  let best: { token: string; distance: number; frequency: number } | null = null;
  for (const [candidate, frequency] of vocabulary) {
    if (Math.abs(candidate.length - token.length) > max) continue;
    const distance = editDistance(token, candidate, max);
    if (distance > max) continue;
    if (
      !best ||
      distance < best.distance ||
      (distance === best.distance &&
        (frequency > best.frequency ||
          (frequency === best.frequency && candidate.length < best.token.length)))
    ) {
      best = { token: candidate, distance, frequency };
    }
  }
  return best ? { token: best.token, distance: best.distance } : null;
}

/**
 * Corrige una lista de palabras normalizadas. Devuelve `null` si alguna no
 * tiene una sugerencia razonable o si ninguna cambió.
 */
export function suggestCorrection(
  tokens: string[],
  vocabulary: ReadonlyMap<string, number>,
): FuzzyCorrection | null {
  const corrected: string[] = [];
  let changed = false;
  for (const token of tokens) {
    const suggestion = suggestToken(token, vocabulary);
    if (!suggestion) return null;
    if (suggestion.token !== token) changed = true;
    corrected.push(suggestion.token);
  }
  return changed ? { tokens: corrected, changed } : null;
}

/** Crea el vocabulario normalizado (palabra → nº de versículos en que aparece). */
export function buildVocabulary(texts: Iterable<string>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const text of texts) {
    const unique = new Set(normalizeText(text).match(/[a-z0-9]+/g) ?? []);
    for (const token of unique) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }
  return counts;
}

/**
 * Intenta corregir las palabras desconocidas de una consulta usando el
 * vocabulario de la Biblia. Las palabras que ya existen no se tocan; las que
 * no existen se sustituyen solo si hay una sugerencia dentro del límite.
 */
export function correctTokens(
  tokens: string[],
  vocabulary: ReadonlyMap<string, number>,
): { tokens: string[]; corrections: { from: string; to: string }[] } {
  const corrected = [...tokens];
  const corrections: { from: string; to: string }[] = [];
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    if (vocabulary.has(token)) continue;
    const suggestion = suggestToken(token, vocabulary);
    if (suggestion && suggestion.token !== token) {
      corrected[index] = suggestion.token;
      corrections.push({ from: token, to: suggestion.token });
    }
  }
  return { tokens: corrected, corrections };
}
