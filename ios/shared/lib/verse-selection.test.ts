import { describe, expect, it } from "vitest";
import {
  bibleVerseFilterHref,
  bibleVerseSelectionHref,
  formatVerseSelectionLabel,
  normalizeVerseSelection,
  parseVerseSelection,
  serializeVerseSelection,
  toggleVerseSelection,
} from "./verse-selection";

describe("selección múltiple de versículos", () => {
  it("normaliza, ordena y deduplica números de versículo", () => {
    expect(normalizeVerseSelection([25, 22, 25, 0, -1, 1.5, 23])).toEqual([22, 23, 25]);
  });

  it("serializa selecciones continuas y alternadas en rangos legibles", () => {
    expect(serializeVerseSelection([])).toBe("");
    expect(serializeVerseSelection([22])).toBe("22");
    expect(serializeVerseSelection([22, 23, 24])).toBe("22-24");
    expect(serializeVerseSelection([25, 22])).toBe("22,25");
    expect(serializeVerseSelection([25, 22, 23])).toBe("22-23,25");
    expect(serializeVerseSelection([22, 23, 24, 28])).toBe("22-24,28");
  });

  it("añade y quita versículos de la selección actual", () => {
    expect(toggleVerseSelection([], 22)).toEqual([22]);
    expect(toggleVerseSelection([22], 23)).toEqual([22, 23]);
    expect(toggleVerseSelection([22, 23], 22)).toEqual([23]);
    expect(toggleVerseSelection([22, 25], 23)).toEqual([22, 23, 25]);
    expect(toggleVerseSelection([22], 0)).toEqual([22]);
  });

  it("interpreta selecciones continuas, alternadas y rangos combinados", () => {
    expect(parseVerseSelection(undefined, 32)).toEqual([]);
    expect(parseVerseSelection("", 32)).toEqual([]);
    expect(parseVerseSelection("abc", 32)).toEqual([]);
    expect(parseVerseSelection("22", 32)).toEqual([22]);
    expect(parseVerseSelection("22-24", 32)).toEqual([22, 23, 24]);
    expect(parseVerseSelection("22,25", 32)).toEqual([22, 25]);
    expect(parseVerseSelection("22, 25", 32)).toEqual([22, 25]);
    expect(parseVerseSelection("25,22,23", 32)).toEqual([22, 23, 25]);
    expect(parseVerseSelection("22-24,28", 32)).toEqual([22, 23, 24, 28]);
    expect(parseVerseSelection("22-99", 32)).toEqual(Array.from({ length: 11 }, (_, i) => 22 + i));
    expect(parseVerseSelection("99", 32)).toEqual([]);
    expect(parseVerseSelection("0,22,abc,25", 32)).toEqual([22, 25]);
    expect(parseVerseSelection("22", 0)).toEqual([]);
  });

  it("describe la selección con texto natural en español", () => {
    expect(formatVerseSelectionLabel([])).toBe("");
    expect(formatVerseSelectionLabel([16])).toBe("el versículo 16");
    expect(formatVerseSelectionLabel([22, 23, 24])).toBe("los versículos 22–24");
    expect(formatVerseSelectionLabel([25, 22])).toBe("los versículos 22 y 25");
    expect(formatVerseSelectionLabel([22, 24, 25])).toBe("los versículos 22, 24 y 25");
  });

  it("construye enlaces internos para aplicar la selección", () => {
    expect(bibleVerseSelectionHref({ slug: "genesis" }, 32, [])).toBe("/biblia/genesis/32");
    expect(bibleVerseSelectionHref({ slug: "genesis" }, 32, [22, 23, 24])).toBe(
      "/biblia/genesis/32?v=22-24&filtrar=1#v22",
    );
    expect(bibleVerseSelectionHref({ slug: "genesis" }, 32, [22, 25])).toBe(
      "/biblia/genesis/32?v=22,25&filtrar=1#v22",
    );
    expect(bibleVerseFilterHref({ slug: "juan" }, 3, 16)).toBe(
      "/biblia/juan/3?v=16&filtrar=1#v16",
    );
  });
});
