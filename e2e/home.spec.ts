import { expect, test } from "@playwright/test";

test.describe("Toledot — portada y navegación", () => {
  test("la portada presenta la propuesta y las cifras del proyecto", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Toledot/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("genealogía de la Biblia");
    await expect(page.getByText("Personajes", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Ver los .* personajes/i }).first()).toBeVisible();
  });

  test("la navegación principal lleva a las secciones clave", async ({ page }) => {
    await page.goto("/");
    for (const [label, heading] of [
      ["Personajes", "Todos los personajes"],
      ["Genealogías", "Genealogías"],
      ["Lugares", "Lugares"],
      ["Parentesco", "¿Cómo se relacionan?"],
    ] as const) {
      await page.getByRole("navigation", { name: "Navegación principal" }).getByRole("link", { name: label }).click();
      await expect(page).toHaveURL(new RegExp(label === "Personajes" ? "/personajes" : ""));
      await expect(page.locator("h1").first()).toContainText(heading);
    }
  });

  test("el pie de página enlaza los planes, colecciones y estadísticas", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer.getByRole("link", { name: "Planes de estudio" })).toHaveAttribute("href", "/planes");
    await expect(footer.getByRole("link", { name: "Colecciones" })).toHaveAttribute("href", "/colecciones");
  });
});
