import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (m) => `\\${m}`);
}

export function formatReference(
  book: string,
  chapter: number,
  verseStart: number,
  verseEnd?: number | null,
): string {
  return verseEnd && verseEnd !== verseStart
    ? `${book} ${chapter}:${verseStart}-${verseEnd}`
    : `${book} ${chapter}:${verseStart}`;
}

export function formatCitation(c: {
  book: string;
  chapter: number;
  verseStart: number;
  verseEnd?: number | null;
}): string {
  return formatReference(c.book, c.chapter, c.verseStart, c.verseEnd);
}

export function formatYear(year?: number | null): string {
  if (year == null) return "—";
  return `${year.toLocaleString("es-ES")} AM`;
}

export function formatAge(age?: number | null, estimated?: boolean): string {
  if (age == null) return "No revelado";
  return `${estimated ? "≈ " : ""}${age} años`;
}

export function yearsRange(
  birthYear?: number | null,
  deathYear?: number | null,
): string {
  if (birthYear == null && deathYear == null) return "Fechas no reveladas";
  if (birthYear == null) return `† ${formatYear(deathYear)}`;
  if (deathYear == null) return `${formatYear(birthYear)} —`;
  return `${formatYear(birthYear)} — ${formatYear(deathYear)}`;
}

export function lifespanLabel(
  ageAtDeath?: number | null,
  estimated?: boolean,
): string {
  if (ageAtDeath == null) return "Edad no revelada";
  return `${estimated ? "≈ " : ""}${ageAtDeath} años`;
}

export function slugify(value: string): string {
  return normalizeText(value)
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return count === 1 ? singular : pluralForm;
}

export function eraLabel(era: string): string {
  const labels: Record<string, string> = {
    antediluviano: "Antediluviano",
    patriarcal: "Patriarcal",
    exodo: "Éxodo",
    jueces: "Jueces",
    reinos: "Reinos",
    exilio: "Exilio y retorno",
    nt: "Nuevo Testamento",
  };
  return labels[era] ?? era;
}
