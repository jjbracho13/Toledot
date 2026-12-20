import { expect, test } from "@playwright/test";

test.describe("Exploración avanzada: búsqueda y árbol unificado", () => {
  test("búsqueda de versículos con filtros, resaltado y paginación", async ({ page }) => {
    await page.goto("/buscar?tipo=versiculos");
    await page.getByLabel("Buscar en el texto bíblico").fill("misericordia");
    await page.getByLabel("Filtrar por testamento").selectOption("NT");
    await page.getByLabel("Filtrar por libro").selectOption("ROM");
    await page.getByRole("button", { name: "Buscar en la Biblia" }).click();

    await expect(page).toHaveURL(/tipo=versiculos/);
    await expect(page).toHaveURL(/testamento=NT/);
    await expect(page).toHaveURL(/libro=ROM/);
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
    await expect(page.locator("main")).toContainText(/51\s+versículos/);
    await expect(page.locator("main")).toContainText("Génesis 9:13");
    await expect(page.locator("main mark").first()).toBeVisible();

    await page.getByRole("link", { name: /Ver los 51 versículos/ }).click();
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
    await expect(dialog).toContainText(/51\s+versículos/);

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
