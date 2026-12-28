import { describe, expect, it } from "vitest";
import {
  buildVocabulary,
  correctTokens,
  editDistance,
  suggestCorrection,
  suggestToken,
} from "./fuzzy";

const vocabulary = buildVocabulary([
  "Porque de tal manera amó Dios al mundo",
  "la corona de justicia",
  "misericordia y verdad",
  "coronas de oro",
]);

describe("búsqueda aproximada de palabras bíblicas", () => {
  it("calcula distancia de edición con transposiciones", () => {
    expect(editDistance("corona", "corona")).toBe(0);
    expect(editDistance("corrona", "corona")).toBe(1);
    expect(editDistance("dabid", "david")).toBe(1);
    expect(editDistance("misericordya", "misericordia")).toBe(1);
  });

  it("crea vocabulario normalizado y cuenta versículos únicos", () => {
    expect(vocabulary.get("corona")).toBe(1);
    expect(vocabulary.get("coronas")).toBe(1);
    expect(vocabulary.get("de")).toBe(3);
    expect(vocabulary.has("Corona")).toBe(false);
  });

  it("sugiere la palabra conocida más parecida según longitud", () => {
    expect(suggestToken("corona", vocabulary)).toEqual({ token: "corona", distance: 0 });
    expect(suggestToken("corrona", vocabulary)).toEqual({ token: "corona", distance: 1 });
    expect(suggestToken("misericordya", vocabulary)).toEqual({
      token: "misericordia",
      distance: 1,
    });
    // Las palabras muy cortas no se corrigen para evitar falsos positivos.
    expect(suggestToken("foo", vocabulary)).toBeNull();
  });

  it("corrige solo las palabras desconocidas de la consulta", () => {
    const result = correctTokens(["corrona", "de", "justicia"], vocabulary);
    expect(result.tokens).toEqual(["corona", "de", "justicia"]);
    expect(result.corrections).toEqual([{ from: "corrona", to: "corona" }]);
    expect(correctTokens(["corona", "justicia"], vocabulary).corrections).toEqual([]);
  });

  it("suggestCorrection devuelve null si no cambia nada o falta una palabra", () => {
    expect(suggestCorrection(["corona", "justicia"], vocabulary)).toBeNull();
    expect(suggestCorrection(["corrona", "justicia"], vocabulary)).toEqual({
      tokens: ["corona", "justicia"],
      changed: true,
    });
    expect(suggestCorrection(["zzzzzz", "justicia"], vocabulary)).toBeNull();
  });
});
