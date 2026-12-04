import { expect, test } from "@playwright/test";
import { mockApi } from "./fixtures.js";

test.setTimeout(180000);

test("el control Orientación gira los lentes a los lados", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1600 });
  await mockApi(page);
  await page.goto("/scanner");
  await page.getByRole("button", { name: /Probar monturas sin escanear/ }).click();
  await page.locator(".tryon__consent input[type=checkbox]").check();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: /Foto o captura/ }).click();
  await page
    .locator('.tryon input[type="file"]')
    .setInputFiles("C:/Users/USUARIO/AppData/Local/Temp/opencode/gpv-render/face-test-large.jpg");
  await expect(page.locator(".tryon .scanner__zoomwrap")).toBeVisible();
  await page.waitForTimeout(10000);

  const slider = page.getByLabel("Orientación lateral de la montura (hacia dónde miran los lentes)");
  const setYaw = async (value) => {
    await slider.evaluate((el, v) => {
      el.value = String(v);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }, value);
    await page.waitForTimeout(400);
  };

  await setYaw(30);
  await page.locator(".tryon .scanner__montage").screenshot({
    path: "C:/Users/USUARIO/AppData/Local/Temp/opencode/gpv-render/yaw-plus.png",
  });
  await setYaw(-30);
  await page.locator(".tryon .scanner__montage").screenshot({
    path: "C:/Users/USUARIO/AppData/Local/Temp/opencode/gpv-render/yaw-minus.png",
  });
});
