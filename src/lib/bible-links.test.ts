import { describe, expect, it } from "vitest";
import { getBibleBooks } from "@/data/bible";
import {
  bibleChapterHref,
  bibleHref,
  bibleHrefForReference,
  bibleVerseFilterHref,
  findBibleBookBySlug,
  parseVerseHighlight,
} from "./bible-links";

describe("enlaces internos de la Biblia", () => {
  it("construye enlaces a capítulos y versículos concretos", () => {
    expect(bibleHref("Génesis", 2, 7)).toBe("/biblia/genesis/2?v=7#v7");
    expect(bibleHref("Génesis", 2, 7, 9)).toBe("/biblia/genesis/2?v=7-9#v7");
    expect(bibleHref("1 Samuel", 17, 4, 4)).toBe("/biblia/1-samuel/17?v=4#v4");
    expect(bibleHref("Génesis", 1)).toBe("/biblia/genesis/1");
    expect(bibleVerseFilterHref({ slug: "juan" }, 3, 16)).toBe(
      "/biblia/juan/3?v=16&filtrar=1#v16",
    );
    expect(bibleVerseFilterHref({ slug: "genesis" }, 2, 7, 10)).toBe(
      "/biblia/genesis/2?v=7-10&filtrar=1#v7",
    );
    expect(bibleVerseFilterHref({ slug: "genesis" }, 32, 22, 24)).toBe(
      "/biblia/genesis/32?v=22-24&filtrar=1#v22",
    );
  });

  it("resuelve referencias bíblicas escritas en español", () => {
    expect(bibleHrefForReference("Génesis 2:7")).toBe("/biblia/genesis/2?v=7#v7");
    expect(bibleHrefForReference("Génesis 1:1-3")).toBe("/biblia/genesis/1?v=1-3#v1");
    expect(bibleHrefForReference("Apocalipsis 22")).toBe("/biblia/apocalipsis/22");
    expect(bibleHrefForReference("Rut 4:18-22; 1 Crónicas 2:1-15")).toBe(
      "/biblia/rut/4?v=18-22#v18",
    );
    expect(bibleHrefForReference("Génesis 21:1-35:29")).toBe(
      "/biblia/genesis/21?v=1#v1",
    );
  });

  it("interpreta y limita el rango de versículos destacado", () => {
    expect(parseVerseHighlight(undefined, 25)).toBeNull();
    expect(parseVerseHighlight("abc", 25)).toBeNull();
    expect(parseVerseHighlight("0", 25)).toBeNull();
    expect(parseVerseHighlight("99", 25)).toBeNull();
    expect(parseVerseHighlight("7", 25)).toEqual({ start: 7, end: 7 });
    expect(parseVerseHighlight("7-10", 25)).toEqual({ start: 7, end: 10 });
    expect(parseVerseHighlight("10-7", 25)).toEqual({ start: 10, end: 10 });
    expect(parseVerseHighlight("7-99", 25)).toEqual({ start: 7, end: 25 });
  });
});

describe("integridad de la Biblia embebida", () => {
  it("contiene los 66 libros completos, de Génesis a Apocalipsis", () => {
    const books = getBibleBooks();
    expect(books).toHaveLength(66);
    expect(books[0]?.name).toBe("Génesis");
    expect(books.at(-1)?.name).toBe("Apocalipsis");
    expect(books.filter((book) => book.testament === "AT")).toHaveLength(39);
    expect(books.filter((book) => book.testament === "NT")).toHaveLength(27);
    expect(books.reduce((sum, book) => sum + book.chapters.length, 0)).toBe(1189);
    expect(
      books.reduce(
        (sum, book) => sum + book.chapters.reduce((n, chapter) => n + chapter.length, 0),
        0,
      ),
    ).toBe(31104);
    for (const book of books) {
      expect(book.chapters.length).toBeGreaterThan(0);
      for (const chapter of book.chapters) {
        expect(chapter.length).toBeGreaterThan(0);
        expect(chapter.every((verse) => verse.trim().length > 0)).toBe(true);
      }
    }
    expect(findBibleBookBySlug("apocalipsis")?.name).toBe("Apocalipsis");
    expect(findBibleBookBySlug("no-existe")).toBeUndefined();
  });

  it("genera el enlace a cualquier libro y capítulo válido", () => {
    for (const book of getBibleBooks()) {
      for (const chapter of [1, book.chapters.length]) {
        expect(bibleChapterHref(book, chapter)).toBe(`/biblia/${book.slug}/${chapter}`);
      }
    }
  });
});
