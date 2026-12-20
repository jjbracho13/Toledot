import { normalizeText } from "./utils";

export type ReferenceBook = {
  id: string;
  name: string;
  testament: string;
};

export type ParsedBibleReference<T extends ReferenceBook = ReferenceBook> = {
  book: T;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
  /** Referencia legible tal como se pedirá al buscar. */
  reference: string;
  /** Si el usuario indicó un versículo concreto (no solo el capítulo). */
  hasVerse: boolean;
};

/**
 * Abreviaturas frecuentes en español. Las claves y los valores se normalizan
 * antes de comparar, así que pueden escribirse con o sin acentos.
 */
const BOOK_ALIASES: Record<string, string> = {
  gn: "Génesis",
  gen: "Génesis",
  ex: "Éxodo",
  exo: "Éxodo",
  lv: "Levítico",
  lev: "Levítico",
  nm: "Números",
  num: "Números",
  dt: "Deuteronomio",
  deut: "Deuteronomio",
  jos: "Josué",
  jc: "Jueces",
  jue: "Jueces",
  jces: "Jueces",
  rt: "Rut",
  "1s": "1 Samuel",
  "1sm": "1 Samuel",
  "2s": "2 Samuel",
  "2sm": "2 Samuel",
  "1r": "1 Reyes",
  "1re": "1 Reyes",
  "2r": "2 Reyes",
  "2re": "2 Reyes",
  "1cr": "1 Crónicas",
  "2cr": "2 Crónicas",
  esd: "Esdras",
  neh: "Nehemías",
  est: "Ester",
  sal: "Salmos",
  sl: "Salmos",
  salmo: "Salmos",
  pr: "Proverbios",
  prov: "Proverbios",
  ec: "Eclesiastés",
  ecl: "Eclesiastés",
  cnt: "Cantares",
  cant: "Cantares",
  is: "Isaías",
  isa: "Isaías",
  jer: "Jeremías",
  lm: "Lamentaciones",
  lam: "Lamentaciones",
  ez: "Ezequiel",
  eze: "Ezequiel",
  dn: "Daniel",
  dan: "Daniel",
  os: "Oseas",
  jl: "Joel",
  am: "Amós",
  abd: "Abdías",
  jon: "Jonás",
  mi: "Miqueas",
  miq: "Miqueas",
  nah: "Nahúm",
  hab: "Habacuc",
  sof: "Sofonías",
  hag: "Hageo",
  zac: "Zacarías",
  mal: "Malaquías",
  mt: "Mateo",
  mat: "Mateo",
  mr: "Marcos",
  mar: "Marcos",
  mc: "Marcos",
  lc: "Lucas",
  luc: "Lucas",
  jn: "Juan",
  juan: "Juan",
  hch: "Hechos",
  hech: "Hechos",
  hechos: "Hechos",
  ro: "Romanos",
  rom: "Romanos",
  "1co": "1 Corintios",
  "1cor": "1 Corintios",
  "2co": "2 Corintios",
  "2cor": "2 Corintios",
  ga: "Gálatas",
  gal: "Gálatas",
  ef: "Efesios",
  efes: "Efesios",
  fil: "Filipenses",
  flp: "Filipenses",
  col: "Colosenses",
  "1ts": "1 Tesalonicenses",
  "1tes": "1 Tesalonicenses",
  "2ts": "2 Tesalonicenses",
  "2tes": "2 Tesalonicenses",
  "1ti": "1 Timoteo",
  "1tim": "1 Timoteo",
  "2ti": "2 Timoteo",
  "2tim": "2 Timoteo",
  tit: "Tito",
  flm: "Filemón",
  filemon: "Filemón",
  he: "Hebreos",
  heb: "Hebreos",
  stg: "Santiago",
  sant: "Santiago",
  santiago: "Santiago",
  "1p": "1 Pedro",
  "1pe": "1 Pedro",
  "2p": "2 Pedro",
  "2pe": "2 Pedro",
  "1jn": "1 Juan",
  "2jn": "2 Juan",
  "3jn": "3 Juan",
  jud: "Judas",
  ap: "Apocalipsis",
  apoc: "Apocalipsis",
  apocalipsis: "Apocalipsis",
};

/**
 * Reconoce referencias bíblicas como:
 * - «Juan 3:16»
 * - «Apocalipsis 1.7» o «Apocalipsis 1,7»
 * - «Apocalipsis 1 7»
 * - «1 Samuel 17:4-7»
 * - «Génesis 5» (capítulo completo)
 * - abreviaturas como «Ap 1:7», «Jn 3:16», «Sal 23»
 */
export function parseBibleReference<T extends ReferenceBook>(
  query: string,
  books: T[],
): ParsedBibleReference<T> | null {
  const normalized = normalizeText(query).replace(/\s+/g, " ").trim();
  if (!normalized) return null;

  // Libro + capítulo + versículo opcional. El separador entre capítulo y
  // versículo puede ser «:», «.», «,» o un espacio.
  const match = normalized.match(
    /^(.+?)\s+(\d+)(?:\s*[:.,]?\s*(\d+)(?:\s*[-–]\s*(\d+))?)?$/,
  );
  if (!match) return null;

  const [, rawBook, chapterPart, verseStartPart, verseEndPart] = match;
  const bookPart = rawBook.trim();

  let book = books.find((candidate) => normalizeText(candidate.name) === bookPart);
  if (!book) {
    const aliasTarget = BOOK_ALIASES[bookPart];
    if (aliasTarget) {
      const normalizedTarget = normalizeText(aliasTarget);
      book = books.find((candidate) => normalizeText(candidate.name) === normalizedTarget);
    }
  }
  if (!book && bookPart.length >= 2) {
    const prefixMatches = books.filter((candidate) =>
      normalizeText(candidate.name).startsWith(bookPart),
    );
    if (prefixMatches.length === 1) book = prefixMatches[0];
    else if (prefixMatches.length > 1 && bookPart.length >= 4) book = prefixMatches[0];
  }
  if (!book) return null;

  const chapter = Number(chapterPart);
  if (!Number.isInteger(chapter) || chapter < 1) return null;
  const verseStart = verseStartPart ? Number(verseStartPart) : undefined;
  const verseEnd = verseEndPart ? Number(verseEndPart) : undefined;
  if (verseStart != null && (!Number.isInteger(verseStart) || verseStart < 1)) return null;
  if (verseEnd != null) {
    if (!Number.isInteger(verseEnd) || verseEnd < 1) return null;
    if (verseStart != null && verseEnd < verseStart) return null;
  }

  const reference = `${book.name} ${chapter}${
    verseStart != null ? `:${verseStart}${verseEnd != null ? `-${verseEnd}` : ""}` : ""
  }`;

  return {
    book,
    chapter,
    verseStart,
    verseEnd,
    reference,
    hasVerse: verseStart != null,
  };
}

/** Comprueba rápido si el texto parece una referencia bíblica. */
export function looksLikeBibleReference(query: string, books: ReferenceBook[]): boolean {
  return parseBibleReference(query, books) != null;
}
