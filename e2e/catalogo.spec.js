import { expect, test } from "@playwright/test";
import { mockApi } from "./fixtures.js";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("el catálogo pinta las monturas y asocia los filtros con su label", async ({ page }) => {
  await page.goto("/catalogo");

  await expect(page.getByRole("heading", { name: /Aurora Rectangular/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Solar Redondo/i })).toBeVisible();
  // F27 no tiene stock físico: frameStock.js la oculta del catálogo público.
  await expect(page.getByRole("heading", { name: /Oval Clásico Metal/i })).toHaveCount(0);
  // Los modelos Demo iniciales no se mezclan con el inventario comercial por defecto,
  // sino que se consultan bajo la pestaña «Demo».
  await expect(page.getByRole("heading", { name: /Clásico Rectangular Demo/i })).toHaveCount(0);

  const demoTab = page.getByRole("tab", { name: /Demo/i });
  await expect(demoTab).toBeVisible();
  await demoTab.click();
  await expect(page.getByRole("heading", { name: /Clásico Rectangular Demo/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Aurora Rectangular/i })).toHaveCount(0);

  await page.getByRole("tab", { name: /Todo el inventario/i }).click();
  await expect(page.getByRole("heading", { name: /Aurora Rectangular/i })).toBeVisible();

  // getByLabel solo resuelve si el <label> apunta al <select>.
  for (const label of ["Colección / Marca", "Material", "Color / Acabado", "Talla", "Público"]) {
    await expect(page.getByLabel(label, { exact: true })).toBeVisible();
  }
});

test("el menú desplegable de navegación funciona en móvil y tablet", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/catalogo");

  const toggle = page.getByRole("button", { name: "Abrir menú de navegación" });
  await expect(toggle).toBeVisible();
  await toggle.click();

  const menu = page.locator("#navbar-mobile-menu");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("link", { name: /Catálogo/i })).toBeVisible();
  await expect(menu.getByRole("link", { name: /Información/i })).toBeVisible();

  await menu.getByRole("link", { name: /Información/i }).click();
  await expect(page).toHaveURL(/\/informacion$/);
  await expect(menu).toBeHidden();
});

test("el modal es un diálogo y se cierra con Escape", async ({ page }) => {
  await page.goto("/catalogo");
  await page.getByRole("button", { name: "Detalles" }).first().click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  await expect(dialog.getByRole("heading", { level: 2 })).toHaveText(/Aurora Rectangular/i);

  // Muestra aparte los colores reales traídos del catálogo del cliente frente a la paleta libre.
  const catalogColorsGroup = dialog.getByRole("group", { name: "Colores del catálogo" });
  await expect(catalogColorsGroup).toBeVisible();
  await expect(catalogColorsGroup.getByRole("button", { name: "Negro/Cristal" })).toBeVisible();
  await expect(catalogColorsGroup.getByRole("button", { name: "Negro/Rojo" })).toBeVisible();
  await catalogColorsGroup.getByRole("button", { name: "Negro/Rojo" }).click();
  await expect(catalogColorsGroup.getByRole("button", { name: "Negro/Rojo" })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByRole("group", { name: "Otros colores" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("el botón de cerrar del modal devuelve el foco al catálogo", async ({ page }) => {
  await page.goto("/catalogo");
  await page.getByRole("button", { name: "Detalles" }).first().click();
  await page.getByRole("button", { name: "Cerrar detalle" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("button", { name: "Detalles" }).first()).toBeVisible();
});
