import { expect, test } from "@playwright/test";
import { mockApi } from "./fixtures.js";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

async function assertNoHorizontalOverflow(page) {
  const result = await page.evaluate(() => {
    const vw = window.innerWidth;
    const docSw = document.documentElement.scrollWidth;
    const bodySw = document.body.scrollWidth;
    const hScrolls = [];
    for (const el of document.querySelectorAll("*")) {
      const cs = getComputedStyle(el);
      if (/(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2) {
        hScrolls.push({
          tag: el.tagName.toLowerCase(),
          cls: String(el.className || "").slice(0, 60),
          sw: el.scrollWidth,
          cw: el.clientWidth,
        });
      }
    }
    return { vw, docSw, bodySw, hScrolls };
  });
  expect(result.docSw).toBeLessThanOrEqual(result.vw);
  expect(result.bodySw).toBeLessThanOrEqual(result.vw);
  expect(result.hScrolls).toEqual([]);
}

test("vista móvil (360px y 390px) no tiene scroll lateral en ninguna ruta ni paso", async ({ page }) => {
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 844 });

    for (const route of ["/", "/catalogo", "/informacion", "/piloto", "/login", "/creditos-3d"]) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      await assertNoHorizontalOverflow(page);
    }

    // Modal de detalles en /catalogo
    await page.goto("/catalogo");
    await page.getByRole("button", { name: "Detalles" }).first().click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await page.keyboard.press("Escape");

    // Flujo escáner: Paso 1 -> Paso 2 -> Paso 3 (Informe) -> Paso 4 (Monturas)
    await page.goto("/");
    await page.locator(".scanner__consent input[type=checkbox]").check();
    await page.getByRole("button", { name: "Acepto y continuar" }).click();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("button", { name: /Subir foto/ }).click();
    await page.locator('input[type="file"]').setInputFiles("public/frames/rectangular.jpg");
    await expect(page.locator(".report-doc")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.getByRole("button", { name: "Ver monturas →" }).click();
    await expect(page.locator(".step-gallery__panel.is-active")).toContainText("Monturas");
    await assertNoHorizontalOverflow(page);

    // Abrir cada toggle del HUD flotante en móvil (Montura, Lente, Ajuste) sin desborde lateral.
    const hud = page.getByRole("region", { name: "Controles en tiempo real de montura y lente" });
    for (const name of [/Montura/, /Lente/, /Ajuste/]) {
      await hud.getByRole("button", { name }).click();
      await assertNoHorizontalOverflow(page);
    }
    await hud.getByRole("button", { name: "Ocultar controles" }).click();
  }
});
