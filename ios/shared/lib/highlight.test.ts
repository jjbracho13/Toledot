import { describe, expect, it } from "vitest";
import { highlightRanges, splitHighlighted } from "./highlight";

describe("resaltado de búsqueda", () => {
  it("ignora mayúsculas y acentos y conserva los índices originales", () => {
    const text = "Y él dijo: «Génesis» es el libro de los orígenes.";
    const parts = splitHighlighted(text, "genesis");
    const marked = parts.filter((part) => part.highlight).map((part) => part.text);
    expect(marked).toEqual(["Génesis"]);
    expect(parts.map((part) => part.text).join("")).toBe(text);
  });

  it("marca varias palabras de la consulta", () => {
    const text = "misericordia y verdad; misericordioso es el Señor.";
    const parts = splitHighlighted(text, "misericordia verdad");
    const marked = parts.filter((part) => part.highlight).map((part) => part.text);
    expect(marked).toEqual(["misericordia", "verdad"]);
  });

  it("fusiona rangos solapados sin duplicar texto", () => {
    const text = "la verdad y la misericordia";
    const parts = splitHighlighted(text, "verdad dad");
    const marked = parts.filter((part) => part.highlight).map((part) => part.text);
    expect(marked).toEqual(["verdad"]);
    expect(parts.map((part) => part.text).join("")).toBe(text);
  });

  it("no resalta términos de una sola letra ni consultas vacías", () => {
    expect(highlightRanges("La luz", "l")).toEqual([]);
    expect(highlightRanges("La luz", "   ")).toEqual([]);
  });

  it("funciona con caracteres Unicode compuestos", () => {
    const text = "José y María";
    const ranges = highlightRanges(text, "jose maria");
    expect(ranges.map((range) => text.slice(range.start, range.end))).toEqual([
      "José",
      "María",
    ]);
  });
});
