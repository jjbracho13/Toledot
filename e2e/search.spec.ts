import { expect, test } from "@playwright/test";

test.describe("Búsqueda de personajes y texto bíblico", () => {
  test("directorio con filtros por etiqueta y letra", async ({ page }) => {
    await page.goto("/personajes?tag=rey");
    await expect(page.locator("h1")).toContainText("Todos los personajes");
    await expect(page.getByText(/con la etiqueta «rey»/)).toBeVisible();
    await expect(page.getByRole("link", { name: /^D/ }).first()).toBeVisible();
    await page.getByRole("link", { name: "Profetas" }).count();
    await page.goto("/personajes?tag=profeta");
    await expect(page.getByText(/con la etiqueta «profeta»/)).toBeVisible();
  });

  test("búsqueda de personajes tolerante a acentos y mayúsculas", async ({ page }) => {
    await page.goto("/buscar?q=jose");
    await expect(page.getByText(/coincidencias encontradas/)).toBeVisible();
    await expect(page.getByRole("link", { name: /José/ }).first()).toBeVisible();
    await page.goto("/buscar?q=rey");
    await expect(page.locator("main")).toContainText("coincidencias encontradas");
  });

  test("búsqueda de texto bíblico por referencia y por palabra", async ({ page }) => {
    await page.goto("/buscar?tipo=versiculos&q=Juan%203:16");
    await expect(page.getByText("Referencia reconocida")).toBeVisible();
    await expect(page.locator("main")).toContainText("amó");
    await expect(page.locator("main")).toContainText("Juan 3:16");

    await page.goto("/buscar?tipo=versiculos&q=G%C3%A9nesis%205");
    await expect(page.locator("main")).toContainText("Génesis 5:1");

    await page.goto("/buscar?tipo=versiculos&q=misericordia");
    await expect(page.getByText(/Búsqueda por texto en RVR1960/)).toBeVisible();
    await expect(page.getByText(/versículos/).first()).toBeVisible();
  });

  test("el historial local recuerda las búsquedas en el dispositivo", async ({ page }) => {
    await page.goto("/buscar?q=Jos%C3%A9");
    await page.waitForFunction(() =>
      localStorage.getItem("toledot-search-history")?.includes("José"),
    );
    await page.goto("/buscar");
    await expect(page.getByText("Búsquedas recientes en este dispositivo")).toBeVisible();
    await expect(page.getByRole("link", { name: /José/ }).last()).toBeVisible();
    await page.getByRole("button", { name: "Borrar historial" }).click();
    await expect(page.getByText("Búsquedas recientes en este dispositivo")).toHaveCount(0);
  });

  test("cambio de tema claro, pergamino y oscuro", async ({ page }) => {
    await page.goto("/");
    const toggle = page.getByRole("button", { name: /Cambiar|Tema/i }).first();
    await toggle.click();
    await expect(page.locator("html")).toHaveClass(/sepia/);
    await toggle.click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await toggle.click();
    await expect(page.locator("html")).not.toHaveClass(/dark|sepia/);
  });
});
