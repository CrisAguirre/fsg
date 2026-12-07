import { chromium } from "@playwright/test";

const BASE = "https://grupoprismavision.vercel.app";
const browser = await chromium.launch({
  args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
const errors = [];
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));

async function shot(name) {
  await page.screenshot({
    path: `C:/Users/USUARIO/AppData/Local/Temp/opencode/gpv-render/prod-${name}.png`,
    fullPage: false,
  });
}

await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 120000 });
await page.waitForSelector(".scanner__consent input[type=checkbox]", { timeout: 120000 });
const h1 = (await page.locator("h1").first().innerText()).replace(/\s+/g, " ");
const consent = page.locator(".scanner__consent input[type=checkbox]");
const start = page.getByRole("button", { name: "Activar cÃ¡mara" });
const capture = page.getByRole("button", { name: "Capturar rostro" });
const before = {
  h1,
  startDisabled: await start.isDisabled(),
  captureDisabled: await capture.isDisabled(),
};
await shot("home-off");

await consent.check();
const afterConsent = {
  startEnabled: await start.isEnabled(),
  captureDisabled: await capture.isDisabled(),
};

await start.click();
let cameraStatus = "";
try {
  await page.waitForFunction(
    () => {
      const el = document.querySelector(".scanner__live");
      return el && /activa|puntos faciales/i.test(el.textContent || "");
    },
    { timeout: 30000 },
  );
  cameraStatus = await page.locator(".scanner__live").innerText();
} catch {
  cameraStatus = await page.locator(".scanner__live").innerText();
}
const afterCamera = { captureEnabled: await capture.isEnabled(), cameraStatus };
await shot("home-camera");

await page.goto(BASE + "/informacion", { waitUntil: "domcontentloaded", timeout: 120000 });
await page.waitForSelector("h1", { timeout: 60000 });
const info = {
  h1: (await page.locator("h1").first().innerText()).replace(/\s+/g, " "),
  ctaHref: await page.getByRole("link", { name: /Comenzar Escaneo/i }).first().getAttribute("href"),
};
await shot("informacion");

console.log(JSON.stringify({ before, afterConsent, afterCamera, info, errors }, null, 2));
await browser.close();
