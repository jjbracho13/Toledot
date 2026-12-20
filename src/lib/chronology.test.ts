import { describe, expect, it } from "vitest";
import {
  CHRONOLOGY_SYSTEMS,
  chronologyById,
  formatEventYear,
  isChronologySystem,
} from "@/lib/chronology";

describe("cronologías bíblicas", () => {
  const event = { yearLabel: "año 1656 AM (el diluvio)", yearAm: 1656, era: "antediluviano" };

  it("reconoce los cuatro sistemas", () => {
    expect(CHRONOLOGY_SYSTEMS).toHaveLength(4);
    expect(isChronologySystem("usher")).toBe(true);
    expect(isChronologySystem("septuaginta")).toBe(true);
    expect(isChronologySystem("desconocido")).toBe(false);
    expect(chronologyById.get("masoretica")?.label).toBe("Masorética");
  });

  it("la cronología masorética conserva la etiqueta original", () => {
    expect(formatEventYear(event, "masoretica")).toBe(event.yearLabel);
  });

  it("la Septuaginta suma 1386 años AM", () => {
    expect(formatEventYear(event, "septuaginta")).toContain("3042");
  });

  it("Ussher convierte AM a años antes de Cristo", () => {
    expect(formatEventYear(event, "usher")).toContain("2349");
  });

  it("la arqueológica respeta las fechas a.C./d.C. explícitas", () => {
    expect(formatEventYear({ yearLabel: "586 a.C.", yearAm: 3419, era: "exilio" }, "arqueologica")).toBe(
      "586 a.C.",
    );
  });
});
