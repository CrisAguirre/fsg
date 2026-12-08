import { expect, test } from "@playwright/test";
import { mockApi } from "./fixtures.js";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("el login opcional guarda sesión y vuelve al escáner", async ({ page }) => {
  await page.route("**/api/auth/login", (route) =>
    route.fulfill({
      json: {
        access_token: "token-de-prueba",
        token_type: "bearer",
        expires_in: 43200,
        user: { username: "admin", role: "admin" },
      },
    }),
  );
  await page.goto("/login");
  await page.getByLabel("Usuario").fill("admin");
  await page.getByLabel("Contraseña").fill("gpv26*");
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Escáner Facial/i);
  const stored = await page.evaluate(() => sessionStorage.getItem("gpv.auth.token"));
  expect(stored).toBe("token-de-prueba");
});
