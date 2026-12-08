import { describe, expect, it } from "vitest";
import manifest from "../../public/glasses/manifest.json";
import {
  CANONICAL_FRAME_IDS,
  CANONICAL_MODEL_BY_FRAME,
  canonicalizeFrames,
  filterCanonicalRecs,
  isCanonicalFrameId,
} from "./canonicalFrames.js";

describe("catálogo canónico de 24 GLB", () => {
  it("declara exactamente 24 monturas, una por modelo", () => {
    const models = Object.keys(manifest.models).filter((id) => !id.startsWith("_"));
    const mapped = Object.values(CANONICAL_MODEL_BY_FRAME);
    expect(CANONICAL_FRAME_IDS).toHaveLength(24);
    expect(models).toHaveLength(24);
    expect(new Set(mapped).size).toBe(24);
    expect([...mapped].sort()).toEqual([...models].sort());
  });

  it("descarta monturas ajenas y fija el modelo de cada frame", () => {
    /** @type {any[]} */
    const raw = [
      { id: "F99", nombre: "Fuera de inventario" },
      { id: "F02", nombre: "Rectangular metal" },
      { id: "F01", nombre: "Rectangular" },
      { id: "F27", nombre: "Oval sin stock" },
    ];
    const out = /** @type {any[]} */ (canonicalizeFrames(raw));
    expect(out.map((f) => f.id)).toEqual(["F01", "F02"]);
    expect(out[0].modelo).toBe("rectangular");
    expect(out[1].modelo).toBe("rectangular-metal");
    expect(out[0].preview_url).toContain("/frames/previews/rectangular.jpg");
    expect(out[0].imagen_url).toContain("/frames/previews/rectangular.jpg");
  });

  it("filtra recomendaciones a las 22 monturas canónicas", () => {
    const recs = [
      { frame_id: "F01", score: 88 },
      { frame_id: "F27", score: 99 },
      { frame_id: "F99", score: 95 },
    ];
    expect(filterCanonicalRecs(recs)).toEqual([{ frame_id: "F01", score: 88 }]);
    expect(isCanonicalFrameId("F59")).toBe(true);
    expect(isCanonicalFrameId("F27")).toBe(false);
  });
});
