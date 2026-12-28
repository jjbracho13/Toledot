/**
 * i18n parcial de Toledot: la interfaz y los datos bíblicos están en español.
 * Este módulo ofrece una capa mínima de traducción para la portada en inglés
 * (/en) y para etiquetas compartidas, sin duplicar el corpus de datos.
 */
export type Locale = "es" | "en";

export const locales: Locale[] = ["es", "en"];

export const dictionaries = {
  es: {
    nav: {
      characters: "Personajes",
      lineages: "Linajes",
      genealogies: "Genealogías",
      chronology: "Cronología",
      places: "Lugares",
      kinship: "Parentesco",
      plans: "Planes",
      collections: "Colecciones",
      stats: "Estadísticas",
    },
    hero: {
      eyebrow: "Desde Adán hasta Jesús",
      title: "Toda la genealogía de la Biblia, en un solo lugar.",
      description:
        "Explora 541 personajes, sus padres, hijos, cónyuges y descendencia. Consulta edades, años de vida, linajes completos y cada cita bíblica que lo respalda.",
    },
    note:
      "Los contenidos bíblicos y las fichas están en español. Esta página ofrece una introducción en inglés y enlaces directos a las secciones principales.",
  },
  en: {
    nav: {
      characters: "People",
      lineages: "Lineages",
      genealogies: "Parallel genealogies",
      chronology: "Chronology",
      places: "Places",
      kinship: "Kinship calculator",
      plans: "Study plans",
      collections: "Collections",
      stats: "Statistics",
    },
    hero: {
      eyebrow: "From Adam to Jesus",
      title: "Every genealogy of the Bible, in one place.",
      description:
        "Explore 541 biblical figures with their parents, children, spouses and descendants. Check ages, lifespans, full lineages and every supporting Scripture citation.",
    },
    note:
      "Biblical content and profiles are currently in Spanish. This page is a short English introduction with direct links to the main sections.",
  },
} as const;

export function getDictionary(locale: Locale) {
  return dictionaries[locale];
}
