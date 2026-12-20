import { expect, test } from "@playwright/test";

/**
 * Flujo multiusuario completo: registro, favorito, nota, colección, plan de
 * estudio, nota pública visible para otros lectores y cierre de sesión.
 */
test("registro, estudio personal y nota pública", async ({ page }) => {
  const stamp = Date.now();
  const email = `e2e-${stamp}@toledot.test`;
  const password = "Salmo23:ElBuenPastor";
  const collectionName = `Colección E2E ${stamp}`;
  const noteText = `Reflexión de prueba E2E ${stamp}: Rut es fiel en lo poco.`;

  // Registro
  await page.goto("/registro");
  await page.getByLabel("Nombre").fill("Lectora E2E");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/\/mi-espacio/);
  await expect(page.locator("h1")).toContainText("Hola, Lectora E2E");

  // Favorito en la ficha de Rut
  await page.goto("/persona/rut");
  await page.getByRole("button", { name: "Guardar personaje" }).click();
  await expect(
    page.getByRole("button", { name: "Guardado en tu espacio" }),
  ).toHaveAttribute("aria-pressed", "true");

  // Nota personal
  await page
    .getByPlaceholder(/Escribe una observación personal/)
    .fill(noteText);
  await page.getByRole("button", { name: "Guardar nota" }).click();
  await expect(page.getByText(/Nota guardada/)).toBeVisible();

  // Colección nueva con Rut
  await page.goto("/colecciones");
  await page.locator('input[name="name"]').fill(collectionName);
  await page.locator('textarea[name="description"]').fill("Creada por una prueba E2E");
  await page.getByRole("button", { name: "Crear colección" }).click();
  await expect(page).toHaveURL(/\/colecciones\/[0-9a-f-]+/);
  await expect(page.locator("h1")).toContainText(collectionName);
  await page.getByLabel("Añadir personaje").selectOption("rut");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await expect(page.getByRole("main")).toContainText("Rut");

  // Plan de estudio: marcar el primer día
  await page.goto("/planes/patriarcas-7-dias");
  await page.getByRole("button", { name: "Marcar como leído" }).first().click();
  await expect(page.getByRole("button", { name: "Completado" }).first()).toBeVisible();

  // Mi espacio reúne todo
  await page.goto("/mi-espacio");
  await expect(page.getByRole("heading", { name: "Tus personajes favoritos" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Rut/ }).first()).toBeVisible();
  await expect(page.getByText(collectionName)).toBeVisible();
  await expect(page.getByText("Tus planes de estudio")).toBeVisible();
  await expect(page.getByText(noteText)).toBeVisible();

  // Hacer la nota pública y comprobar que la ve otro lector
  await page.getByRole("button", { name: "Hacer pública" }).click();
  await expect(page.getByRole("button", { name: "Hacer privada" })).toBeVisible();

  const reader = await page.context().browser()?.newContext();
  if (!reader) throw new Error("No se pudo abrir un contexto de lectura anónimo");
  const anonymous = await reader.newPage();
  await anonymous.goto("/persona/rut");
  await expect(
    anonymous.getByRole("heading", { name: "Notas públicas de otros lectores" }),
  ).toBeVisible();
  await expect(anonymous.getByText(noteText)).toBeVisible();
  await expect(anonymous.getByText("Lectora E2E").first()).toBeVisible();
  await reader.close();

  // Cierre de sesión
  await page.goto("/mi-espacio");
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/localhost:3000\/$/);
  await page.goto("/mi-espacio");
  await expect(page).toHaveURL(/\/entrar/);
});
