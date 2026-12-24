import { expect, test } from "@playwright/test";

test.describe("Biblia integrada", () => {
  test("índice con los 66 libros y lector interno de Génesis a Apocalipsis", async ({ page }) => {
    await page.goto("/biblia");
    await expect(page.locator("main h1")).toContainText("La Biblia completa");
    await expect(page.locator("main")).toContainText("66 libros");
    await expect(page.locator("main")).toContainText("1189 capítulos");
    await expect(page.locator("main")).toContainText("31.092 versículos");
    await expect(page.locator('main a[href="/biblia/genesis/1"]').first()).toBeVisible();
    await expect(page.locator('main a[href="/biblia/apocalipsis/1"]').first()).toBeVisible();

    // Un enlace con versículo destaca el pasaje y permite seguir con el siguiente capítulo.
    await page.goto("/biblia/genesis/2?v=7#v7");
    await expect(page.locator("main h1")).toContainText("Génesis 2");
    const verse7 = page.locator("#v7");
    await expect(verse7).toContainText(/Formó, pues, Jehová Dios al hombre del polvo/i);
    await expect(verse7).toHaveAttribute("data-highlighted", "true");
    await expect(page.locator("#v8")).not.toHaveAttribute("data-highlighted", "true");
    await page.getByRole("link", { name: "Capítulo siguiente: Génesis 3" }).first().click();
    await expect(page).toHaveURL(/\/biblia\/genesis\/3$/);
    await expect(page.locator("main h1")).toContainText("Génesis 3");

    // El último capítulo de la Biblia está completo y cierra la navegación.
    await page.goto("/biblia/apocalipsis/22");
    await expect(page.locator("main h1")).toContainText("Apocalipsis 22");
    await expect(page.locator("#v21")).toContainText(/La gracia de nuestro Señor Jesucristo/i);
    await expect(
      page.getByRole("link", { name: "Capítulo anterior: Apocalipsis 21" }).first(),
    ).toBeVisible();
    await expect(
      page.locator('nav[aria-label="Navegación entre capítulos"]').first(),
    ).toContainText("Fin de la Biblia");
  });

  test("citas y búsqueda enlazan a la Biblia interna sin salir de Toledot", async ({ page }) => {
    await page.goto("/buscar?q=" + encodeURIComponent("Apocalipsis 1:7"));
    const contextLink = page.getByRole("link", { name: "Leer en contexto" }).first();
    await expect(contextLink).toHaveAttribute("href", "/biblia/apocalipsis/1?v=7#v7");
    await contextLink.click();
    await expect(page).toHaveURL(/\/biblia\/apocalipsis\/1\?v=7#v7$/);
    await expect(page.locator("#v7")).toContainText(/He aquí que viene con las nubes/i);
    await expect(page.locator("#v7")).toHaveAttribute("data-highlighted", "true");

    await page.goto("/linaje/adan-a-noe");
    const lineageCitation = page.getByRole("link", { name: /Génesis 5:1-32/ });
    await expect(lineageCitation).toHaveAttribute("href", "/biblia/genesis/5?v=1-32#v1");
    await expect(page.locator('main a[href*="biblegateway"]')).toHaveCount(0);

    await page.goto("/persona/adam");
    await expect(page.locator('main a[href^="/biblia/"]').first()).toHaveAttribute(
      "href",
      /^\/biblia\//,
    );
    await expect(page.locator('main a[href*="biblegateway"]')).toHaveCount(0);
  });
});
