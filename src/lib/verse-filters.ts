/**
 * Utilidades para los filtros múltiples de capítulos y versículos del texto
 * bíblico. Los valores viajan en la URL separados por comas, por ejemplo
 * `capitulo=1,2,3`, y se muestran comprimidos en rangos legibles.
 */

/** Convierte una lista separada por comas en enteros positivos únicos y ordenados. */
export function parseNumberList(raw: string): number[] {
  const values = new Set<number>();
  for (const part of raw.split(",")) {
    const value = Number(part.trim());
    if (Number.isInteger(value) && value >= 1) values.add(value);
  }
  return [...values].sort((a, b) => a - b);
}

/** Comprime números consecutivos: [1, 2, 3, 5] -> "1–3, 5". */
export function formatNumberList(numbers: number[]): string {
  const sorted = [...new Set(numbers)]
    .filter((value) => Number.isInteger(value) && value >= 1)
    .sort((a, b) => a - b);
  if (sorted.length === 0) return "";
  const ranges: string[] = [];
  let start = sorted[0];
  let previous = sorted[0];
  for (let index = 1; index <= sorted.length; index++) {
    const current = sorted[index];
    if (current === previous + 1) {
      previous = current;
      continue;
    }
    ranges.push(start === previous ? String(start) : `${start}–${previous}`);
    start = current;
    previous = current;
  }
  return ranges.join(", ");
}

export function formatChapterFilter(chapters: number[]): string {
  if (chapters.length === 0) return "";
  return chapters.length === 1
    ? `capítulo ${chapters[0]}`
    : `capítulos ${formatNumberList(chapters)}`;
}

export function formatVerseFilter(verses: number[]): string {
  if (verses.length === 0) return "";
  return verses.length === 1
    ? `versículo ${verses[0]}`
    : `versículos ${formatNumberList(verses)}`;
}
