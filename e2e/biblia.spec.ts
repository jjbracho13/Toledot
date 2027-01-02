import { expect, test } from "@playwright/test";

test.describe("Biblia integrada", () => {
  test("índice con los 66 libros y lector interno de Génesis a Apocalipsis", async ({ page }) => {
    await page.goto("/biblia");
    await expect(page.locator("main h1")).toContainText("La Biblia completa");
    await expect(page.locator("main")).toContainText("66 libros");
    await expect(page.locator("main")).toContainText("1189 capítulos");
    await expect(page.locator("main")).toContainText("31.104 versículos");
    await expect(page.locator('main a[href="/biblia/genesis/1"]').first()).toBeVisible();
    await expect(page.locator('main a[href="/biblia/apocalipsis/1"]').first()).toBeVisible();

    // Un enlace con versículo destaca el pasaje y permite seguir con el siguiente capítulo.
    await page.goto("/biblia/genesis/2?v=7#v7");
    await expect(page.locator("main h1")).toContainText("Génesis 2");
    const verse7 = page.locator("#v7");
    await expect(verse7).toContainText(/Entonces Jehová Dios formó al hombre del polvo/i);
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
    const selector = page.getByRole("group", { name: "Versículos de Juan 3" });
    await expect(selector).toBeHidden();
    await page.getByRole("button", { name: "Versículos: Todos (36)" }).click();
    await expect(selector).toBeVisible();
    await expect(selector.getByRole("button")).toHaveCount(36);

    const verse16 = page.getByRole("button", { name: "Versículo 16 de Juan 3" });
    await verse16.click();
    // Pulsación corta: selecciona el versículo y cierra el desplegable.
    await expect(selector).toBeHidden();
    await expect(page).toHaveURL(/\/biblia\/juan\/3\?v=16&filtrar=1#v16$/);
    await expect(page.locator("article p[data-verse]")).toHaveCount(1);
    await expect(page.locator("#v16")).toContainText(/Porque de tal manera amó Dios/i);
    await expect(page.locator("#v16")).toHaveAttribute("data-highlighted", "true");
    await expect(page.locator("main")).toContainText("Filtro activo:");
    await expect(page.locator("main")).toContainText("mostrando solo el versículo 16");

    await page.getByRole("button", { name: "Versículos: 1 de 36" }).click();
    await expect(selector).toBeVisible();
    await expect(verse16).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Versículos: 1 de 36" }).click();
    await expect(selector).toBeHidden();

    await page.getByRole("button", { name: "Versículo 17 →" }).click();
    await expect(page).toHaveURL(/v=17&filtrar=1#v17$/);
    await expect(page.locator("article p[data-verse]")).toHaveCount(1);
    await expect(page.locator("#v17")).toContainText(/Porque no envió Dios a su Hijo/i);
    await page.getByRole("button", { name: "Versículos: 1 de 36" }).click();
    await expect(selector).toBeVisible();
    await expect(verse16).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("button", { name: "Versículo 17 de Juan 3" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "Versículos: 1 de 36" }).click();
    await expect(selector).toBeHidden();

    await page.getByRole("button", { name: "Ver capítulo completo" }).click();
    await expect(page).toHaveURL(/\/biblia\/juan\/3$/);
    await expect(page.locator("article p[data-verse]")).toHaveCount(36);
    await page.getByRole("button", { name: "Versículos: Todos (36)" }).click();
    await expect(selector).toBeVisible();
    await expect(page.getByRole("button", { name: "Versículo 17 de Juan 3" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  test("selector permite elegir varios versículos continuos o alternados", async ({ page }) => {
    await page.goto("/biblia/genesis/32");
    await expect(page.locator("main h1")).toContainText("Génesis 32");
    const selector = page.getByRole("group", { name: "Versículos de Génesis 32" });
    await expect(selector).toBeHidden();
    await page.getByRole("button", { name: "Versículos: Todos (32)" }).click();
    await expect(selector).toBeVisible();
    await expect(selector.getByRole("button")).toHaveCount(32);

    const verse = (number: number) =>
      page.getByRole("button", { name: `Versículo ${number} de Génesis 32` });
    const articleVerses = page.locator("article p[data-verse]");

    const selectorTrigger = (label: string) =>
      page.getByRole("button", { name: label });
    const allToggle = page.getByRole("button", {
      name: "Todos los versículos de Génesis 32",
      exact: true,
    });
    const longPress = async (number: number) => {
      const box = await verse(number).boundingBox();
      expect(box).toBeTruthy();
      if (!box) return;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(450);
      await page.mouse.up();
    };

    // Pulsación corta: selecciona el versículo 22 y cierra el panel.
    await verse(22).click();
    await expect(selector).toBeHidden();
    await expect(page).toHaveURL(/\/biblia\/genesis\/32\?v=22&filtrar=1#v22$/);
    await expect(articleVerses).toHaveCount(1);

    // Reabrir: el 22 sigue marcado. Una pulsación larga inicia la selección
    // múltiple y mantiene el panel abierto para seguir eligiendo.
    await selectorTrigger("Versículos: 1 de 32").click();
    await expect(selector).toBeVisible();
    await expect(verse(22)).toHaveAttribute("aria-pressed", "true");
    await longPress(23);
    await expect(selector).toBeVisible();
    await expect(verse(23)).toHaveAttribute("aria-pressed", "true");
    await expect(articleVerses).toHaveCount(2);

    // En modo de selección múltiple, un toque corto añade sin cerrar.
    await verse(24).click();
    await expect(selector).toBeVisible();
    await expect(page).toHaveURL(/\/biblia\/genesis\/32\?v=22-24&filtrar=1#v22$/);
    await expect(articleVerses).toHaveCount(3);
    for (const number of [22, 23, 24]) {
      await expect(verse(number)).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(`#v${number}`)).toHaveAttribute("data-highlighted", "true");
    }
    await expect(page.locator("#v21")).toHaveCount(0);
    await expect(page.locator("#v25")).toHaveCount(0);
    // La rejilla sigue mostrando todos los números para poder ampliar la selección.
    await expect(selector.getByRole("button")).toHaveCount(32);
    await expect(page.locator("main")).toContainText("los versículos 22–24");
    await expect(page.locator("main")).toContainText("Filtro activo:");
    await expect(page.locator("main")).toContainText("mostrando solo los versículos 22–24");
    await expect(page.getByRole("button", { name: "← Versículo 21" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Versículo 25 →" })).toBeVisible();

    // Otra pulsación larga termina la selección y cierra el panel.
    await longPress(23);
    await expect(selector).toBeHidden();
    await expect(articleVerses).toHaveCount(3);
    await expect(selectorTrigger("Versículos: 3 de 32")).toBeVisible();

    // Versículos alternados: 22 y 25 (sin incluir 23 ni 24).
    await selectorTrigger("Versículos: 3 de 32").click();
    await allToggle.click();
    await expect(selector).toBeVisible();
    await expect(page).toHaveURL(/\/biblia\/genesis\/32$/);
    await expect(articleVerses).toHaveCount(32);
    await expect(selectorTrigger("Versículos: Todos (32)")).toBeVisible();
    await verse(22).click();
    await expect(selector).toBeHidden();
    await selectorTrigger("Versículos: 1 de 32").click();
    await expect(selector).toBeVisible();
    await expect(verse(22)).toHaveAttribute("aria-pressed", "true");
    await verse(25).click();
    await expect(selector).toBeHidden();
    await expect(page).toHaveURL(/\/biblia\/genesis\/32\?v=22(?:,|%2C)25&filtrar=1#v22$/);
    await expect(articleVerses).toHaveCount(2);
    await expect(page.locator("article #v22")).toBeVisible();
    await expect(page.locator("article #v25")).toBeVisible();
    await expect(page.locator("#v23")).toHaveCount(0);
    await expect(page.locator("#v24")).toHaveCount(0);
    await expect(page.locator("#v22")).toHaveAttribute("data-highlighted", "true");
    await expect(page.locator("#v25")).toHaveAttribute("data-highlighted", "true");
    await expect(page.locator("main")).toContainText("los versículos 22 y 25");
    await expect(page.locator("main")).toContainText("mostrando solo los versículos 22 y 25");

    await selectorTrigger("Versículos: 2 de 32").click();
    await expect(selector).toBeVisible();
    await expect(verse(22)).toHaveAttribute("aria-pressed", "true");
    await expect(verse(25)).toHaveAttribute("aria-pressed", "true");

    // Al volver a pulsar un versículo se quita, se cierra y el filtro se actualiza.
    await verse(22).click();
    await expect(selector).toBeHidden();
    await expect(page.locator("main")).toContainText("mostrando solo el versículo 25");
    await expect(articleVerses).toHaveCount(1);
    await expect(page).toHaveURL(/\/biblia\/genesis\/32\?v=25&filtrar=1#v25$/);
    await selectorTrigger("Versículos: 1 de 32").click();
    await expect(selector).toBeVisible();
    await allToggle.click();
    await expect(articleVerses).toHaveCount(32);
    await expect(selectorTrigger("Versículos: Todos (32)")).toBeVisible();

    // Arrastrar el cursor sobre la rejilla selecciona los versículos seguidos.
    const box22 = await verse(22).boundingBox();
    const box23 = await verse(23).boundingBox();
    const box24 = await verse(24).boundingBox();
    expect(box22 && box23 && box24).toBeTruthy();
    if (box22 && box23 && box24) {
      await page.mouse.move(box22.x + box22.width / 2, box22.y + box22.height / 2);
      await page.mouse.down();
      await page.mouse.move(box23.x + box23.width / 2, box23.y + box23.height / 2, { steps: 4 });
      await page.mouse.move(box24.x + box24.width / 2, box24.y + box24.height / 2, { steps: 4 });
      await page.mouse.up();
    }
    for (const number of [22, 23, 24]) {
      await expect(verse(number)).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(`#v${number}`)).toHaveAttribute("data-highlighted", "true");
    }
    await expect(articleVerses).toHaveCount(3);
    await expect(page).toHaveURL(/\/biblia\/genesis\/32\?v=22-24&filtrar=1#v22$/);
    await expect(page.locator("main")).toContainText("mostrando solo los versículos 22–24");

    // Un enlace directo con selección múltiple también abre el filtro aplicado.
    await page.goto("/biblia/genesis/32?v=22,25&filtrar=1#v22");
    await expect(articleVerses).toHaveCount(2);
    await expect(page.locator("article #v22")).toBeVisible();
    await expect(page.locator("article #v25")).toBeVisible();
    await page.getByRole("button", { name: "Versículos: 2 de 32" }).click();
    await expect(verse(22)).toHaveAttribute("aria-pressed", "true");
    await expect(verse(23)).toHaveAttribute("aria-pressed", "false");
    await expect(verse(25)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("main")).toContainText("mostrando solo los versículos 22 y 25");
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

  test("las palabras de Jesús se muestran en letras rojas", async ({ page }) => {
    const red = (verse: number) => page.locator(`#v${verse} .jesus-words`);

    // Mateo 5: el Sermón del Monte en rojo, pero no la introducción del narrador.
    await page.goto("/biblia/mateo/5");
    await expect(red(3)).toContainText("Bienaventurados los pobres en espíritu");
    await expect(page.locator("#v1 .jesus-words")).toHaveCount(0);
    await expect(page.locator("#v2 .jesus-words")).toHaveCount(0);

    // Juan 3:16 y el capítulo 15 completo (incluido en la anotación curada).
    await page.goto("/biblia/juan/3");
    await expect(red(16)).toContainText("Porque de tal manera amó Dios al mundo");
    await expect(page.locator("#v1 .jesus-words")).toHaveCount(0);

    await page.goto("/biblia/juan/15");
    await expect(red(1)).toContainText("Yo soy la vid verdadera");
    await expect(red(27)).toContainText("Y vosotros daréis testimonio también");

    // Hechos 9: las palabras del Señor a Saulo, no el relato del narrador.
    await page.goto("/biblia/hechos/9");
    await expect(red(5)).toContainText("Yo soy Jesús, a quien tú persigues");
    await expect(page.locator("#v1 .jesus-words")).toHaveCount(0);

    // Fórmulas introductorias y traducciones que también son palabras de Jesús.
    await page.goto("/biblia/mateo/21");
    await expect(red(13).first()).toContainText("Escrito está");
    await page.goto("/biblia/marcos/5");
    await expect(red(41).last()).toContainText("Niña, a ti te digo, levántate");
    await page.goto("/biblia/lucas/11");
    await expect(red(2)).toContainText("Cuando oréis, decid");

    // Hechos 11: la voz del Señor en el recuento de Pedro (paralelo a Hechos 10).
    await page.goto("/biblia/hechos/11");
    await expect(red(7)).toContainText("Levántate, Pedro, mata y come");
    await expect(red(9)).toContainText("Lo que Dios limpió, no lo llames tú común");

    // Apocalipsis 4: la voz como de trompeta que llama a Juan.
    await page.goto("/biblia/apocalipsis/4");
    await expect(red(1)).toContainText("Sube acá, y yo te mostraré");

    // Apocalipsis 1: el Alfa y la Omega y las palabras de Jesús al final del capítulo.
    await page.goto("/biblia/apocalipsis/1");
    await expect(red(8).first()).toContainText("Yo soy el Alfa y la Omega");
    await expect(red(8).last()).toContainText("el que es y que era y que ha de venir");
    await expect(red(17)).toContainText("No temas; yo soy el primero y el último");
    await expect(page.locator("#v1 .jesus-words")).toHaveCount(0);

    // Las citas en fichas y planes también muestran las palabras de Jesús en rojo.
    await page.goto("/persona/felipe-apostol");
    const filipeCitation = page.locator("details", { hasText: "Juan 14:6" }).first();
    await filipeCitation.locator("summary").click();
    await expect(filipeCitation.locator(".jesus-words").first()).toContainText(
      "Yo soy el camino, y la verdad, y la vida",
    );

    // Los resultados de búsqueda (por texto o referencia) conservan el rojo.
    await page.goto("/buscar?tipo=versiculos&q=Juan%2014%3A6");
    const searchVerse = page.locator("main ol li", { hasText: "Juan 14:6" }).first();
    await expect(searchVerse.locator(".jesus-words").first()).toContainText(
      "Yo soy el camino, y la verdad, y la vida",
    );

    // El filtro de versículos conserva el rojo.
    await page.goto("/biblia/juan/3?v=16&filtrar=1#v16");
    await expect(page.locator("article p[data-verse]")).toHaveCount(1);
    await expect(red(16)).toContainText("Porque de tal manera amó Dios al mundo");

    // El color rojo se adapta al tema oscuro.
    const lightColor = await red(16).first().evaluate((el) => getComputedStyle(el).color);
    await page.evaluate(() => document.documentElement.classList.add("dark"));
    const darkColor = await red(16).first().evaluate((el) => getComputedStyle(el).color);
    expect(lightColor).not.toBe(darkColor);
    expect(lightColor).toBe("rgb(161, 26, 26)");
    expect(darkColor).toBe("rgb(255, 147, 137)");
  });

  test("combos de búsqueda rápida cargan libro, capítulo y versículos", async ({ page }) => {
    await page.goto("/biblia/genesis/1");
    const bookCombo = page.getByRole("button", { name: "Libro: Génesis" });
    await expect(bookCombo).toBeVisible();
    await bookCombo.click();
    await page.getByRole("link", { name: "Elegir Éxodo", exact: true }).click();
    await expect(page).toHaveURL(/\/biblia\/exodo\/1$/);
    await expect(page.getByRole("button", { name: "Libro: Éxodo" })).toBeVisible();

    await page.getByRole("button", { name: "Capítulo: 1" }).click();
    await page.getByRole("link", { name: "Elegir capítulo 3 de Éxodo", exact: true }).click();
    await expect(page).toHaveURL(/\/biblia\/exodo\/3$/);
    await expect(page.getByRole("button", { name: "Capítulo: 3" })).toBeVisible();

    // Al abrir el libro, el combo de versículos trae el capítulo completo («Todos»)
    // y las opciones son números, no casillas de marcación.
    const versesCombo = page.getByRole("button", { name: "Versículos: Todos (22)" });
    await versesCombo.click();
    const allToggle = page.getByRole("button", {
      name: "Todos los versículos de Éxodo 3",
      exact: true,
    });
    await expect(allToggle).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByRole("checkbox", { name: "Versículo 1 de Éxodo 3" }),
    ).toHaveCount(0);
    const verse1 = page.getByRole("button", { name: "Versículo 1 de Éxodo 3" });
    const verse2 = page.getByRole("button", { name: "Versículo 2 de Éxodo 3" });
    await expect(verse1).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByRole("button", { name: "Versículo 22 de Éxodo 3" })).toBeVisible();

    // El primer toque inicia la selección con ese versículo, filtra al instante
    // y cierra el desplegable.
    await verse1.click();
    await expect(page.getByRole("group", { name: "Versículos de Éxodo 3" })).toBeHidden();
    await expect(page.locator("#v1")).toBeVisible();
    await expect(page.locator("#v2")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Versículos: 1 de 22" })).toBeVisible();

    // Al reabrirlo se ve el versículo marcado y un segundo toque añade otro.
    await page.getByRole("button", { name: "Versículos: 1 de 22" }).click();
    await expect(verse1).toHaveAttribute("aria-pressed", "true");
    await verse2.click();
    await expect(page.getByRole("group", { name: "Versículos de Éxodo 3" })).toBeHidden();
    await expect(page.locator("#v1")).toBeVisible();
    await expect(page.locator("#v2")).toBeVisible();
    await expect(page.locator("#v3")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Versículos: 2 de 22" })).toBeVisible();

    // «Todos» restaura el capítulo completo.
    await page.getByRole("button", { name: "Versículos: 2 de 22" }).click();
    await allToggle.click();
    await expect(page.locator("#v1")).toBeVisible();
    await expect(page.locator("#v22")).toBeVisible();
    await expect(page.getByRole("button", { name: "Versículos: Todos (22)" })).toBeVisible();
  });

  test("el buscador del lector queda fijo al hacer scroll y sugiere resultados en tiempo real", async ({
    page,
  }) => {
    await page.goto("/biblia/salmos/119");
    await expect(page.locator("main h1")).toContainText("Salmos 119");

    const input = page.getByRole("searchbox", { name: "Buscar en la Biblia" });
    const form = page.locator('form[role="search"]').filter({ has: input });
    await expect(input).toBeVisible();
    await expect(input).toHaveAttribute("name", "q");
    await expect(input).toHaveAttribute(
      "placeholder",
      "Busca un personaje, una referencia o una palabra…",
    );
    await expect(form).toHaveAttribute("action", "/buscar");
    await expect(form).toHaveAttribute("method", "get");
    await expect(form.getByRole("button", { name: "Buscar" })).toBeVisible();
    await expect(
      page.locator('article div.sticky div[aria-label="Búsqueda rápida en la Biblia"]'),
    ).toBeVisible();

    // Al bajar por el capítulo, la barra de búsqueda y combos siguen visibles bajo la cabecera.
    await page.evaluate(() => window.scrollTo(0, 1600));
    await page.waitForTimeout(100);
    const inputBox = await input.boundingBox();
    const comboBox = await page
      .locator('article div[aria-label="Búsqueda rápida en la Biblia"]')
      .boundingBox();
    expect(inputBox?.y ?? -1).toBeGreaterThanOrEqual(60);
    expect(inputBox?.y ?? 999).toBeLessThan(140);
    expect(comboBox?.y ?? -1).toBeGreaterThan(inputBox?.y ?? 0);
    expect(comboBox?.y ?? 999).toBeLessThan(220);

    // Búsqueda dinámica de personajes.
    await input.fill("Rut");
    const panel = page.getByRole("region", { name: "Sugerencias de búsqueda" });
    await expect(panel).toBeVisible();
    await expect(panel).toContainText("Personajes");
    await expect(panel.getByRole("link", { name: /Rut/ }).first()).toBeVisible();

    // Búsqueda dinámica de referencias y texto bíblico.
    await input.fill("Juan 3:16");
    await expect(panel).toContainText("Juan 3:16");
    await expect(panel).toContainText(/Porque de tal manera amó Dios/i);
    await panel.getByRole("link", { name: /Juan 3:16/ }).first().click();
    await expect(page).toHaveURL(/\/biblia\/juan\/3\?v=16#v16$/);
    await expect(page.locator("#v16")).toHaveAttribute("data-highlighted", "true");

    // Enviar el formulario lleva a la página completa de resultados.
    await page.goto("/biblia/genesis/1");
    const homeInput = page.getByRole("searchbox", { name: "Buscar en la Biblia" });
    await homeInput.fill("misericordia");
    await homeInput.press("Enter");
    await expect(page).toHaveURL(/\/buscar\?q=misericordia$/);
    await expect(page.locator("main")).toContainText("misericordia");
  });

  test("copiar y compartir textos bíblicos por WhatsApp", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    // En el lector, la selección de un versículo se copia y se comparte sola.
    await page.goto("/biblia/juan/14?v=6&filtrar=1#v6");
    const article = page.locator("article");
    const attribution = article
      .locator(":scope > p")
      .filter({ hasText: "Texto bíblico:" });
    const filterNotice = article
      .locator(":scope > div")
      .filter({ hasText: "Filtro activo:" });
    const shareBar = article
      .locator(":scope > div")
      .filter({ has: page.getByRole("button", { name: "Copiar versículo" }) });
    await expect(attribution).toContainText("Texto bíblico");
    await expect(filterNotice).toBeVisible();
    await expect(shareBar).toBeVisible();
    const readerOrder = await article.evaluate((element) => {
      const children = Array.from(element.children);
      const share = children.find(
        (child) =>
          child.textContent?.includes("Copiar versículo") &&
          child.querySelector('a[aria-label="Compartir por WhatsApp"]'),
      );
      const filter = children.find((child) =>
        child.textContent?.includes("Filtro activo:"),
      );
      const text = children.find(
        (child) =>
          child.tagName === "P" && child.textContent?.includes("Texto bíblico:"),
      );
      const footer = children.find((child) => child.tagName === "FOOTER");
      const lastVerse = Array.from(element.querySelectorAll("[data-verse]")).at(-1);
      return {
        shareTop: share?.getBoundingClientRect().top ?? 0,
        shareBottom: share?.getBoundingClientRect().bottom ?? 0,
        filterTop: filter?.getBoundingClientRect().top ?? 0,
        filterBottom: filter?.getBoundingClientRect().bottom ?? 0,
        textTop: text?.getBoundingClientRect().top ?? 0,
        textBottom: text?.getBoundingClientRect().bottom ?? 0,
        footerTop: footer?.getBoundingClientRect().top ?? 0,
        lastVerseBottom: lastVerse?.getBoundingClientRect().bottom ?? 0,
        shareRightBeforeFilter: share?.nextElementSibling === filter,
        textRightBeforeFooter: text?.nextElementSibling === footer,
      };
    });
    expect(readerOrder.shareTop).toBeGreaterThan(readerOrder.lastVerseBottom);
    expect(readerOrder.filterTop).toBeGreaterThanOrEqual(readerOrder.shareBottom);
    expect(readerOrder.textTop).toBeGreaterThan(readerOrder.filterBottom);
    expect(readerOrder.textBottom).toBeLessThanOrEqual(readerOrder.footerTop);
    expect(readerOrder.shareRightBeforeFilter).toBe(true);
    expect(readerOrder.textRightBeforeFooter).toBe(true);

    const copyButton = page.getByRole("button", { name: "Copiar versículo" });
    await copyButton.click();
    await expect(copyButton).toContainText("Copiado");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "Juan 14:6 (RVR1960)\n\n«Jesús le dijo: Yo soy el camino, y la verdad, y la vida; nadie viene al Padre, sino por mí.»",
    );

    const whatsapp = page.getByRole("link", { name: "Compartir por WhatsApp" });
    await expect(whatsapp).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);
    const href = await whatsapp.getAttribute("href");
    const sharedText = decodeURIComponent((href ?? "").split("?text=")[1] ?? "");
    expect(sharedText).toContain("Juan 14:6 (RVR1960)");
    expect(sharedText).toContain("Yo soy el camino, y la verdad, y la vida");

    // Cada versículo del libro también permite copiarlo y compartirlo por separado.
    await page.goto("/biblia/genesis/1");
    const verseCopy = page.getByRole("button", { name: "Copiar Génesis 1:1", exact: true });
    await verseCopy.click();
    await expect(verseCopy).toHaveAttribute("title", "Copiado");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      "Génesis 1:1 (RVR1960)\n\n«En el principio creó Dios los cielos y la tierra.»",
    );
    const verseWhatsapp = page.getByRole("link", {
      name: "Compartir Génesis 1:1 por WhatsApp",
      exact: true,
    });
    const verseHref = await verseWhatsapp.getAttribute("href");
    expect(verseHref).toMatch(/^https:\/\/wa\.me\/\?text=/);
    expect(decodeURIComponent((verseHref ?? "").split("?text=")[1] ?? "")).toContain(
      "Génesis 1:1 (RVR1960)",
    );

    // Las citas de las fichas y los resultados de búsqueda ofrecen las mismas acciones.
    await page.goto("/persona/felipe-apostol");
    const citation = page.locator("details", { hasText: "Juan 14:6" }).first();
    await citation.locator("summary").click();
    await expect(
      citation.getByRole("link", { name: /Compartir Juan 14:6.*por WhatsApp/ }),
    ).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);

    await page.goto("/buscar?tipo=versiculos&q=Juan%2014%3A6");
    const result = page.locator("main ol li", { hasText: "Juan 14:6" }).first();
    await expect(
      result.getByRole("link", { name: /Compartir Juan 14:6.*por WhatsApp/ }),
    ).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=/);
  });

  test("comparte por WhatsApp una imagen con las palabras de Jesús en rojo", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
      Object.defineProperty(navigator, "share", {
        configurable: true,
        value: async (data: ShareData) => {
          const file = data.files?.[0];
          if (!file) return;
          const bitmap = await createImageBitmap(new Blob([await file.arrayBuffer()], { type: file.type }));
          const canvas = document.createElement("canvas");
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const context = canvas.getContext("2d");
          if (!context) return;
          context.drawImage(bitmap, 0, 0);
          const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
          let red = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            if (
              pixels[i] > 120 &&
              pixels[i] > pixels[i + 1] * 2.5 &&
              pixels[i] > pixels[i + 2] * 2.5
            ) {
              red += 1;
            }
          }
          (window as unknown as { __sharedFile?: unknown }).__sharedFile = {
            name: file.name,
            type: file.type,
            width: bitmap.width,
            height: bitmap.height,
            red,
            text: data.text,
          };
        },
      });
    });

    await page.goto("/biblia/juan/14?v=6&filtrar=1#v6");
    await page.getByRole("link", { name: "Compartir Juan 14:6 por WhatsApp" }).click();
    await page.waitForFunction(
      () => (window as unknown as { __sharedFile?: unknown }).__sharedFile != null,
    );
    const shared = await page.evaluate(
      () =>
        (window as unknown as { __sharedFile?: Record<string, unknown> }).__sharedFile ?? {},
    );
    expect(shared.name).toBe("juan-14-6.png");
    expect(shared.type).toBe("image/png");
    expect(shared.width).toBe(1080);
    expect(Number(shared.red)).toBeGreaterThan(500);
    expect(String(shared.text)).toContain("Juan 14:6 (RVR1960)");
  });
});
