import { describe, expect, it } from "vitest";
import {
  normalizeRedLetterRanges,
  redLetterKey,
  splitRedLetter,
} from "./red-letter";

describe("letras rojas", () => {
  it("divide el texto en fragmentos rojos y normales sin perder caracteres", () => {
    const text = "Jesús le dijo: «Yo soy el camino, y la verdad, y la vida.»";
    const start = text.indexOf("«");
    const end = text.indexOf("»") + 1;
    const parts = splitRedLetter(text, [[start, end]]);
    expect(parts.filter((part) => part.red).map((part) => part.text)).toEqual([
      "«Yo soy el camino, y la verdad, y la vida.»",
    ]);
    expect(parts.map((part) => part.text).join("")).toBe(text);
  });

  it("ordena, recorta y fusiona rangos solapados o contiguos", () => {
    const text = "abcdefghij";
    expect(normalizeRedLetterRanges(text, [[5, 9], [1, 3], [3, 4], [-2, 2], [8, 99], [7, 7]])).toEqual([
      [0, 4],
      [5, 10],
    ]);
    expect(splitRedLetter("abc", []).map((part) => part.red)).toEqual([false]);
  });

  it("tolera rangos ausentes o fuera de límites", () => {
    expect(splitRedLetter("abc", undefined)).toEqual([{ text: "abc", red: false }]);
    expect(splitRedLetter("abc", [[2, 100]])).toEqual([
      { text: "ab", red: false },
      { text: "c", red: true },
    ]);
  });

  it("genera claves estables por libro, capítulo y versículo", () => {
    expect(redLetterKey(43, 3, 16)).toBe("43:3:16");
  });
});
