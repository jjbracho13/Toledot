import { expect, test } from "@playwright/test";

test.describe("PWA, accesibilidad y SEO", () => {
  test("manifiesto instalable con accesos directos", async ({ page, request }) => {
    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.ok()).toBe(true);
    const data = await manifest.json();
    expect(data.name).toContain("Toledot");
    expect(data.display).toBe("standalone");
    expect(data.shortcuts.length).toBeGreaterThanOrEqual(4);
    await page.goto("/");
    await expect(page.locator('link[rel="manifest"]')).toHaveAttribute("href", "/manifest.webmanifest");
  });

  test("service worker registrado y página offline disponible", async ({ page, request }) => {
    const offline = await request.get("/offline.html");
    expect(offline.ok()).toBe(true);
    expect(await offline.text()).toContain("Sin conexión");
    await page.goto("/");
    const hasController = await page.evaluate(async () => {
      if (!("serviceWorker" in navigator)) return false;
      const registration = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
      ]);
      return Boolean(registration);
    });
    expect(hasController).toBe(true);
  });

  test("enlace de salto, foco visible y regiones semánticas", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Saltar al contenido principal" })).toBeFocused();
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
  });

  test("página 404 y robots", async ({ page, request }) => {
    const response = await page.goto("/esta-pagina-no-existe");
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1")).toContainText("eslabón");
    const robots = await request.get("/robots.txt");
    expect(await robots.text()).toContain("Sitemap:");
  });

  test("sitemap dividido con índice y secciones", async ({ request }) => {
    const index = await request.get("/sitemap.xml");
    expect(index.ok()).toBe(true);
    const xml = await index.text();
    expect(xml).toContain("/sitemaps/personas.xml");
    expect(xml).toContain("/sitemaps/linajes.xml");
    const people = await request.get("/sitemaps/personas.xml");
    expect(people.ok()).toBe(true);
    expect(await people.text()).toContain("/persona/rut");
  });

  test("datos estructurados JSON-LD en la portada", async ({ page }) => {
    await page.goto("/");
    const jsonLd = await page.locator('script[type="application/ld+json"]').first().textContent();
    const parsed = JSON.parse(jsonLd ?? "{}");
    expect(parsed["@context"]).toBe("https://schema.org");
  });
});
