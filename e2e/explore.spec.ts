import { expect, test } from "@playwright/test";

test.describe("Exploración avanzada: búsqueda y árbol unificado", () => {
  test("búsqueda de versículos con filtros, resaltado y paginación", async ({ page }) => {
    await page.goto("/buscar?tipo=versiculos");
    await page.getByLabel("Buscar en el texto bíblico").fill("misericordia");

    // Al elegir el testamento, el combo de libros se filtra automáticamente.
    const bookSelect = page.getByLabel("Filtrar por libro");
    await expect(bookSelect.locator('option[value="GEN"]')).toHaveCount(1);
    await page.getByLabel("Filtrar por testamento").selectOption("AT");
    await expect(page).toHaveURL(/testamento=AT/);
    await expect(page.getByLabel("Filtrar por libro").locator('option[value="GEN"]')).toHaveCount(1);
    await expect(page.getByLabel("Filtrar por libro").locator('option[value="JHN"]')).toHaveCount(0);

    // Con Nuevo Testamento solo aparecen sus libros; el libro anterior se limpia.
    await page.getByLabel("Filtrar por testamento").selectOption("NT");
    await expect(page).toHaveURL(/testamento=NT/);
    await expect(page.getByLabel("Filtrar por libro")).toHaveValue("");
    await expect(page.getByLabel("Filtrar por libro").locator('option[value="GEN"]')).toHaveCount(0);
    await expect(page.getByLabel("Filtrar por libro").locator('option[value="MRK"]')).toHaveCount(1);
    await page.getByLabel("Filtrar por libro").selectOption("ROM");

    await expect(page).toHaveURL(/tipo=versiculos/);
    await expect(page).toHaveURL(/testamento=NT/);
    await expect(page).toHaveURL(/libro=ROM/);
    await expect(page.getByRole("button", { name: "Buscar en la Biblia" })).toHaveCount(0);
    await expect(page.locator("main ol > li").first()).toContainText(/ROMANOS 1:31/i);
    await expect(page.locator("main mark").first()).toBeVisible();
    await expect(page.locator("main")).toContainText("Filtros activos:");
    await expect(page.locator("main")).toContainText(/11\s+versículos/);

    await page.getByRole("link", { name: "quitar filtros" }).click();
    await expect(page).not.toHaveURL(/testamento=NT/);
    await expect(page.getByRole("link", { name: "Siguiente" })).toBeVisible();
    await page.getByRole("link", { name: "Siguiente" }).click();
    await expect(page).toHaveURL(/pagina=2/);
    await expect(page.locator("main")).toContainText(/Página 2 de \d+/);
    await expect(page.locator("main mark").first()).toBeVisible();
  });


  test("búsqueda por frase exacta y por coincidencias de palabras en toda la Biblia", async ({
    page,
  }) => {
    await page.goto("/buscar?tipo=versiculos&q=" + encodeURIComponent("porque de tal manera"));
    await expect(page.locator("main")).toContainText("Frase exacta:");
    await expect(page.locator("main")).toContainText(/1\s+versículo/);
    await expect(page.locator("main ol > li")).toHaveCount(1);
    await expect(page.locator("main ol > li").first()).toContainText("Juan 3:16");
    await expect(page.locator("main ol > li").first()).toContainText(
      /Porque de tal manera amó Dios/i,
    );
    await expect(page.locator("main mark").first()).toBeVisible();

    // La frase no existe tal cual, pero todas sus palabras sí: coincidencias.
    await page.goto("/buscar?tipo=versiculos&q=" + encodeURIComponent("Dios mundo cree"));
    await expect(page.locator("main")).toContainText("No se encontró la frase exacta");
    await expect(page.locator("main")).toContainText("todas las palabras");
    await expect(page.locator("main ol > li")).toHaveCount(2);
    await expect(page.locator("main ol > li").first()).toContainText("Juan 3:16");
    await expect(page.locator("main")).toContainText("1 Juan 5:5");
  });

  test("búsqueda tolerante a erratas, tildes y variantes de palabras", async ({ page }) => {
    // Errata en una palabra: «corrona» se corrige a «corona».
    await page.goto("/buscar?tipo=versiculos&q=" + encodeURIComponent("corrona de justicia"));
    await expect(page.locator("main")).toContainText("Se corrigió la búsqueda:");
    await expect(page.locator("main")).toContainText("corona de justicia");
    await expect(page.locator("main ol > li")).toHaveCount(1);
    await expect(page.locator("main ol > li").first()).toContainText("2 Timoteo 4:8");
    await expect(page.locator("main ol > li").first()).toContainText(/corona de justicia/i);

    // Variantes morfológicas: «coronas» también encuentra «corona».
    await page.goto("/buscar?tipo=versiculos&q=" + encodeURIComponent("coronas de justicia"));
    await expect(page.locator("main")).toContainText("Coincidencias aproximadas:");
    await expect(page.locator("main ol > li").first()).toContainText("2 Timoteo 4:8");

    // Frase recordada de forma incompleta: no exige que todas las palabras estén juntas.
    await page.goto(
      "/buscar?tipo=versiculos&q=" +
        encodeURIComponent("corona de justicia que le dara el juez justo"),
    );
    await expect(page.locator("main")).toContainText("Coincidencias aproximadas:");
    await expect(page.locator("main ol > li").first()).toContainText("2 Timoteo 4:8");

    // Sin tildes también resalta la palabra original con tilde.
    await page.goto("/buscar?tipo=versiculos&q=corazon");
    await expect(page.locator("main ol > li").first()).toContainText(/corazón/i);
    await expect(page.locator("main mark").first()).toContainText("corazón");

    // Errata más larga: «misericordya» se corrige a «misericordia».
    await page.goto("/buscar?tipo=versiculos&q=misericordya");
    await expect(page.locator("main")).toContainText("Se corrigió la búsqueda:");
    await expect(page.locator("main")).toContainText(/385\s+versículos/);
  });

  test("libros con coincidencias y erratas en personajes", async ({ page }) => {
    await page.goto("/buscar?q=corona");
    // «corona» debe mostrar 2 Timoteo 4:8 entre los primeros resultados.
    await expect(page.locator("main")).toContainText("2 Timoteo 4:8");
    await expect(page.locator("main")).toContainText(/corona de justicia/i);
    await expect(page.locator("main")).toContainText("Libros con coincidencias:");
    const timoteoFacet = page.getByRole("link", { name: /2 Timoteo/ }).first();
    await expect(timoteoFacet).toBeVisible();
    await timoteoFacet.click();
    await expect(page).toHaveURL(/libro=2TI/);
    await expect(page.locator("main")).toContainText("2 Timoteo 4:8");

    await page.goto("/buscar?q=matuzalen");
    await expect(page.locator("main")).toContainText("Matusalén");
    await page.goto("/buscar?q=dabid");
    await expect(page.locator("main")).toContainText("David");
  });

  test("filtros por libro, capítulo y versículo acotan la búsqueda bíblica", async ({ page }) => {
    await page.goto("/buscar?tipo=versiculos");
    await page.getByLabel("Buscar en el texto bíblico").fill("vida eterna");

    // Capítulo y versículo son combos dependientes: se llenan según el libro.
    const chapterSelect = page.getByLabel("Filtrar por capítulo");
    const verseSelect = page.getByLabel("Filtrar por versículo");
    await expect(chapterSelect).toBeDisabled();
    await expect(verseSelect).toBeDisabled();
    await page.getByLabel("Filtrar por libro").selectOption("JHN");
    await expect(page).toHaveURL(/libro=JHN/);
    await expect(chapterSelect).toBeEnabled();
    await expect(chapterSelect.locator('option[value="21"]')).toHaveCount(1);
    await expect(chapterSelect.locator('option[value="22"]')).toHaveCount(0);
    await expect(verseSelect).toBeDisabled();
    await chapterSelect.selectOption("3");
    await expect(page).toHaveURL(/capitulo=3/);
    await expect(verseSelect).toBeEnabled();
    await expect(verseSelect.locator('option[value="36"]')).toHaveCount(1);
    await expect(verseSelect.locator('option[value="37"]')).toHaveCount(0);
    await verseSelect.selectOption("16");
    await expect(page).toHaveURL(/versiculo=16/);

    await expect(page).toHaveURL(/tipo=versiculos/);
    await expect(page).toHaveURL(/libro=JHN/);
    await expect(page).toHaveURL(/capitulo=3/);
    await expect(page).toHaveURL(/versiculo=16/);
    await expect(page.getByRole("button", { name: "Buscar en la Biblia" })).toHaveCount(0);
    await expect(page.locator("main")).toContainText("Filtros activos:");
    await expect(page.locator("main")).toContainText(/capítulo 3 · versículo 16/);
    await expect(page.locator("main ol > li")).toHaveCount(1);
    await expect(page.locator("main ol > li").first()).toContainText("Juan 3:16");
    await expect(page.locator("main ol > li").first()).toContainText(/vida eterna/i);

    // Sin texto de búsqueda: se puede abrir directamente un versículo por filtros.
    await page.goto("/buscar?tipo=versiculos&libro=JHN&capitulo=3&versiculo=16");
    await expect(page.locator("main")).toContainText("Filtro por libro, capítulo y versículo");
    await expect(page.locator("main ol > li")).toHaveCount(1);
    await expect(page.locator("main ol > li").first()).toContainText("Juan 3:16");
    await expect(page.locator("main ol > li").first()).toContainText(
      /Porque de tal manera amó Dios/i,
    );
  });

  test("una referencia o una palabra en el buscador general encuentra versículos", async ({
    page,
  }) => {
    await page.goto("/buscar?q=" + encodeURIComponent("Apocalipsis 1:7"));
    await expect(page.locator("main")).toContainText("Referencia reconocida");
    await expect(page.locator("main")).toContainText(/he aquí que viene con las nubes/i);
    await expect(page.locator("main ol > li").first()).toContainText(/Apocalipsis 1:7/i);

    await page.goto("/buscar?q=" + encodeURIComponent("Apocalipsis 1.7"));
    await expect(page.locator("main")).toContainText(/he aquí que viene con las nubes/i);

    // Una sola palabra: se muestran personajes y versículos a la vez.
    await page.goto("/buscar?q=nubes");
    await expect(page.locator("main")).toContainText("Personajes");
    await expect(page.locator("main")).toContainText("Texto bíblico");
    await expect(page.locator("main")).toContainText(/53\s+versículos/);
    await expect(page.locator("main")).toContainText("Génesis 9:13");
    await expect(page.locator("main mark").first()).toBeVisible();

    await page.getByRole("link", { name: /Ver los 53 versículos/ }).click();
    await expect(page).toHaveURL(/tipo=versiculos/);
    await expect(page.locator("main ol > li")).toHaveCount(25);
  });

  test("el buscador rápido de la cabecera encuentra referencias y palabras bíblicas", async ({
    page,
  }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Abrir buscador" }).first();
    await expect(trigger).toBeVisible();
    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "Buscar en la Biblia" });
    const input = dialog.getByLabel("Buscar en la Biblia");

    await input.fill("Apocalipsis 1:7");
    await expect(dialog.getByRole("option").first()).toContainText(
      /he aquí que viene con las nubes/i,
    );
    await expect(dialog).toContainText(/Apocalipsis 1:7/i);

    await input.fill("nubes");
    await expect(dialog.getByRole("option").first()).toContainText(/nubes/i);
    await expect(dialog).toContainText(/53\s+versículos/);

    await input.fill("porque de tal manera");
    await expect(dialog.getByRole("option").first()).toContainText(
      /Porque de tal manera amó Dios/i,
    );
    await expect(dialog).toContainText(/1\s+versículo/);
    await expect(dialog).toContainText(/frase exacta/i);

    // Una palabra frecuente incluye el versículo destacado de 2 Timoteo.
    await input.fill("corona");
    await expect(dialog).toContainText("2 Timoteo 4:8");
    await expect(dialog).toContainText(/corona de justicia/i);

    // También sugiere resultados si el usuario escribe una palabra con errata.
    await input.fill("corrona de justicia");
    await expect(dialog.getByRole("option").first()).toContainText(/corona de justicia/i);
    await expect(dialog).toContainText(/se corrigió a «corona de justicia»/i);

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("ordenar personajes por longevidad", async ({ page }) => {
    await page.goto("/personajes?orden=longevidad");
    await expect(page.getByLabel("Ordenar resultados")).toHaveValue("longevidad");
    await expect(page.locator('main a[href^="/persona/"]').first()).toContainText(
      "Matusalén",
    );
  });

  test("árbol unificado: filtro por linaje y ficha desde un nodo", async ({ page }) => {
    await page.goto("/arbol");
    await expect(page.locator("main h1")).toContainText("Árbol genealógico unificado");
    await expect(page.locator("[data-tree-node]")).toHaveCount(21);

    await page.getByLabel("Linaje").selectOption("adan-a-noe");
    await page.getByRole("button", { name: "Ver árbol" }).click();
    await expect(page).toHaveURL(/linaje=adan-a-noe/);
    await expect(page.locator("[data-tree-node]")).toHaveCount(10);
    await expect(page.locator("[data-edge]")).toHaveCount(9);

    await page.locator('[data-node-id="noe"]').click();
    await expect(page).toHaveURL(/\/persona\/noe$/);
  });

  test("árbol unificado: resalta la ruta entre dos personajes", async ({ page }) => {
    await page.goto("/arbol?raiz=adam&profundidad=9&a=rut&b=david");
    await expect(page.locator("[data-tree-node]")).toHaveCount(25);
    await expect(page.locator('[data-tree-node][data-route="true"]')).toHaveCount(4);
    await expect(page.locator('[data-edge][data-route="true"]')).toHaveCount(3);
    await expect(page.locator("main")).toContainText("3 vínculos en la ruta más corta");
    await expect(page.locator('[data-node-id="rut"]')).toHaveAttribute(
      "aria-label",
      /ruta destacada/,
    );

    await page.locator('[data-node-id="rut"]').click();
    await expect(page).toHaveURL(/\/persona\/rut$/);
  });

  test("árbol unificado: filtro sin resultados muestra un aviso", async ({ page }) => {
    await page.goto("/arbol?raiz=adam&profundidad=6&testamento=NT");
    await expect(page.locator("main")).toContainText("No hay personajes visibles");
    await expect(page.locator("[data-tree-node]")).toHaveCount(0);
  });
});
