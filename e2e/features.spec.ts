import { expect, test } from "@playwright/test";

test.describe("Funciones bíblicas y de estudio", () => {
  test("ficha de Rut con árbol interactivo, coetáneos y citas", async ({ page }) => {
    await page.goto("/persona/rut");
    await expect(page.locator("h1")).toContainText("Rut");
    await expect(page.getByRole("application", { name: /Árbol genealógico interactivo/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Quiénes vivieron cerca de su tiempo" })).toBeVisible();
    await expect(page.getByText("Citas bíblicas").first()).toBeVisible();
    // Cambiar de disposición del árbol
    await page.getByRole("button", { name: "Radial" }).click();
    await expect(page.getByRole("button", { name: "Radial" })).toHaveAttribute("aria-pressed", "true");
  });

  test("ficha con homónimos y etiquetas (Judas Iscariote)", async ({ page }) => {
    await page.goto("/persona/judas-iscariote");
    await expect(page.getByText("Otros llamados «Judas Iscariote»").or(page.getByText("Homónimos y aclaración"))).toBeVisible();
  });

  test("calculadora de parentesco con ruta paso a paso", async ({ page }) => {
    await page.goto("/parentesco?a=rut&b=david");
    await expect(page.getByText("Ruta paso a paso")).toBeVisible();
    await expect(page.locator("ol li").first()).toContainText("Rut");
    await page.goto("/parentesco?a=david&b=jesus");
    await expect(page.getByText(/vínculos? en la ruta más corta/)).toBeVisible();
  });

  test("cronología con selector de sistema", async ({ page }) => {
    await page.goto("/cronologia");
    await expect(page.getByRole("link", { name: /Ussher/ })).toBeVisible();
    await page.goto("/cronologia?sistema=septuaginta");
    await expect(page.locator("main")).toContainText("(LXX)");
    await expect(page.locator("main")).toContainText("Septuaginta");
    await page.goto("/cronologia?sistema=usher");
    await expect(page.locator("main")).toContainText("Ussher");
  });

  test("genealogías en paralelo permiten cambiar de linaje", async ({ page }) => {
    await page.goto("/genealogias");
    await expect(page.locator("h1")).toContainText("Genealogías");
    await expect(page.locator("main")).toContainText("Adán");
    await page.goto("/genealogias?l=adan-a-noe,david-a-jesus,lucas-3");
    await expect(page.locator("main")).toContainText("Lucas");
  });

  test("mapa de lugares esquemático y fichas de lugar", async ({ page }) => {
    await page.goto("/lugares");
    await expect(page.locator("h1")).toContainText("Lugares");
    await expect(page.locator("svg").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Jerusalén" }).first()).toBeVisible();
  });

  test("planes de estudio y colecciones sin sesión", async ({ page }) => {
    await page.goto("/planes");
    await expect(page.locator("main")).toContainText("Los patriarcas en 7 días");
    await page.getByRole("link", { name: /Los patriarcas en 7 días/ }).first().click();
    await expect(page.locator("h1")).toContainText("Los patriarcas en 7 días");
    await expect(page.getByText("Día 1 ·")).toBeVisible();
    await page.goto("/colecciones");
    await expect(page.locator("main")).toContainText("Inicia sesión para crear colecciones");
  });

  test("imagen Open Graph dinámica de la ficha", async ({ request }) => {
    const response = await request.get("/persona/rut/opengraph-image");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  });
});
