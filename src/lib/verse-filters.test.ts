import { describe, expect, it } from "vitest";
import {
  formatChapterFilter,
  formatNumberList,
  formatVerseFilter,
  parseNumberList,
} from "./verse-filters";

describe("filtros múltiples de capítulos y versículos", () => {
  it("parsea listas separadas por comas, sin duplicados y ordenadas", () => {
    expect(parseNumberList("3, 1, 2, 2, 0, -4, x, 5")).toEqual([1, 2, 3, 5]);
    expect(parseNumberList("")).toEqual([]);
  });

  it("comprime números consecutivos en rangos legibles", () => {
    expect(formatNumberList([1, 2, 3, 5])).toBe("1–3, 5");
    expect(formatNumberList([7])).toBe("7");
    expect(formatNumberList([])).toBe("");
  });

  it("describe capítulos y versículos en singular o plural", () => {
    expect(formatChapterFilter([3])).toBe("capítulo 3");
    expect(formatChapterFilter([3, 4, 5])).toBe("capítulos 3–5");
    expect(formatVerseFilter([16])).toBe("versículo 16");
    expect(formatVerseFilter([16, 17])).toBe("versículos 16–17");
  });
});
