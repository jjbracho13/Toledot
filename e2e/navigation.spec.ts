import { expect, test } from "@playwright/test";

test.describe("Navegación móvil y buscador rápido", () => {
  test.use({ viewport: { width: 1024, height: 768 } });

  test("el menú hamburguesa ocupa toda la pantalla y navega", async ({ page }) => {
    await page.goto("/");
    const trigger = page.getByRole("button", { name: "Abrir menú" });
    await expect(trigger).toBeVisible();
    await trigger.click();

    const dialog = page.getByRole("dialog", { name: "Menú de navegación" });
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThan(700);

    await dialog.getByRole("link", { name: "Personajes", exact: true }).click();
    await expect(page).toHaveURL(/\/personajes$/);
    await expect(page.locator("h1")).toContainText("Todos los personajes");
  });

  test("Escape cierra el menú y devuelve el foco al botón", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Abrir menú" }).click();
    await expect(page.getByRole("dialog", { name: "Menú de navegación" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Menú de navegación" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Abrir menú" })).toBeFocused();
  });

  test("el buscador rápido abre centrado, enfoca el campo y encuentra personas", async ({
    page,
  }) => {
    await page.goto("/");
    await page.keyboard.press("Control+k");

    const dialog = page.getByRole("dialog", { name: "Buscar en la Biblia" });
    await expect(dialog).toBeVisible();
    const box = await dialog.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(400);
    expect(box?.height ?? 0).toBeGreaterThan(100);

    const input = dialog.getByLabel("Buscar personaje bíblico");
    await expect(input).toBeFocused();
    await input.fill("Rut");
    await expect(dialog.getByRole("option").first()).toContainText("Rut");

    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("el menú hamburguesa se oculta en pantallas grandes", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Abrir menú" })).toBeHidden();
    await expect(
      page.getByRole("navigation", { name: "Navegación principal" }),
    ).toBeVisible();
  });
});
