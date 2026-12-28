import { primevalPeople } from "./primeval";
import { nationsPeople } from "./nations";
import { patriarchPeople } from "./patriarchs";
import { israelPeople } from "./israel";
import { kingsPeople } from "./kings";
import { kingsIsraelPeople } from "./kings-israel";
import { newTestamentPeople } from "./newTestament";
import { judgesPeople } from "./judges";
import { ruthPeople } from "./ruth";
import { prophetsPeople } from "./prophets";
import { exilePeople } from "./exile";
import { apostlesPeople } from "./apostles";
import { seedEvents } from "./events";
import type { SeedPerson } from "./types";

export const allPeople: SeedPerson[] = [
  ...primevalPeople,
  ...nationsPeople,
  ...patriarchPeople,
  ...israelPeople,
  ...kingsPeople,
  ...kingsIsraelPeople,
  ...newTestamentPeople,
  ...judgesPeople,
  ...ruthPeople,
  ...prophetsPeople,
  ...exilePeople,
  ...apostlesPeople,
];

export const allEvents = seedEvents;

export { lineages, lineageById, type Lineage } from "./lineages";

/** Normaliza texto para búsquedas sin acentos ni mayúsculas. */
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

export function buildSearchText(person: SeedPerson): string {
  return normalizeText(
    [
      person.name,
      ...(person.altNames ?? []),
      person.title ?? "",
      person.meaning ?? "",
      person.nation ?? "",
      person.tribe ?? "",
      person.description ?? "",
      person.disambiguation ?? "",
      ...(person.tags ?? []),
    ].join(" "),
  );
}
