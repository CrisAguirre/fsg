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

  it("conserva las monturas del stock GPV con su propio modelo", () => {
    const raw = [
      { id: "F53", nombre: "TG 629 Pasta" },
      {
        id: "dluxo-dl21001",
        nombre: "Dluxo DL-21001",
        stock: true,
        modelo: "dluxo-dl21001",
        imagen_url: "https://cdn.example/previews/dluxo-dl21001.jpg?v=abc",
      },
      { id: "sinstock", nombre: "Ajena sin flag de stock" },
      { id: "grazie-gr124004", nombre: "GRAZIE GR124004", stock: true },
    ];
    const out = /** @type {any[]} */ (canonicalizeFrames(raw));
    expect(out.map((f) => f.id)).toEqual(["F53", "dluxo-dl21001", "grazie-gr124004"]);
    const stock = out.find((f) => f.id === "dluxo-dl21001");
    expect(stock.stock).toBe(true);
    expect(stock.modelo).toBe("dluxo-dl21001");
    expect(stock.imagen_url).toBe("https://cdn.example/previews/dluxo-dl21001.jpg?v=abc");
    const stockSinPreview = out.find((f) => f.id === "grazie-gr124004");
    expect(stockSinPreview.modelo).toBe("grazie-gr124004");
    expect(stockSinPreview.imagen_url).toContain("/previews/grazie-gr124004.jpg");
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
