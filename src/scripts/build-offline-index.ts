/**
 * Genera el índice ligero de personajes para la búsqueda sin conexión de la PWA.
 * Se ejecuta automáticamente antes de `npm run build` (script prebuild).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { allPeople, buildSearchText } from "../data";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const out = resolve(root, "public/offline-people.json");

// El año de nacimiento puede ser calculado en el seed; aquí se incluye el
// calculado de forma sencilla por propagación de la edad de paternidad.
const birthYears = new Map<string, number>();
for (const person of allPeople) {
  if (person.birthYear != null) birthYears.set(person.id, person.birthYear);
}
for (let pass = 0; pass < 40; pass++) {
  let changed = false;
  for (const person of allPeople) {
    if (!birthYears.has(person.id) && person.father && person.ageAtFatherhood != null) {
      const fatherYear = birthYears.get(person.father);
      if (fatherYear != null) {
        birthYears.set(person.id, fatherYear + person.ageAtFatherhood);
        changed = true;
      }
    }
  }
  if (!changed) break;
}

const rows = allPeople.map((person) => {
  const birthYear = birthYears.get(person.id) ?? null;
  const deathYear =
    birthYear != null && person.ageAtDeath != null ? birthYear + person.ageAtDeath : null;
  return {
    id: person.id,
    name: person.name,
    title: person.title ?? null,
    birthYear,
    deathYear,
    ageAtDeath: person.ageAtDeath ?? null,
    ageEstimated: person.ageEstimated ?? false,
    searchText: buildSearchText(person),
  };
});

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, JSON.stringify(rows));
console.log(`Índice offline generado: ${rows.length} personajes → public/offline-people.json`);
