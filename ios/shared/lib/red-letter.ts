/**
 * Utilidades puras para las palabras de Jesús (letras rojas).
 * Los rangos son desplazamientos de caracteres [inicio, fin) dentro del texto
 * de un versículo y nunca contienen texto bíblico por sí mismos.
 */

export type RedLetterRange = [number, number];
export type RedLetterPart = { text: string; red: boolean };
export type RedLetterChapter = Record<string, RedLetterRange[]>;

/** Clave estable para localizar los rangos de un versículo. */
export function redLetterKey(bookOrder: number, chapter: number, verse: number): string {
  return `${bookOrder}:${chapter}:${verse}`;
}

/** Recorta, ordena y fusiona rangos inválidos o solapados. */
export function normalizeRedLetterRanges(
  text: string,
  ranges: readonly (readonly [number, number])[] | undefined,
): RedLetterRange[] {
  if (!ranges || ranges.length === 0 || !text) return [];
  const valid: RedLetterRange[] = [];
  for (const range of ranges) {
    if (!Array.isArray(range) || range.length < 2) continue;
    const start = Math.max(0, Math.min(text.length, Math.trunc(Number(range[0]))));
    const end = Math.max(0, Math.min(text.length, Math.trunc(Number(range[1]))));
    if (Number.isFinite(start) && Number.isFinite(end) && end > start) valid.push([start, end]);
  }
  valid.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const merged: RedLetterRange[] = [];
  for (const [start, end] of valid) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}

/** Divide el texto de un versículo en fragmentos normales y palabras de Jesús. */
export function splitRedLetter(
  text: string,
  ranges: readonly (readonly [number, number])[] | undefined,
): RedLetterPart[] {
  const merged = normalizeRedLetterRanges(text, ranges);
  if (merged.length === 0) return [{ text, red: false }];
  const parts: RedLetterPart[] = [];
  let cursor = 0;
  for (const [start, end] of merged) {
    if (start > cursor) parts.push({ text: text.slice(cursor, start), red: false });
    parts.push({ text: text.slice(start, end), red: true });
    cursor = end;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), red: false });
  return parts;
}
