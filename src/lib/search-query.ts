import { normalizeText } from "./utils";

/**
 * Utilidades puras para preparar búsquedas de texto bíblico.
 *
 * Las consultas pueden llegar con comillas («…», "…", “…”) o con signos de
 * puntuación. Para buscar una frase exacta se normalizan las palabras y se
 * unen con un solo espacio, de modo que «Porque de tal manera,» y
 * «porque de tal manera» produzcan la misma frase.
 */

/** Quita las comillas que envuelven toda la consulta (no las internas). */
export function stripQuoteWrappers(value: string): string {
  let result = value.trim();
  let previous = "";
  while (result !== previous) {
    previous = result;
    result = result
      .replace(/^[«»"“”'‘’]+/, "")
      .replace(/[«»"“”'‘’]+$/, "")
      .trim();
  }
  return result;
}

/** Palabras normalizadas (sin acentos, minúsculas y sin puntuación). */
export function verseSearchTokens(value: string): string[] {
  const normalized = normalizeText(stripQuoteWrappers(value));
  return normalized.match(/[a-z0-9]+/g) ?? [];
}

/** Frase exacta normalizada para comparar contra el texto indexado. */
export function verseSearchPhrase(value: string | string[]): string {
  const tokens = Array.isArray(value) ? value : verseSearchTokens(value);
  return tokens.join(" ");
}

/** Términos que se resaltan en los resultados (los de una letra no aportan). */
export function verseHighlightQuery(tokens: string[]): string {
  return tokens.filter((token) => token.length >= 2).join(" ");
}
