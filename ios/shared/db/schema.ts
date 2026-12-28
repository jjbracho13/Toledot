import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  serial,
  primaryKey,
  index,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/*  Usuarios y datos personales (multiusuario)                        */
/* ------------------------------------------------------------------ */

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"), // user | admin
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const favorites = pgTable(
  "favorites",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.personId] })],
);

export const notes = pgTable(
  "notes",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    isPublic: boolean("is_public").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("notes_user_idx").on(t.userId),
    index("notes_person_idx").on(t.personId),
    index("notes_public_idx").on(t.isPublic),
  ],
);

/* ------------------------------------------------------------------ */
/*  Colecciones de estudio y progreso en planes                       */
/* ------------------------------------------------------------------ */

export const collections = pgTable(
  "collections",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    isPublic: boolean("is_public").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("collections_user_idx").on(t.userId)],
);

export const collectionItems = pgTable(
  "collection_items",
  {
    collectionId: text("collection_id")
      .notNull()
      .references(() => collections.id, { onDelete: "cascade" }),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    note: text("note"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.collectionId, t.personId] })],
);

export const planProgress = pgTable(
  "plan_progress",
  {
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planId: text("plan_id").notNull(),
    stepIndex: integer("step_index").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.planId, t.stepIndex] })],
);

/* ------------------------------------------------------------------ */
/*  Personajes, parentesco y citas bíblicas                           */
/* ------------------------------------------------------------------ */

export const people = pgTable(
  "people",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    altNames: text("alt_names").array().notNull().default([]),
    gender: text("gender").notNull().default("male"), // male | female | unknown
    title: text("title"),
    meaning: text("meaning"),
    description: text("description"),
    nation: text("nation"),
    tribe: text("tribe"),
    testament: text("testament").notNull().default("AT"), // AT | NT
    generation: integer("generation"),
    /** Año del nacimiento en cronología bíblica (Anno Mundi, aprox.) */
    birthYear: integer("birth_year"),
    /** Año de la muerte en cronología bíblica (Anno Mundi, aprox.) */
    deathYear: integer("death_year"),
    /** Edad exacta al morir, tal como la declara el texto */
    ageAtDeath: integer("age_at_death"),
    /** Edad cuando engendró al hijo registrado en la genealogía */
    ageAtFatherhood: integer("age_at_fatherhood"),
    /** La edad no se declara de forma explícita, sino que se deduce del texto */
    ageEstimated: boolean("age_estimated").notNull().default(false),
    fatherId: text("father_id").references((): AnyPgColumn => people.id, {
      onDelete: "set null",
    }),
    motherId: text("mother_id").references((): AnyPgColumn => people.id, {
      onDelete: "set null",
    }),
    /** Etiquetas temáticas: rey, profeta, apóstol, mujer, sacerdote… */
    tags: text("tags").array().notNull().default([]),
    /** Aclaración cuando hay homónimos en la Escritura */
    disambiguation: text("disambiguation"),
    /** Orden de aparición / nacimiento dentro de la genealogía */
    sortOrder: integer("sort_order").notNull().default(0),
    messiahLine: boolean("messiah_line").notNull().default(false),
    isAncestorHead: boolean("is_ancestor_head").notNull().default(false),
    searchText: text("search_text").notNull().default(""),
  },
  (t) => [
    index("people_name_idx").on(t.name),
    index("people_tags_idx").on(t.tags),
    index("people_father_idx").on(t.fatherId),
    index("people_mother_idx").on(t.motherId),
    index("people_testament_idx").on(t.testament),
  ],
);

export const marriages = pgTable(
  "marriages",
  {
    id: serial("id").primaryKey(),
    husbandId: text("husband_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    wifeId: text("wife_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    note: text("note"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("marriages_husband_idx").on(t.husbandId), index("marriages_wife_idx").on(t.wifeId)],
);

export const citations = pgTable(
  "citations",
  {
    id: serial("id").primaryKey(),
    personId: text("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "cascade" }),
    book: text("book").notNull(),
    chapter: integer("chapter").notNull(),
    verseStart: integer("verse_start").notNull(),
    verseEnd: integer("verse_end"),
    note: text("note"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("citations_person_idx").on(t.personId), index("citations_book_idx").on(t.book)],
);

/* ------------------------------------------------------------------ */
/*  Texto bíblico embebido (Reina-Valera 1909 · edición Sonido de Vida) */
/* ------------------------------------------------------------------ */

export const BIBLE_VERSION = "RV-SDV";

export const verses = pgTable(
  "verses",
  {
    book: text("book").notNull(),
    bookId: text("book_id").notNull(),
    testament: text("testament").notNull(),
    chapter: integer("chapter").notNull(),
    verse: integer("verse").notNull(),
    text: text("text").notNull(),
    version: text("version").notNull().default(BIBLE_VERSION),
  },
  (t) => [
    primaryKey({ columns: [t.book, t.chapter, t.verse, t.version] }),
    index("verses_book_chapter_idx").on(t.book, t.chapter),
  ],
);

/* ------------------------------------------------------------------ */
/*  Cronología / acontecimientos bíblicos                             */
/* ------------------------------------------------------------------ */

export const events = pgTable("events", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  yearAm: integer("year_am"),
  yearLabel: text("year_label").notNull(),
  era: text("era").notNull(), // antediluviano | patriarcal | exodo | jueces | reinos | exilio | nt
  category: text("category").notNull().default("historia"),
  book: text("book"),
  chapter: integer("chapter"),
  verseStart: integer("verse_start"),
  verseEnd: integer("verse_end"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export type Person = typeof people.$inferSelect;
export type BibleVerse = typeof verses.$inferSelect;
export type Citation = typeof citations.$inferSelect;
export type Marriage = typeof marriages.$inferSelect;
export type BibleEvent = typeof events.$inferSelect;
export type User = typeof users.$inferSelect;
export type Note = typeof notes.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type CollectionItem = typeof collectionItems.$inferSelect;
export type PlanProgress = typeof planProgress.$inferSelect;
