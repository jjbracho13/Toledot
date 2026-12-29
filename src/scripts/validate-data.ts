/**
 * Validador permanente de los datos bíblicos de Toledot.
 * Uso: npm run data:validate
 *
 * Comprueba integridad referencial, coherencia de años/edades, citas contra
 * el texto RVR1960 embebido, lugares, linajes y planes de estudio.
 */
import { allPeople, allEvents, lineages } from "../data";
import { getBibleBooks } from "../data/bible";
import { places, validatePlaces } from "../data/places";
import { studyPlans } from "../data/study-plans";
import type { Citation } from "../data/types";

const errors: string[] = [];
const warnings: string[] = [];

const books = getBibleBooks();
const verseCounts = new Map<string, number>();
for (const book of books) {
  book.chapters.forEach((chapter, index) => {
    verseCounts.set(`${book.name}|${index + 1}`, chapter.length);
  });
}

/* Integridad de la Biblia embebida: 66 libros completos, de Génesis a Apocalipsis */
const chapterCount = books.reduce((sum, book) => sum + book.chapters.length, 0);
const verseCount = books.reduce(
  (sum, book) => sum + book.chapters.reduce((total, chapter) => total + chapter.length, 0),
  0,
);
if (books.length !== 66) errors.push(`Biblia: se esperaban 66 libros y hay ${books.length}`);
if (books[0]?.name !== "Génesis") errors.push("Biblia: el primer libro debe ser Génesis");
if (books.at(-1)?.name !== "Apocalipsis") {
  errors.push("Biblia: el último libro debe ser Apocalipsis");
}
if (books.some((book, index) => book.order !== index + 1)) {
  errors.push("Biblia: el orden de los libros no es consecutivo del 1 al 66");
}
for (const book of books) {
  if (book.chapters.length === 0) errors.push(`Biblia: ${book.name} no tiene capítulos`);
  book.chapters.forEach((chapter, index) => {
    if (chapter.length === 0) {
      errors.push(`Biblia: ${book.name} ${index + 1} no tiene versículos`);
    }
    if (chapter.some((verse) => verse.trim().length === 0)) {
      errors.push(`Biblia: ${book.name} ${index + 1} contiene versículos vacíos`);
    }
  });
}
if (chapterCount !== 1189) {
  errors.push(`Biblia: se esperaban 1 189 capítulos y hay ${chapterCount}`);
}
if (verseCount !== 31104) {
  errors.push(`Biblia: se esperaban 31 104 versículos y hay ${verseCount}`);
}

function checkCitation(label: string, citation: Citation) {
  const max = verseCounts.get(`${citation.book}|${citation.chapter}`);
  const end = citation.verseEnd ?? citation.verseStart;
  if (!max) {
    errors.push(`${label}: libro/capítulo inexistente (${citation.book} ${citation.chapter})`);
    return;
  }
  if (citation.verseStart < 1 || end > max || end < citation.verseStart) {
    errors.push(
      `${label}: rango inválido ${citation.book} ${citation.chapter}:${citation.verseStart}` +
        `${citation.verseEnd ? `-${citation.verseEnd}` : ""} (máx. ${max})`,
    );
  }
}

/* Personajes, referencias familiares y citas */
const ids = new Set<string>();
for (const person of allPeople) {
  if (ids.has(person.id)) errors.push(`ID de personaje duplicado: ${person.id}`);
  ids.add(person.id);
}

for (const person of allPeople) {
  for (const role of ["father", "mother"] as const) {
    const ref = person[role];
    if (ref && !ids.has(ref)) {
      errors.push(`${person.id}: ${role} inexistente «${ref}»`);
    }
    if (ref === person.id) errors.push(`${person.id}: se referencia a sí mismo como ${role}`);
  }
  if (person.father && person.father === person.mother) {
    errors.push(`${person.id}: padre y madre son la misma persona`);
  }
  for (const spouse of person.spouses ?? []) {
    if (!ids.has(spouse)) errors.push(`${person.id}: cónyuge inexistente «${spouse}»`);
    if (spouse === person.id) errors.push(`${person.id}: se referencia a sí mismo como cónyuge`);
  }
  if (person.citations.length === 0) {
    errors.push(`${person.id}: no tiene ninguna cita bíblica`);
  }
  person.citations.forEach((citation, index) =>
    checkCitation(`${person.id} cita ${index + 1}`, citation),
  );
  if (
    person.ageAtFatherhood != null &&
    (person.ageAtFatherhood < 1 || person.ageAtFatherhood > 1000)
  ) {
    warnings.push(`${person.id}: edad de paternidad inusual (${person.ageAtFatherhood})`);
  }
}

/* Acontecimientos */
const eventIds = new Set<string>();
for (const event of allEvents) {
  if (eventIds.has(event.id)) errors.push(`ID de acontecimiento duplicado: ${event.id}`);
  eventIds.add(event.id);
  if (event.book) {
    const citation: Citation = {
      book: event.book,
      chapter: event.chapter ?? 1,
      verseStart: event.verseStart ?? 1,
      verseEnd: event.verseEnd,
    };
    checkCitation(`acontecimiento ${event.id}`, citation);
  }
}

/* Lugares */
errors.push(...validatePlaces(ids));
const placeIds = new Set<string>();
for (const place of places) {
  if (placeIds.has(place.id)) errors.push(`ID de lugar duplicado: ${place.id}`);
  placeIds.add(place.id);
  if (!Number.isFinite(place.lon) || !Number.isFinite(place.lat)) {
    errors.push(`Lugar ${place.id}: coordenadas no válidas`);
  }
  if (place.lon < -180 || place.lon > 180 || place.lat < -90 || place.lat > 90) {
    errors.push(`Lugar ${place.id}: coordenadas fuera de rango`);
  }
  place.citations.forEach((citation, index) =>
    checkCitation(`lugar ${place.id} cita ${index + 1}`, citation),
  );
}

/* Linajes */
const lineageIds = new Set<string>();
for (const lineage of lineages) {
  if (lineageIds.has(lineage.id)) errors.push(`ID de linaje duplicado: ${lineage.id}`);
  lineageIds.add(lineage.id);
  for (const personId of lineage.people) {
    if (!ids.has(personId)) errors.push(`Linaje ${lineage.id}: personaje inexistente «${personId}»`);
  }
}

/* Planes de estudio */
const planIds = new Set<string>();
for (const plan of studyPlans) {
  if (planIds.has(plan.id)) errors.push(`ID de plan duplicado: ${plan.id}`);
  planIds.add(plan.id);
  if (plan.steps.length === 0) errors.push(`Plan ${plan.id}: no tiene pasos`);
  plan.steps.forEach((step, stepIndex) => {
    for (const personId of step.people) {
      if (!ids.has(personId)) {
        errors.push(`Plan ${plan.id} paso ${stepIndex + 1}: personaje inexistente «${personId}»`);
      }
    }
    if (step.citations.length === 0) {
      errors.push(`Plan ${plan.id} paso ${stepIndex + 1}: sin lecturas`);
    }
    step.citations.forEach((citation, index) =>
      checkCitation(`plan ${plan.id} paso ${stepIndex + 1} cita ${index + 1}`, citation),
    );
  });
}

const citationTotal = allPeople.reduce((sum, person) => sum + person.citations.length, 0);
console.log(
  [
    `Personajes: ${allPeople.length}`,
    `Citas de personajes: ${citationTotal}`,
    `Acontecimientos: ${allEvents.length}`,
    `Lugares: ${places.length}`,
    `Linajes: ${lineages.length}`,
    `Planes: ${studyPlans.length}`,
    `Biblia: ${books.length} libros · ${chapterCount} capítulos · ${verseCount} versículos (Génesis → Apocalipsis)`,
  ].join(" · "),
);

if (warnings.length > 0) {
  console.warn(`Avisos (${warnings.length}):`);
  for (const warning of warnings) console.warn(`  - ${warning}`);
}

if (errors.length > 0) {
  console.error(`Errores de validación (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log("Validación de datos completada sin errores.");
