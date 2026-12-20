import { describe, expect, it } from "vitest";
import { formatYear, lifespanLabel, normalizeText, slugify } from "@/lib/utils";
import { allPeople, buildSearchText } from "@/data";
import { validatePlaces } from "@/data/places";
import { studyPlans } from "@/data/study-plans";

describe("utilidades de texto y fechas", () => {
  it("normaliza acentos y mayúsculas", () => {
    expect(normalizeText("Matusalén")).toBe("matusalen");
    expect(normalizeText("  JOSÉ  ")).toBe("jose");
  });

  it("formatea años bíblicos", () => {
    expect(formatYear(1656)).toBe("1656 AM");
    expect(formatYear(null)).toBe("—");
  });

  it("muestra edades estimadas con aproximación", () => {
    expect(lifespanLabel(930, false)).toContain("930");
    expect(lifespanLabel(40, true)).toContain("≈");
  });

  it("genera slugs seguros", () => {
    expect(slugify("María Magdalena")).toBe("maria-magdalena");
  });
});

describe("integridad de los datos", () => {
  it("todos los personajes tienen identificador único, citas y referencias válidas", () => {
    const ids = new Set<string>();
    for (const person of allPeople) {
      expect(ids.has(person.id), `ID duplicado ${person.id}`).toBe(false);
      ids.add(person.id);
    }
    for (const person of allPeople) {
      expect(person.citations.length, `sin citas: ${person.id}`).toBeGreaterThan(0);
      for (const ref of [person.father, person.mother, ...(person.spouses ?? [])]) {
        if (ref) expect(ids.has(ref), `referencia rota ${person.id} → ${ref}`).toBe(true);
      }
    }
    expect(validatePlaces(ids)).toEqual([]);
  });

  it("los planes de estudio solo referencian personajes existentes", () => {
    const ids = new Set(allPeople.map((p) => p.id));
    for (const plan of studyPlans) {
      for (const step of plan.steps) {
        for (const personId of step.people) {
          expect(ids.has(personId), `${plan.id}: ${personId}`).toBe(true);
        }
      }
    }
  });

  it("el texto de búsqueda incluye etiquetas y aclaraciones", () => {
    const person = allPeople.find((p) => p.id === "pablo");
    expect(person).toBeDefined();
    const text = buildSearchText({ ...person!, tags: ["apóstol"], disambiguation: "Saulo de Tarso" });
    expect(text).toContain("apostol");
    expect(text).toContain("saulo de tarso");
  });
});
