import { describe, expect, it } from "vitest";
import {
  stripQuoteWrappers,
  verseHighlightQuery,
  verseSearchPhrase,
  verseSearchTokens,
} from "./search-query";

describe("consulta de texto bíblico", () => {
  it("quita comillas exteriores sin tocar el texto interior", () => {
    expect(stripQuoteWrappers("«porque de tal manera»")).toBe("porque de tal manera");
    expect(stripQuoteWrappers('"de tal manera amó Dios"')).toBe("de tal manera amó Dios");
    expect(stripQuoteWrappers("  'misericordia'  ")).toBe("misericordia");
  });

  it("normaliza acentos, mayúsculas y puntuación en palabras", () => {
    expect(verseSearchTokens("«Porque de tal manera, amó Dios!»")).toEqual([
      "porque",
      "de",
      "tal",
      "manera",
      "amo",
      "dios",
    ]);
  });

  it("construye una frase exacta con espacios simples", () => {
    expect(verseSearchPhrase("  Porque   de tal manera, ")).toBe("porque de tal manera");
    expect(verseSearchPhrase(["mas", "tenga", "vida", "eterna"])).toBe("mas tenga vida eterna");
  });

  it("omite términos de una letra al resaltar", () => {
    expect(verseHighlightQuery(["fe", "y", "vida"])).toBe("fe vida");
  });
});
