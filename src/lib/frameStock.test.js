import { describe, expect, it } from "vitest";
import {
  DEMO_FRAME_IDS,
  FRAMES_WITHOUT_STOCK,
  filterAvailableFrames,
  filterAvailableRecs,
  filterCatalogAvailableFrames,
  filterRecsForFrames,
  isDemoFrame,
  isFrameAvailable,
  isFrameIdAvailable,
} from "./frameStock.js";

describe("frameStock", () => {
  it("oculta las 23 monturas iniciales por defecto y mantiene activa F53 (TG 629 Pasta)", () => {
    expect(FRAMES_WITHOUT_STOCK.has("F27")).toBe(true);
    expect(FRAMES_WITHOUT_STOCK.has("F01")).toBe(true);
    expect(FRAMES_WITHOUT_STOCK.has("F59")).toBe(true);
    expect(FRAMES_WITHOUT_STOCK.has("F53")).toBe(false);
    expect(isFrameIdAvailable("F27")).toBe(false);
    expect(isFrameIdAvailable("f01")).toBe(false);
    expect(isFrameIdAvailable("F53")).toBe(true);
    expect(isFrameIdAvailable(null)).toBe(true);
  });

  it("filtra el catálogo sin mutar la lista original", () => {
    const frames = [{ id: "F01" }, { id: "F27" }, { id: "F53" }];
    const out = filterAvailableFrames(frames);
    expect(out.map((f) => f.id)).toEqual(["F53"]);
    expect(frames).toHaveLength(3);
    expect(isFrameAvailable(null)).toBe(false);
    expect(isFrameAvailable({ id: "F27" })).toBe(false);
    expect(isFrameAvailable({ id: "F53" })).toBe(true);
  });

  it("filtra las recomendaciones por frame_id", () => {
    const recs = [
      { frame_id: "F27", score: 99 },
      { frame_id: "F01", score: 95 },
      { frame_id: "F53", score: 90 },
      null,
    ];
    expect(filterAvailableRecs(recs).map((r) => r.frame_id)).toEqual(["F53"]);
  });

  it("tolera entradas no válidas", () => {
    expect(filterAvailableFrames(null)).toEqual([]);
    expect(filterAvailableRecs(undefined)).toEqual([]);
  });

  it("descarta recomendaciones sin montura en el catálogo enriquecido", () => {
    const recs = [{ frame_id: "F01" }, { frame_id: "F99" }];
    const frames = [{ id: "F01" }];
    expect(filterRecsForFrames(recs, frames)).toEqual([{ frame_id: "F01" }]);
    expect(filterRecsForFrames(recs, null)).toEqual([]);
  });

  it("conserva los 23 modelos iniciales con marca demo para el catálogo y sigue ocultando F27", () => {
    expect(DEMO_FRAME_IDS.size).toBe(23);
    expect(DEMO_FRAME_IDS.has("F53")).toBe(false);
    expect(DEMO_FRAME_IDS.has("F27")).toBe(false);
    const out = filterCatalogAvailableFrames([
      { id: "F01", nombre: "Rect Demo" },
      { id: "F27", nombre: "Sin Stock" },
      { id: "F53", nombre: "TG 629 Pasta" },
    ]);
    expect(out.map((f) => f.id)).toEqual(["F01", "F53"]);
    expect(isDemoFrame(out[0])).toBe(true);
    expect(isDemoFrame(out[1])).toBe(false);
  });
});
