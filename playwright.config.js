import { defineConfig, devices } from "@playwright/test";

// E2E de humo: no ejecuta MediaPipe ni WebGL. Mockea la API y valida navegación,
// accesibilidad del catálogo y el gate de consentimiento del escáner.
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },
  // El primer render carga chunks diferidos (Scanner/Catálogo) y, en frío,
  // puede superar los 5 s por defecto en CI o con varios workers.
  expect: { timeout: 10000 },
  // MediaPipe + GLB en frío pueden superar los 30 s con varios workers.
  timeout: 60000,
  projects: [{
    name: "chromium",
    use: {
      ...devices["Desktop Chrome"],
      // Cámara falsa para el E2E del probador en vivo (sin pedir permisos).
      launchOptions: {
        args: [
          "--use-fake-device-for-media-stream",
          "--use-fake-ui-for-media-stream",
        ],
      },
    },
  }],
  webServer: {
    command: "npm run dev -- --port 5173 --strictPort",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
