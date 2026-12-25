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

  test("selector de versículos filtra la lectura a un versículo concreto", async ({ page }) => {
    await page.goto("/biblia/juan/3");
    await expect(page.locator("main h1")).toContainText("Juan 3");
    const selector = page.getByRole("navigation", { name: "Versículos de Juan 3" });
    await expect(selector).toBeVisible();
    await expect(selector.getByRole("button")).toHaveCount(36);
    await expect(
      page.getByRole("link", { name: "Buscar en este capítulo" }),
    ).toHaveAttribute("href", "/buscar?tipo=versiculos&libro=JHN&capitulo=3");

    const verse16 = page.getByRole("button", { name: "Versículo 16 de Juan 3" });
    await verse16.click();
    await expect(verse16).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("article [data-verse]")).toHaveCount(36);
    await page.getByRole("link", { name: "Mostrar selección" }).click();
    await expect(page).toHaveURL(/\/biblia\/juan\/3\?v=16&filtrar=1#v16$/);
    await expect(page.locator("article [data-verse]")).toHaveCount(1);
    await expect(page.locator("#v16")).toContainText(/Porque de tal manera amó Dios/i);
    await expect(page.locator("#v16")).toHaveAttribute("data-highlighted", "true");
    await expect(page.locator("main")).toContainText("Filtro activo:");
    await expect(page.locator("main")).toContainText("mostrando solo el versículo 16");
    await expect(verse16).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("link", { name: "Versículo 17 →" }).click();
    await expect(page).toHaveURL(/v=17&filtrar=1#v17$/);
    await expect(page.locator("article [data-verse]")).toHaveCount(1);
    await expect(page.locator("#v17")).toContainText(/Porque no envió Dios a su Hijo/i);

    await page.getByRole("link", { name: "Ver capítulo completo" }).first().click();
    await expect(page).toHaveURL(/\/biblia\/juan\/3$/);
    await expect(page.locator("article [data-verse]")).toHaveCount(36);
    await expect(page.getByRole("button", { name: "Versículo 17 de Juan 3" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  test("selector permite elegir varios versículos continuos o alternados", async ({ page }) => {
    await page.goto("/biblia/genesis/32");
    await expect(page.locator("main h1")).toContainText("Génesis 32");
    const selector = page.getByRole("navigation", { name: "Versículos de Génesis 32" });
    await expect(selector).toBeVisible();
    await expect(selector.getByRole("button")).toHaveCount(32);
    await expect(page.locator("main")).toContainText("Ningún versículo seleccionado");

    const verse = (number: number) =>
      page.getByRole("button", { name: `Versículo ${number} de Génesis 32` });

    // Tres versículos continuos: 22, 23 y 24 (se muestran como rango 22–24).
    await verse(22).click();
    await verse(23).click();
    await verse(24).click();
    for (const number of [22, 23, 24]) {
      await expect(verse(number)).toHaveAttribute("aria-pressed", "true");
    }
    await expect(page.locator("main")).toContainText("3 versículos seleccionados");
    await expect(page.locator("main")).toContainText("los versículos 22–24");
    await expect(page.locator("article [data-verse]")).toHaveCount(32);
    await expect(page.getByRole("link", { name: "Mostrar selección" })).toHaveAttribute(
      "href",
      "/biblia/genesis/32?v=22-24&filtrar=1#v22",
    );

    await page.getByRole("link", { name: "Mostrar selección" }).click();
    await expect(page).toHaveURL(/\/biblia\/genesis\/32\?v=22-24&filtrar=1#v22$/);
    await expect(page.locator("article [data-verse]")).toHaveCount(3);
    for (const number of [22, 23, 24]) {
      await expect(page.locator(`#v${number}`)).toHaveAttribute("data-highlighted", "true");
    }
    await expect(page.locator("#v21")).toHaveCount(0);
    await expect(page.locator("#v25")).toHaveCount(0);
    await expect(page.locator("main")).toContainText("Filtro activo:");
    await expect(page.locator("main")).toContainText("mostrando solo los versículos 22–24");
    await expect(page.getByRole("link", { name: "← Versículo 21" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Versículo 25 →" })).toBeVisible();

    // Versículos alternados: 22 y 25 (sin incluir 23 ni 24).
    await page.getByRole("button", { name: "Limpiar selección" }).click();
    await expect(page.locator("main")).toContainText("Ningún versículo seleccionado");
    await verse(22).click();
    await verse(25).click();
    await expect(verse(23)).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("main")).toContainText("2 versículos seleccionados");
    await expect(page.locator("main")).toContainText("los versículos 22 y 25");
    await expect(page.getByRole("link", { name: "Mostrar selección" })).toHaveAttribute(
      "href",
      "/biblia/genesis/32?v=22,25&filtrar=1#v22",
    );

    await page.getByRole("link", { name: "Mostrar selección" }).click();
    await expect(page).toHaveURL(/\/biblia\/genesis\/32\?v=22(?:,|%2C)25&filtrar=1#v22$/);
    await expect(page.locator("article [data-verse]")).toHaveCount(2);
    await expect(page.locator("article #v22")).toBeVisible();
    await expect(page.locator("article #v25")).toBeVisible();
    await expect(page.locator("#v23")).toHaveCount(0);
    await expect(page.locator("#v24")).toHaveCount(0);
    await expect(page.locator("#v22")).toHaveAttribute("data-highlighted", "true");
    await expect(page.locator("#v25")).toHaveAttribute("data-highlighted", "true");
    await expect(page.locator("main")).toContainText("mostrando solo los versículos 22 y 25");
    await expect(verse(22)).toHaveAttribute("aria-pressed", "true");
    await expect(verse(23)).toHaveAttribute("aria-pressed", "false");
    await expect(verse(25)).toHaveAttribute("aria-pressed", "true");

    // Al volver a pulsar un versículo se quita de la selección local.
    await verse(22).click();
    await expect(verse(22)).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("main")).toContainText("1 versículo seleccionado");
    await page.getByRole("button", { name: "Limpiar selección" }).click();
    await expect(page.locator("main")).toContainText("Ningún versículo seleccionado");
    await expect(page.getByRole("link", { name: "Mostrar selección" })).toHaveCount(0);

    // Con Mayús + clic se marca un rango continuo desde el último pulsado.
    await verse(22).click();
    await verse(24).click({ modifiers: ["Shift"] });
    for (const number of [22, 23, 24]) {
      await expect(verse(number)).toHaveAttribute("aria-pressed", "true");
    }
    await expect(page.locator("main")).toContainText("3 versículos seleccionados");
    await expect(page.getByRole("link", { name: "Mostrar selección" })).toHaveAttribute(
      "href",
      "/biblia/genesis/32?v=22-24&filtrar=1#v22",
    );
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
