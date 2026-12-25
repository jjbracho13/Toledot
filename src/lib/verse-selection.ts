/**
 * Utilidades puras para seleccionar varios versículos de un capítulo.
 * Se pueden usar tanto en el servidor como en componentes cliente.
 */

/** Ordena, deduplica y descarta números de versículo no válidos. */
export function normalizeVerseSelection(verses: number[]): number[] {
  return [...new Set(verses)]
    .filter((verse) => Number.isInteger(verse) && verse >= 1)
    .sort((a, b) => a - b);
}

/**
 * Serializa una selección de versículos en el parámetro `v`:
 * `22,23,24` → `22-24`; `22,25` → `22,25`; `22,23,25` → `22-23,25`.
 */
export function serializeVerseSelection(verses: number[]): string {
  const sorted = normalizeVerseSelection(verses);
  if (sorted.length === 0) return "";
  const parts: string[] = [];
  let start = sorted[0];
  let previous = sorted[0];
  for (let index = 1; index < sorted.length; index++) {
    const current = sorted[index];
    if (current === previous + 1) {
      previous = current;
      continue;
    }
    parts.push(start === previous ? `${start}` : `${start}-${previous}`);
    start = current;
    previous = current;
  }
  parts.push(start === previous ? `${start}` : `${start}-${previous}`);
  return parts.join(",");
}

/** Intercambia un versículo dentro de la selección actual (añadir o quitar). */
export function toggleVerseSelection(selected: number[], verse: number): number[] {
  const next = new Set(normalizeVerseSelection(selected));
  if (next.has(verse)) next.delete(verse);
  else if (Number.isInteger(verse) && verse >= 1) next.add(verse);
  return normalizeVerseSelection([...next]);
}

/**
 * Interpreta `?v=22`, `?v=22-24` o selecciones combinadas como `?v=22,25`
 * o `?v=22-24,28`. Ignora fragmentos inválidos y limita al capítulo actual.
 */
export function parseVerseSelection(
  raw: string | undefined | null,
  maxVerse: number,
): number[] {
  if (!raw || maxVerse < 1) return [];
  const selected = new Set<number>();
  for (const part of raw.split(",")) {
    const match = /^([1-9]\d*)(?:-([1-9]\d*))?$/.exec(part.trim());
    if (!match) continue;
    const start = Number(match[1]);
    if (start > maxVerse) continue;
    const requestedEnd = match[2] ? Number(match[2]) : start;
    const end = Math.min(Math.max(requestedEnd, start), maxVerse);
    for (let verse = start; verse <= end; verse++) selected.add(verse);
  }
  return [...selected].sort((a, b) => a - b);
}

/** Texto legible para el filtro activo: «el versículo 16», «los versículos 22–24» o «los versículos 22 y 25». */
export function formatVerseSelectionLabel(verses: number[]): string {
  const sorted = normalizeVerseSelection(verses);
  if (sorted.length === 0) return "";
  if (sorted.length === 1) return `el versículo ${sorted[0]}`;
  const contiguous = sorted.every(
    (verse, index) => index === 0 || verse === sorted[index - 1] + 1,
  );
  if (contiguous) return `los versículos ${sorted[0]}–${sorted[sorted.length - 1]}`;
  const parts = sorted.map(String);
  const enumerated =
    parts.length === 2
      ? `${parts[0]} y ${parts[1]}`
      : `${parts.slice(0, -1).join(", ")} y ${parts[parts.length - 1]}`;
  return `los versículos ${enumerated}`;
}

/** Enlace que abre un capítulo mostrando solo la selección de versículos indicada. */
export function bibleVerseSelectionHref(
  book: { slug: string },
  chapter: number,
  verses: number[],
): string {
  const sorted = normalizeVerseSelection(verses);
  const base = `/biblia/${book.slug}/${chapter}`;
  if (sorted.length === 0) return base;
  return `${base}?v=${serializeVerseSelection(sorted)}&filtrar=1#v${sorted[0]}`;
}

/**
 * Enlace que abre un capítulo mostrando solo un versículo (o rango) concreto.
 * Se usa en el selector de versículos del lector para filtrar la lectura.
 */
export function bibleVerseFilterHref(
  book: { slug: string },
  chapter: number,
  verseStart: number,
  verseEnd?: number,
): string {
  const end = verseEnd != null && verseEnd > verseStart ? verseEnd : undefined;
  const verses = end
    ? Array.from({ length: end - verseStart + 1 }, (_, index) => verseStart + index)
    : [verseStart];
  return bibleVerseSelectionHref(book, chapter, verses);
}
