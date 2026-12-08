import { expect, test } from "@playwright/test";
import { mockApi } from "./fixtures.js";

test.beforeEach(async ({ page }) => {
  await mockApi(page);
});

test("el GLB solo aporta marco y el lente generado responde a los controles", async ({ page }) => {
  await page.goto("/catalogo");
  const result = await page.evaluate(async () => {
    const { GlassesAR } = await import("/src/components/tryon/Frame3D.js");
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    document.body.append(canvas);
    const ar = new GlassesAR(canvas);
    const frame = {
      id: "F01",
      forma: "rectangular",
      modelo: "rectangular",
      A_mm: 52,
      B_mm: 36,
      D_mm: 18,
      ancho_total_mm: 140,
      color: "Negro",
      material: "acetato",
      forceTint: true,
      baseColor: "Negro",
    };
    ar.setModel(frame, "monofocal", { ipd_mm_est: 63 });
    const ready = await ar.whenReady(15000);
    const lenses = [];
    ar.group?.traverse((o) => {
      if (o.isMesh && o.userData?.isLens) lenses.push(o);
    });
    const before = lenses[0]?.material?.color?.getHexString?.() || "";
    ar.setLensStyle({ color: "#ff0000", intensity: 1, opacity: 0.5 }, "monofocal");
    const after = lenses[0]?.material?.color?.getHexString?.() || "";
    const opacity = lenses[0]?.material?.opacity;
    ar.dispose?.();
    canvas.remove();
    return { ready, lensCount: lenses.length, before, after, opacity };
  });

  expect(result.ready).toBe(true);
  expect(result.lensCount).toBe(2);
  expect(result.after).not.toBe(result.before);
  expect(result.opacity).toBe(0.5);
});
