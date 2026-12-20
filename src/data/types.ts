export type Citation = {
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd?: number;
  note?: string;
};

export type SeedPerson = {
  id: string;
  name: string;
  altNames?: string[];
  gender?: "male" | "female" | "unknown";
  title?: string;
  meaning?: string;
  description?: string;
  nation?: string;
  tribe?: string;
  testament?: "AT" | "NT";
  birthYear?: number;
  ageAtDeath?: number;
  ageAtFatherhood?: number;
  /** Edad deducida del texto (no declarada literalmente) */
  ageEstimated?: boolean;
  /** Aclaración cuando existen varios personajes con el mismo nombre */
  disambiguation?: string;
  /** Etiquetas temáticas (rey, profeta, apóstol, juez, mujer, sacerdote…) */
  tags?: string[];
  father?: string;
  mother?: string;
  spouses?: string[];
  sortOrder?: number;
  generation?: number;
  messiahLine?: boolean;
  isAncestorHead?: boolean;
  citations: Citation[];
};

export type SeedEvent = {
  id: string;
  title: string;
  description?: string;
  yearAm?: number;
  yearLabel: string;
  era: "antediluviano" | "patriarcal" | "exodo" | "jueces" | "reinos" | "exilio" | "nt";
  category: string;
  book?: string;
  chapter?: number;
  verseStart?: number;
  verseEnd?: number;
  sortOrder?: number;
};

/** Azúcar sintáctico para citas bíblicas. */
export const c = (
  book: string,
  chapter: number,
  verseStart: number,
  verseEnd?: number,
  note?: string,
): Citation => ({ book, chapter, verseStart, verseEnd, note });

export type SeedData = {
  people: SeedPerson[];
  events: SeedEvent[];
};
