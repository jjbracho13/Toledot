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
    await expect(page.locator("main")).toContainText("2 genealogías seleccionadas");

    // Pulsar una genealogía la añade de inmediato a la comparación.
    const postdiluvianos = page.getByRole("button", { name: "Patriarcas postdiluvianos" });
    await expect(postdiluvianos).toHaveAttribute("aria-pressed", "false");
    await postdiluvianos.click();
    await expect(postdiluvianos).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/l=.*sem-a-abraham/);
    await expect(page.getByRole("heading", { name: "De Sem a Abraham", level: 2 })).toBeVisible();
    await expect(page.locator("main")).toContainText("3 genealogías seleccionadas");

    // Volver a pulsarla la quita.
    await postdiluvianos.click();
    await expect(postdiluvianos).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("heading", { name: "De Sem a Abraham", level: 2 })).toHaveCount(0);
    await expect(page.locator("main")).toContainText("2 genealogías seleccionadas");

    // El botón «Comparar genealogías» mantiene la selección actual.
    await page.getByRole("button", { name: "Comparar genealogías" }).click();
    await expect(page).toHaveURL(/l=adan-a-noe/);
    await expect(page.locator("main")).toContainText("2 genealogías seleccionadas");

    await page.goto("/genealogias?l=adan-a-noe,david-a-jesus,lucas-3");
    await expect(page.locator("main")).toContainText("Lucas");
  });

  test("mapa geográfico real, vista esquemática y fichas de lugar", async ({ page }) => {
    await page.goto("/lugares");
    await expect(page.locator("h1")).toContainText("Lugares");
    await expect(page.getByRole("application", { name: /Mapa geográfico interactivo/ })).toBeVisible();
    await expect(page.locator(".leaflet-container")).toBeVisible();
    await page.waitForFunction(
      () => document.querySelectorAll(".toledot-marker, .marker-cluster").length > 0,
    );
    await expect(page.getByRole("heading", { name: "Jerusalén" }).first()).toBeVisible();

    // Cambiar a la vista esquemática y volver al mapa real.
    await page.getByRole("link", { name: "Esquemático", exact: true }).click();
    await expect(page.locator("svg").first()).toBeVisible();
    await expect(page).toHaveURL(/mapa=esquematico/);
    await page.getByRole("link", { name: "Real", exact: true }).click();
    await expect(page.locator(".leaflet-container")).toBeVisible();

    // Filtrar por Italia y abrir la ficha de Roma desde el marcador.
    await page.goto("/lugares?region=Italia");
    const rome = page.locator('.leaflet-marker-icon[title="Roma"]');
    await expect(rome).toBeVisible();
    await page.waitForTimeout(1200);
    await rome.click({ force: true });
    await expect(page.locator(".leaflet-popup-content")).toContainText("Roma");
    await expect(page.locator(".leaflet-popup-content")).toContainText("Ver ficha completa");
    await expect(page.locator('article[id="lugar-roma"]')).toContainText("Roma");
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
