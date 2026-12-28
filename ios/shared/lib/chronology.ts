export type ChronologySystem = "masoretica" | "septuaginta" | "usher" | "arqueologica";

export const CHRONOLOGY_SYSTEMS: {
  id: ChronologySystem;
  label: string;
  short: string;
  description: string;
  note: string;
}[] = [
  {
    id: "masoretica",
    label: "Masorética",
    short: "Texto hebreo",
    description:
      "Cronología tradicional del texto hebreo masorético. Es la base de los años «AM» (Anno Mundi) de Toledot.",
    note: "Toma como punto de partida el año 1 AM en la creación según las edades de Génesis 5 y 11.",
  },
  {
    id: "septuaginta",
    label: "Septuaginta",
    short: "Versión griega",
    description:
      "La versión griega de los Setenta añade varios siglos en las genealogías antediluvianas y postdiluvianas.",
    note: "Los años AM se presentan sumando 1.386 años a la cifra masorética, diferencia tradicional entre ambos textos hasta el diluvio y la torre de Babel. Es una aproximación comparativa.",
  },
  {
    id: "usher",
    label: "Ussher",
    short: "4004 a.C.",
    description:
      "La cronología del arzobispo James Ussher (1650), que fijó la creación en el 4004 a.C. y fechó la historia bíblica en años antes de Cristo.",
    note: "Convierte los años AM en fechas a.C. tomando 4004 a.C. como año 1 AM. En el Nuevo Testamento se conservan las fechas históricas aproximadas.",
  },
  {
    id: "arqueologica",
    label: "Arqueológica",
    short: "Fechas históricas",
    description:
      "Fechas aproximadas que la investigación histórica y arqueológica propone para la monarquía, el exilio y el Nuevo Testamento.",
    note: "Para la era monárquica, el exilio y el Nuevo Testamento se usan fechas históricas aproximadas; para las eras anteriores se mantiene la referencia relativa del texto. Las fechas son orientativas y no unánimes entre especialistas.",
  },
];

export const chronologyById = new Map(CHRONOLOGY_SYSTEMS.map((item) => [item.id, item]));

export function isChronologySystem(value: string | undefined | null): value is ChronologySystem {
  return Boolean(value && chronologyById.has(value as ChronologySystem));
}

type EventLike = {
  yearAm?: number | null;
  yearLabel: string;
  era: string;
};

/**
 * Devuelve la etiqueta de año de un acontecimiento según el sistema elegido.
 * Los cálculos son aproximaciones transparentes para comparar escuelas.
 */
export function formatEventYear(event: EventLike, system: ChronologySystem): string {
  const am = event.yearAm ?? null;

  if (system === "masoretica") return event.yearLabel;

  if (system === "septuaginta") {
    if (am == null) return event.yearLabel;
    return `c. año ${(am + 1386).toLocaleString("es-ES")} AM (LXX)`;
  }

  if (system === "usher") {
    if (am == null) return event.yearLabel;
    const bc = 4005 - am;
    if (bc <= 0) return `${Math.abs(bc) + 1} d.C. (Ussher)`;
    return `${bc.toLocaleString("es-ES")} a.C. (Ussher)`;
  }

  // arqueológica
  if (/a\.\s?C\.|d\.\s?C\./.test(event.yearLabel)) return event.yearLabel;
  if (am == null) return event.yearLabel;
  const historicalBc = 4005 - am;
  return historicalBc > 0
    ? `c. ${historicalBc.toLocaleString("es-ES")} a.C. (aprox.)`
    : `c. ${Math.abs(historicalBc) + 1} d.C. (aprox.)`;
}
