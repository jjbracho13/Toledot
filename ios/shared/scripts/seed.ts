import { loadEnvFile } from "node:process";

try {
  loadEnvFile(".env.local");
} catch {
  /* .env.local es opcional; se usan los valores por defecto */
}

import { allPeople, allEvents, buildSearchText, lineages } from "../data";
import { getBibleVerseRows } from "../data/bible";
import type { SeedPerson } from "../data/types";

type Years = { birthYear?: number; deathYear?: number };

function computeYears(people: SeedPerson[]): Map<string, Years> {
  const byId = new Map(people.map((p) => [p.id, p]));
  const years = new Map<string, Years>();
  for (const p of people) {
    years.set(p.id, { birthYear: p.birthYear });
  }

  // Propagación de años de nacimiento por la edad de engendramiento.
  for (let pass = 0; pass < 40; pass++) {
    let changed = false;
    for (const p of people) {
      const current = years.get(p.id)!;
      if (current.birthYear == null && p.father && p.ageAtFatherhood != null) {
        const fatherYears = years.get(p.father);
        if (fatherYears?.birthYear != null) {
          current.birthYear = fatherYears.birthYear + p.ageAtFatherhood;
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  for (const p of people) {
    const y = years.get(p.id)!;
    if (y.deathYear == null && y.birthYear != null && p.ageAtDeath != null) {
      y.deathYear = y.birthYear + p.ageAtDeath;
    }
    if (y.birthYear == null && byId.has(p.father ?? "")) {
      // sin datos suficientes: se deja nulo
    }
  }

  return years;
}

function validate(people: SeedPerson[]) {
  const ids = new Set<string>();
  const problems: string[] = [];

  for (const p of people) {
    if (ids.has(p.id)) problems.push(`ID duplicado: ${p.id}`);
    ids.add(p.id);
  }

  for (const p of people) {
    for (const ref of [p.father, p.mother, ...(p.spouses ?? [])]) {
      if (ref && !ids.has(ref)) {
        problems.push(`${p.id}: referencia inexistente «${ref}»`);
      }
    }
  }

  for (const l of lineages) {
    for (const id of l.people) {
      if (!ids.has(id)) problems.push(`Linaje «${l.id}»: personaje inexistente «${id}»`);
    }
  }

  if (problems.length > 0) {
    console.error("Errores de integridad en los datos:");
    for (const p of problems) console.error("  - " + p);
    throw new Error(`${problems.length} errores de integridad`);
  }
}

async function main() {
  validate(allPeople);

  const { db, rawSql } = await import("../db");
  const schema = await import("../db/schema");
  const { people, citations, marriages, events, verses, BIBLE_VERSION } = schema;
  const { eq, sql } = await import("drizzle-orm");

  console.log(`Sembrando ${allPeople.length} personajes y ${allEvents.length} acontecimientos…`);

  const years = computeYears(allPeople);

  const personRows = allPeople.map((p) => {
    const y = years.get(p.id)!;
    return {
      id: p.id,
      name: p.name,
      altNames: p.altNames ?? [],
      gender: p.gender ?? "male",
      title: p.title ?? null,
      meaning: p.meaning ?? null,
      description: p.description ?? null,
      nation: p.nation ?? null,
      tribe: p.tribe ?? null,
      testament: p.testament ?? "AT",
      generation: p.generation ?? null,
      birthYear: y.birthYear ?? null,
      deathYear: y.deathYear ?? null,
      ageAtDeath: p.ageAtDeath ?? null,
      ageAtFatherhood: p.ageAtFatherhood ?? null,
      ageEstimated: p.ageEstimated ?? false,
      fatherId: p.father ?? null,
      motherId: p.mother ?? null,
      tags: p.tags ?? [],
      disambiguation: p.disambiguation ?? null,
      sortOrder: p.sortOrder ?? 0,
      messiahLine: p.messiahLine ?? false,
      isAncestorHead: p.isAncestorHead ?? false,
      searchText: buildSearchText(p),
    };
  });

  const marriageRows: {
    husbandId: string;
    wifeId: string;
    note: string | null;
    sortOrder: number;
  }[] = [];
  const seenMarriages = new Set<string>();
  let marriageOrder = 0;
  for (const p of allPeople) {
    for (const spouseId of p.spouses ?? []) {
      const key = [p.id, spouseId].sort().join("|");
      if (seenMarriages.has(key)) continue;
      seenMarriages.add(key);
      marriageRows.push({
        husbandId: p.id,
        wifeId: spouseId,
        note: null,
        sortOrder: marriageOrder++,
      });
    }
  }

  const citationRows = allPeople.flatMap((p) =>
    p.citations.map((cit, index) => ({
      personId: p.id,
      book: cit.book,
      chapter: cit.chapter,
      verseStart: cit.verseStart,
      verseEnd: cit.verseEnd ?? null,
      note: cit.note ?? null,
      sortOrder: index,
    })),
  );

  const eventRows = allEvents.map((e, index) => ({
    id: e.id,
    title: e.title,
    description: e.description ?? null,
    yearAm: e.yearAm ?? null,
    yearLabel: e.yearLabel,
    era: e.era,
    category: e.category,
    book: e.book ?? null,
    chapter: e.chapter ?? null,
    verseStart: e.verseStart ?? null,
    verseEnd: e.verseEnd ?? null,
    sortOrder: e.sortOrder ?? index,
  }));

  await db.transaction(async (tx) => {
    const setClause = {
      name: sql`excluded.name`,
      altNames: sql`excluded.alt_names`,
      gender: sql`excluded.gender`,
      title: sql`excluded.title`,
      meaning: sql`excluded.meaning`,
      description: sql`excluded.description`,
      nation: sql`excluded.nation`,
      tribe: sql`excluded.tribe`,
      testament: sql`excluded.testament`,
      generation: sql`excluded.generation`,
      birthYear: sql`excluded.birth_year`,
      deathYear: sql`excluded.death_year`,
      ageAtDeath: sql`excluded.age_at_death`,
      ageAtFatherhood: sql`excluded.age_at_fatherhood`,
      ageEstimated: sql`excluded.age_estimated`,
      fatherId: sql`excluded.father_id`,
      motherId: sql`excluded.mother_id`,
      tags: sql`excluded.tags`,
      disambiguation: sql`excluded.disambiguation`,
      sortOrder: sql`excluded.sort_order`,
      messiahLine: sql`excluded.messiah_line`,
      isAncestorHead: sql`excluded.is_ancestor_head`,
      searchText: sql`excluded.search_text`,
    };

    for (let i = 0; i < personRows.length; i += 200) {
      const chunk = personRows.slice(i, i + 200);
      await tx
        .insert(people)
        .values(chunk)
        .onConflictDoUpdate({ target: people.id, set: setClause });
    }

    await tx.delete(citations);
    await tx.delete(marriages);
    await tx.delete(events);

    for (let i = 0; i < citationRows.length; i += 500) {
      await tx.insert(citations).values(citationRows.slice(i, i + 500));
    }
    if (marriageRows.length > 0) await tx.insert(marriages).values(marriageRows);
    if (eventRows.length > 0) await tx.insert(events).values(eventRows);
  });

  await rawSql`CREATE EXTENSION IF NOT EXISTS pg_trgm`;
  await rawSql`CREATE EXTENSION IF NOT EXISTS unaccent`;
  await rawSql`
    CREATE INDEX IF NOT EXISTS people_search_trgm_idx
    ON people USING gin (search_text gin_trgm_ops)
  `;

  // Texto bíblico embebido (RVR1960, uso privado y personal). Solo se reinserta si cambia el conteo.
  const bibleRows = getBibleVerseRows();
  const [verseCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(verses)
    .where(eq(verses.version, BIBLE_VERSION));
  if (Number(verseCount?.count ?? 0) !== bibleRows.length) {
    await db.transaction(async (tx) => {
      await tx.delete(verses).where(eq(verses.version, BIBLE_VERSION));
      for (let i = 0; i < bibleRows.length; i += 1000) {
        await tx.insert(verses).values(bibleRows.slice(i, i + 1000));
      }
    });
    console.log(`  · ${bibleRows.length} versículos bíblicos importados (${BIBLE_VERSION}).`);
  } else {
    console.log(`  · ${bibleRows.length} versículos bíblicos ya presentes (${BIBLE_VERSION}).`);
  }

  const withBirth = personRows.filter((p) => p.birthYear != null).length;
  const withDeath = personRows.filter((p) => p.deathYear != null).length;
  console.log(
    `Listo: ${personRows.length} personajes, ${citationRows.length} citas, ` +
      `${marriageRows.length} matrimonios, ${eventRows.length} eventos.`,
  );
  console.log(`  · ${withBirth} con año de nacimiento calculado · ${withDeath} con año de muerte.`);

  await rawSql.end({ timeout: 5 });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
