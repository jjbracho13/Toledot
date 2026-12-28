import { normalizeText } from "./utils";

/** Normaliza un solo carácter sin recortar espacios. */
function foldChar(char: string): string {
  return char
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

export type HighlightRange = { start: number; end: number };
export type HighlightPart = { text: string; highlight: boolean };

/**
 * Construye una versión normalizada del texto (sin acentos, minúsculas)
 * conservando la correspondencia con los índices del texto original.
 */
function foldWithMap(text: string): { folded: string; map: number[] } {
  let folded = "";
  const map: number[] = [];
  for (let index = 0; index < text.length; ) {
    const codePoint = text.codePointAt(index);
    if (codePoint == null) break;
    const char = String.fromCodePoint(codePoint);
    const normalized = foldChar(char);
    for (const normalizedChar of normalized) {
      folded += normalizedChar;
      map.push(index);
    }
    index += char.length;
  }
  map.push(text.length);
  return { folded, map };
}

/**
 * Devuelve los rangos del texto original que coinciden con los términos de la
 * búsqueda, ignorando mayúsculas y acentos. Los rangos se fusionan si se solapan.
 */
export function highlightRanges(text: string, query: string): HighlightRange[] {
  const tokens = normalizeText(query)
    .split(/\s+/)
    .filter((token) => token.length >= 2);
  if (tokens.length === 0 || text.length === 0) return [];

  const { folded, map } = foldWithMap(text);
  const found: HighlightRange[] = [];

  for (const token of tokens) {
    let from = 0;
    while (from <= folded.length - token.length) {
      const index = folded.indexOf(token, from);
      if (index < 0) break;
      const start = map[index];
      const end = map[index + token.length];
      if (start < end) found.push({ start, end });
      from = index + token.length;
    }
  }

  found.sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: HighlightRange[] = [];
  for (const range of found) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) {
      last.end = Math.max(last.end, range.end);
    } else {
      merged.push({ ...range });
    }
  }
  return merged;
}

/** Divide el texto en fragmentos marcados y no marcados para resaltarlo. */
export function splitHighlighted(text: string, query: string): HighlightPart[] {
  const ranges = highlightRanges(text, query);
  if (ranges.length === 0) return [{ text, highlight: false }];
  const parts: HighlightPart[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start > cursor) {
      parts.push({ text: text.slice(cursor, range.start), highlight: false });
    }
    parts.push({ text: text.slice(range.start, range.end), highlight: true });
    cursor = range.end;
  }
  if (cursor < text.length) {
    parts.push({ text: text.slice(cursor), highlight: false });
  }
  return parts;
}
