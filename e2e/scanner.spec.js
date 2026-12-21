import { expect, test } from "@playwright/test";
import { mockApi } from "./fixtures.js";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

/** Home funcional: consentimiento inline → subida de foto → resumen. */
async function llegarAlResumen(page) {
  await page.goto("/");
  await page.locator(".scanner__consent input[type=checkbox]").check();
  await page.getByRole("button", { name: "Acepto y continuar" }).click();
  await page.getByRole("button", { name: /Subir foto/ }).click();
  await page.locator('input[type="file"]').setInputFiles("public/frames/rectangular.jpg");
  await expect(page.locator(".report-doc")).toBeVisible();
}

test("el escaneo no avanza sin aceptar el consentimiento", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Escáner Facial/i);

  const accept = page.getByRole("button", { name: "Acepto y continuar" });
  await expect(accept).toBeDisabled();
  await page.locator(".scanner__consent input[type=checkbox]").check();
  await expect(accept).toBeEnabled();
  await accept.click();

  const start = page.getByRole("button", { name: "Activar cámara" });
  const capture = page.getByRole("button", { name: "Capturar rostro" });
  await expect(start).toBeEnabled();
  await expect(capture).toBeHidden();
  await start.click();
  await expect(start).toBeDisabled();
  await expect(capture).toBeEnabled();
});

test("la galería tiene 6 pasos y permite volver o reiniciar", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".step-gallery__panel")).toHaveCount(6);
  await expect(page.locator(".step-gallery__panel.is-active")).toContainText("Consentimiento");

  await page.locator(".scanner__consent input[type=checkbox]").check();
  await page.getByRole("button", { name: "Acepto y continuar" }).click();
  await expect(page.locator(".step-gallery__panel.is-active")).toContainText("Cámara y foto");

  await page.getByRole("button", { name: /Abrir paso 1: Consentimiento/ }).click();
  await expect(page.locator(".step-gallery__panel.is-active")).toContainText("Consentimiento");
  await page.getByRole("button", { name: /Abrir paso 2: Cámara y foto/ }).click();
  await expect(page.locator(".step-gallery__panel.is-active")).toContainText("Cámara y foto");

  await page.getByRole("button", { name: /Reiniciar prueba/ }).click();
  await expect(page.locator(".step-gallery__panel.is-active")).toContainText("Consentimiento");
  await expect(page.locator(".scanner__consent input[type=checkbox]")).not.toBeChecked();
});

test("la landing informativa vive en /informacion", async ({ page }) => {
  await page.goto("/informacion");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Escaneo Facial/i);
  await expect(page.getByRole("link", { name: /Comenzar Escaneo/i })).toHaveAttribute("href", "/");
});

test("la foto subida muestra el informe directamente", async ({ page }) => {
  await llegarAlResumen(page);

  const doc = page.locator(".report-doc");
  await expect(doc).toBeVisible();
  await expect(doc).toContainText("Análisis morfométrico facial");
  await expect(doc).toContainText("Forma confirmada");
  await expect(page.getByRole("button", { name: "Ver monturas →" })).toBeVisible();
  await expect(page.locator(".scanner__stepcard")).toHaveCount(0);
});

test("el probador virtual independiente sigue disponible", async ({ page }) => {
  await llegarAlResumen(page);
  await page.getByRole("button", { name: /Abrir paso 1: Consentimiento/ }).click();
  await page.getByRole("button", { name: /Probar monturas sin escanear/ }).click();

  const studio = page.locator(".tryon");
  await expect(studio).toBeVisible();
  await expect(studio).toContainText("Servicio alterno");
  await expect(studio).toContainText("No requiere el escaneo facial");
  await expect(studio).toContainText("sin análisis de compatibilidad");
  await expect(page.getByRole("button", { name: /Cámara en vivo/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Foto o captura/ })).toBeVisible();

  await page.getByRole("button", { name: "← Volver" }).click();
  await expect(page.locator(".report-doc")).toBeVisible();
});

test("el probador independiente monta una foto con GLB", async ({ page }) => {
  await page.goto("/scanner");
  await page.getByRole("button", { name: /Probar monturas sin escanear/ }).click();

  // Servicio independiente: su propio consentimiento, sin pasar por el escaneo.
  await page.locator(".tryon__consent input[type=checkbox]").check();
  await page.getByRole("button", { name: "Continuar" }).click();

  await page.getByRole("button", { name: /Foto o captura/ }).click();
  await page.locator('.tryon input[type="file"]').setInputFiles("public/frames/rectangular.jpg");

  await expect(page.locator(".tryon .scanner__zoomwrap")).toBeVisible();
  await expect(page.locator(".scanner__trydetail")).toContainText("Aurora Rectangular");
  await expect(page.locator(".tryon .tag--price").first()).toContainText("3D real");

  await page.getByLabel("Montura para el probador").selectOption("stock-solar");
  await expect(page.locator(".scanner__trydetail")).toContainText("Solar Redondo");
});

test("el probador en vivo enciende la cámara y captura una foto", async ({ page }) => {
  await page.goto("/scanner");
  await page.getByRole("button", { name: /Probar monturas sin escanear/ }).click();
  await page.locator(".tryon__consent input[type=checkbox]").check();
  await page.getByRole("button", { name: "Continuar" }).click();

  await page.getByRole("button", { name: /Activar cámara/ }).click();
  const video = page.locator(".tryon video");
  await expect(video).toBeVisible();
  await expect.poll(async () => video.evaluate((v) => v.videoWidth)).toBeGreaterThan(0);

  await page.getByRole("button", { name: /Capturar y probar en foto/ }).click();
  await expect(page.locator(".tryon .scanner__zoomwrap")).toBeVisible();
  await expect(page.locator(".scanner__trydetail")).toContainText("Aurora Rectangular");
});

test("el informe se abre membreteado y con compatibilidad por tipo", async ({ page }) => {
  // MediaPipe puede tardar en frío al generar los montajes del informe.
  test.setTimeout(60000);
  await llegarAlResumen(page);

  const doc = page.locator(".report-doc");
  await expect(doc).toBeVisible();
  await expect(doc).toContainText("Grupo Prisma Visión");
  await expect(doc).toContainText("Forma confirmada");
  await expect(doc).toContainText("Ovalado");
  await expect(doc).toContainText("Forma de montura");
  await expect(doc).toContainText("Tipo de lente");
  await expect(doc).toContainText("monturas con mayor compatibilidad");

  // Galería de producto: fotos independientes, no montadas sobre la foto.
  const productGallery = doc.locator(".report__frames");
  await expect(productGallery).toBeVisible();
  await expect(productGallery.locator(".report__frame-card")).toHaveCount(2);
  await expect(productGallery).not.toContainText("Oval Clásico Metal");
  await expect(productGallery.locator("img").first()).toBeVisible();

  // Registro visual: la foto original aparece primero; los montajes dependen de
  // que MediaPipe detecte un rostro (la imagen de prueba es un producto).
  const gallery = doc.locator(".report__visual");
  await expect(gallery).toBeVisible();
  await expect(gallery.getByAltText("Fotografía original del rostro escaneado")).toBeVisible();

  await expect(page.getByRole("button", { name: /Descargar PDF/ })).toBeVisible();
});

test("monturas, prueba física y escaneo con montura cierran el flujo", async ({ page }) => {
  await llegarAlResumen(page);
  await page.getByRole("button", { name: "Ver monturas" }).click();

  const strip = page.getByRole("group", { name: "Monturas recomendadas para probar" });
  await expect(strip).toBeVisible();
  // Solo se ofrecen monturas viables (stock-aurora = 88; stock-solar = 52 < 58 %).
  await expect(strip.getByRole("button")).toHaveCount(1);
  await expect(strip).toContainText("Aurora Rectangular");
  await expect(strip).not.toContainText("Solar Redondo");
  await expect(page.locator(".scanner__trydetail")).toContainText("Aurora Rectangular");

  // Los controles flotan sobrepuestos sobre la imagen con botones toggle (sin scroll).
  const hud = page.getByRole("region", { name: "Controles en tiempo real de montura y lente" });
  await expect(hud).toBeVisible();
  const colorToggle = hud.getByRole("button", { name: /Montura/ });
  await colorToggle.click();

  // Las monturas arrancan en su color principal real del catálogo (nativo V3);
  // «Colores del catálogo» muestra sus variaciones reales aparte de «Otros colores».
  const colors = hud.getByRole("group", { name: "Color de la montura" });
  const catalogColors = colors.getByRole("group", { name: "Colores del catálogo" });
  await expect(catalogColors).toBeVisible();
  await expect(catalogColors.getByRole("button", { name: "Negro/Cristal" })).toHaveAttribute("aria-pressed", "true");
  await expect(colors.getByRole("button", { name: "Auto" })).toHaveAttribute("aria-pressed", "true");
  await colors.getByRole("button", { name: "Color Negro" }).click();
  await expect(colors.getByRole("button", { name: "Color Negro" })).toHaveAttribute("aria-pressed", "true");
  await expect(colors.getByRole("button", { name: "Auto" })).toHaveAttribute("aria-pressed", "false");

  // Los toggles de Lente y Ajuste se despliegan y se ocultan sin scroll.
  await hud.getByRole("button", { name: /Lente/ }).click();
  await expect(hud.getByRole("group", { name: "Colores de lente" })).toBeVisible();
  await hud.getByRole("button", { name: /Ajuste/ }).click();
  await expect(hud.getByRole("group", { name: "Ajuste manual de la montura" })).toBeVisible();
  await hud.getByRole("button", { name: "Ocultar controles" }).click();
  await expect(hud.getByRole("group", { name: "Ajuste manual de la montura" })).toHaveCount(0);

  await page.getByRole("button", { name: /Me la probé/ }).click();
  await expect(page.locator(".scanner__fitbar")).toContainText("Aurora Rectangular");

  await page.getByRole("button", { name: /Subir foto/ }).click();
  await page.locator('input[type="file"]').setInputFiles("public/frames/rectangular.jpg");

  const fit = page.locator(".report-doc");
  await expect(fit).toBeVisible();
  await expect(fit).toContainText("Montura evaluada");
  await expect(fit).toContainText("Aurora Rectangular");
  await expect(fit).toContainText("Centrado óptico");
});
