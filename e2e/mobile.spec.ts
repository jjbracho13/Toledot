import { expect, test } from "@playwright/test";

test.describe("Responsive móvil", () => {
  test.describe("Pantalla pequeña de 320 px", () => {
    test.use({ viewport: { width: 320, height: 720 }, isMobile: true, hasTouch: true });

    test("las páginas clave caben sin desplazamiento horizontal", async ({ page }) => {
      test.setTimeout(120_000);
      const routes = [
        "/",
        "/personajes",
        "/persona/rut",
        "/genealogias",
        "/cronologia",
        "/lugares",
        "/lugares?mapa=esquematico",
        "/parentesco",
        "/planes",
        "/planes/patriarcas-7-dias",
        "/estadisticas",
        "/biblia/genesis/32",
        "/buscar?q=corona",
        "/entrar",
      ];

      for (const route of routes) {
        await page.goto(route, { waitUntil: "networkidle" });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `desbordamiento horizontal en ${route}`).toBeLessThanOrEqual(1);
        const headerBox = await page.getByRole("banner").boundingBox();
        expect(headerBox?.width ?? 0, `cabecera en ${route}`).toBeLessThanOrEqual(320);
        await expect(
          page.getByRole("button", { name: "Abrir menú" }),
          `menú móvil en ${route}`,
        ).toBeVisible();
      }
    });
  });

  test.describe("Móvil táctil de 390 px", () => {
    test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

    test("el menú, el buscador y la cabecera funcionan al toque", async ({ page }) => {
      await page.goto("/", { waitUntil: "networkidle" });
      await page.getByRole("button", { name: "Abrir menú" }).tap();
      const menu = page.getByRole("dialog", { name: "Menú de navegación" });
      await expect(menu).toBeVisible();
      const menuBox = await menu.locator("#menu-movil").boundingBox();
      expect(menuBox?.width ?? 0).toBeLessThanOrEqual(390);
      await expect(menuBox?.x ?? -1).toBeGreaterThanOrEqual(0);
      await menu.getByRole("link", { name: "Personajes", exact: true }).tap();
      await expect(page).toHaveURL(/\/personajes$/);
      await expect(menu).toHaveCount(0);

      await page.getByRole("button", { name: "Abrir buscador" }).tap();
      const input = page.getByRole("textbox", { name: "Buscar en la Biblia" });
      await expect(input).toBeVisible();
      const dialogBox = await page
        .getByRole("dialog", { name: "Buscar en la Biblia" })
        .boundingBox();
      expect(dialogBox?.x ?? -1).toBeGreaterThanOrEqual(0);
      expect((dialogBox?.x ?? 0) + (dialogBox?.width ?? 0)).toBeLessThanOrEqual(390);
      await input.fill("corona");
      await expect(page.locator("#search-command-results")).toContainText("2 Timoteo 4:8", {
        timeout: 8_000,
      });
      await page.keyboard.press("Escape");
      await expect(input).toHaveCount(0);
    });

    test("el selector de versículos responde al toque y filtra al instante", async ({ page }) => {
      await page.goto("/biblia/genesis/32", { waitUntil: "networkidle" });
      const selector = page.getByRole("group", { name: "Versículos de Génesis 32" });
      await expect(selector).toBeHidden();
      await page.getByRole("button", { name: "Versículos: Todos (32)" }).tap();
      await expect(selector).toBeVisible();
      await expect(selector.getByRole("button")).toHaveCount(32);

      const verse22 = page.getByRole("button", { name: "Versículo 22 de Génesis 32" });
      const verse23 = page.getByRole("button", { name: "Versículo 23 de Génesis 32" });
      await verse22.scrollIntoViewIfNeeded();
      await verse22.tap();
      await expect(verse22).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("article p[data-verse]")).toHaveCount(1);
      await expect(page).toHaveURL(/\?v=22&filtrar=1#v22$/);

      await verse23.tap();
      await expect(page.locator("article p[data-verse]")).toHaveCount(2);
      await expect(page).toHaveURL(/\?v=22-23&filtrar=1#v22$/);

      await page.getByRole("button", { name: "Versículos: 2 de 32" }).tap();
      await page.getByRole("button", { name: "Versículo 24 →" }).tap();
      await expect(page.locator("article p[data-verse]")).toHaveCount(1);
      await expect(page).toHaveURL(/v=24&filtrar=1#v24$/);

      await page.getByRole("button", { name: "Ver capítulo completo" }).tap();
      await expect(page.locator("article p[data-verse]")).toHaveCount(32);
      await expect(page).toHaveURL(/\/biblia\/genesis\/32$/);
      await page.getByRole("button", { name: "Versículos: Todos (32)" }).tap();
      await expect(verse22).toHaveAttribute("aria-pressed", "false");
    });

    test("arrastrar con el dedo selecciona versículos seguidos y deslizar en vertical desplaza", async ({
      page,
    }) => {
      await page.goto("/biblia/genesis/32", { waitUntil: "networkidle" });
      await page.getByRole("button", { name: "Versículos: Todos (32)" }).tap();
      const selector = page.getByRole("group", { name: "Versículos de Génesis 32" });
      await selector.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(200);

      const client = await page.context().newCDPSession(page);
      const touch = async (
        type: "touchStart" | "touchMove" | "touchEnd",
        point?: { x: number; y: number },
      ) => {
        await client.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: point
            ? [{ x: point.x, y: point.y, id: 1, radiusX: 2, radiusY: 2, force: 1 }]
            : [],
        });
      };
      const centerOf = async (verse: number) => {
        const box = await page
          .getByRole("button", { name: `Versículo ${verse} de Génesis 32` })
          .boundingBox();
        expect(box).toBeTruthy();
        return { x: (box?.x ?? 0) + (box?.width ?? 0) / 2, y: (box?.y ?? 0) + (box?.height ?? 0) / 2 };
      };
      const pressed = (verse: number) =>
        page.getByRole("button", { name: `Versículo ${verse} de Génesis 32` });
      const articleVerses = page.locator("article p[data-verse]");

      // Arrastre horizontal inmediato: 22 → 23 → 24.
      const p22 = await centerOf(22);
      const p23 = await centerOf(23);
      const p24 = await centerOf(24);
      await touch("touchStart", p22);
      await touch("touchMove", p23);
      await page.waitForTimeout(20);
      await touch("touchMove", p24);
      await page.waitForTimeout(20);
      await touch("touchEnd");
      await page.waitForTimeout(120);
      for (const verse of [22, 23, 24]) {
        await expect(pressed(verse)).toHaveAttribute("aria-pressed", "true");
      }
      await expect(articleVerses).toHaveCount(3);
      await expect(page).toHaveURL(/\?v=22-24&filtrar=1#v22$/);

      // Deslizar en vertical no marca versículos: desplaza la página.
      await page.getByRole("button", { name: "Todos los versículos de Génesis 32", exact: true }).tap();
      await expect(articleVerses).toHaveCount(32);
      await selector.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(200);
      const scrollBefore = await page.evaluate(() => window.scrollY);
      const start = await centerOf(22);
      await touch("touchStart", start);
      await touch("touchMove", { x: start.x, y: start.y - 30 });
      await page.waitForTimeout(20);
      await touch("touchMove", { x: start.x, y: start.y - 80 });
      await page.waitForTimeout(20);
      await touch("touchEnd");
      await page.waitForTimeout(120);
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(scrollBefore);
      await expect(pressed(22)).toHaveAttribute("aria-pressed", "false");
      await expect(articleVerses).toHaveCount(32);

      // Mantener pulsado y arrastrar en vertical: 22 → 29 en cualquier dirección.
      await selector.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await page.waitForTimeout(200);
      const holdStart = await centerOf(22);
      const holdEnd = await centerOf(29);
      await touch("touchStart", holdStart);
      await page.waitForTimeout(450);
      await touch("touchMove", holdEnd);
      await page.waitForTimeout(25);
      await touch("touchEnd");
      await page.waitForTimeout(120);
      for (const verse of [22, 23, 24, 25, 26, 27, 28, 29]) {
        await expect(pressed(verse)).toHaveAttribute("aria-pressed", "true");
      }
      await expect(articleVerses).toHaveCount(8);
      await expect(page).toHaveURL(/\?v=22-29&filtrar=1#v22$/);
    });
  });
});
