import { describe, expect, it } from "vitest";
import { looksLikeBibleReference, parseBibleReference } from "./bible-reference";

const books = [
  { id: "GEN", name: "Génesis", testament: "AT" },
  { id: "1SA", name: "1 Samuel", testament: "AT" },
  { id: "SAL", name: "Salmos", testament: "AT" },
  { id: "JHN", name: "Juan", testament: "NT" },
  { id: "REV", name: "Apocalipsis", testament: "NT" },
];

describe("referencias bíblicas", () => {
  it("reconoce libro, capítulo y versículo con dos puntos", () => {
    const parsed = parseBibleReference("Apocalipsis 1:7", books);
    expect(parsed).toMatchObject({
      chapter: 1,
      verseStart: 7,
      verseEnd: undefined,
      reference: "Apocalipsis 1:7",
      hasVerse: true,
    });
    expect(parsed?.book.id).toBe("REV");
  });

  it("acepta punto, coma o espacio como separador de versículo", () => {
    expect(parseBibleReference("Apocalipsis 1.7", books)?.verseStart).toBe(7);
    expect(parseBibleReference("Apocalipsis 1,7", books)?.verseStart).toBe(7);
    expect(parseBibleReference("Apocalipsis 1 7", books)?.verseStart).toBe(7);
  });

  it("reconoce rangos, capítulos completos y libros numerados", () => {
    expect(parseBibleReference("1 Samuel 17:4-7", books)).toMatchObject({
      chapter: 17,
      verseStart: 4,
      verseEnd: 7,
    });
    const chapter = parseBibleReference("Génesis 5", books);
    expect(chapter).toMatchObject({ chapter: 5, verseStart: undefined, hasVerse: false });
    expect(chapter?.reference).toBe("Génesis 5");
  });

  it("reconoce abreviaturas y prefijos únicos sin distinguir acentos", () => {
    expect(parseBibleReference("Ap 1:7", books)?.book.id).toBe("REV");
    expect(parseBibleReference("apoc 1:7", books)?.book.id).toBe("REV");
    expect(parseBibleReference("Sal 23", books)?.book.id).toBe("SAL");
    expect(parseBibleReference("genesis 1:1", books)?.book.id).toBe("GEN");
    expect(parseBibleReference("Jn 3:16", books)?.book.id).toBe("JHN");
  });

  it("no confunde texto libre con una referencia", () => {
    expect(parseBibleReference("viene con las nubes", books)).toBeNull();
    expect(parseBibleReference("nubes", books)).toBeNull();
    expect(parseBibleReference("Juan", books)).toBeNull();
    expect(looksLikeBibleReference("Apocalipsis 1:7", books)).toBe(true);
    expect(looksLikeBibleReference("misericordia", books)).toBe(false);
  });
});
