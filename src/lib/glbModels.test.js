import { describe, expect, it } from "vitest";
import {
  applyFrameModels,
  findModel,
  listModels,
  modelPool,
  pickModelForFrame,
  stableHash,
} from "./glbModels.js";

const MANIFEST = {
  rectangular: { file: "rectangular.glb", forma: undefined },
  redondo: { file: "redondo.glb" },
  models: {
    _comment: "ignorado",
    rectangular: { forma: "rectangular", file: "rectangular.glb" },
    "rectangular-metal": { forma: "rectangular", file: "models/rectangular-metal.glb" },
    "rectangular-cam": { forma: "rectangular", file: "models/rectangular-cam.glb" },
    redondo: { forma: "redondo", file: "redondo.glb" },
    "redondo-black": { forma: "redondo", file: "models/redondo-black.glb" },
  },
};

describe("listModels", () => {
  it("lista los modelos sin claves internas", () => {
    const ids = listModels(MANIFEST).map((m) => m.id);
    expect(ids).toEqual([
      "rectangular",
      "rectangular-metal",
      "rectangular-cam",
      "redondo",
      "redondo-black",
    ]);
    expect(listModels(null)).toEqual([]);
  });

  it("filtra por forma y busca por id", () => {
    expect(modelPool(MANIFEST, "rectangular").map((m) => m.id)).toEqual([
      "rectangular",
      "rectangular-metal",
      "rectangular-cam",
    ]);
    expect(modelPool(MANIFEST, "aviador")).toEqual([]);
    expect(findModel(MANIFEST, "redondo-black")?.file).toBe("models/redondo-black.glb");
    expect(findModel(MANIFEST, "no-existe")).toBeNull();
    expect(findModel(MANIFEST, "")).toBeNull();
  });
});

describe("stableHash", () => {
  it("es determinista e independiente del tipo", () => {
    expect(stableHash("F01")).toBe(stableHash("F01"));
    expect(stableHash("F01")).not.toBe(stableHash("F02"));
    expect(stableHash(12)).toBe(stableHash("12"));
  });
});

describe("pickModelForFrame", () => {
  it("elige siempre un modelo de la misma forma", () => {
    for (const id of ["F01", "F02", "F03", "F04", "F05", "F06"]) {
      const picked = pickModelForFrame({ id, forma: "rectangular" }, MANIFEST);
      expect(modelPool(MANIFEST, "rectangular").some((m) => m.id === picked)).toBe(true);
      expect(pickModelForFrame({ id, forma: "rectangular" }, MANIFEST)).toBe(picked);
    }
  });

  it("reparte las monturas entre los modelos del pool", () => {
    const ids = Array.from({ length: 18 }, (_, i) => `F${String(i + 1).padStart(2, "0")}`);
    const used = new Set(ids.map((id) => pickModelForFrame({ id, forma: "rectangular" }, MANIFEST)));
    expect(used.size).toBe(3);
  });

  it("sin pool mantiene el modelo previo o la forma", () => {
    expect(pickModelForFrame({ id: "F01", forma: "aviador" }, MANIFEST)).toBe("aviador");
    expect(pickModelForFrame({ id: "F01", forma: "aviador", modelo: "aviador-red" }, MANIFEST)).toBe(
      "aviador-red",
    );
    expect(pickModelForFrame(null, MANIFEST)).toBeNull();
  });
});

describe("applyFrameModels", () => {
  it("asigna un modelo válido y descarta formas sin GLB declarado", () => {
    const frames = [
      { id: "F01", forma: "rectangular" },
      { id: "F02", forma: "rectangular", modelo: "elegido" },
      { id: "F03", forma: "redondo" },
      { id: "F04", forma: "aviador" },
    ];
    const out = applyFrameModels(frames, MANIFEST);
    expect(out[0].modelo).toBe(pickModelForFrame(frames[0], MANIFEST));
    expect(modelPool(MANIFEST, "rectangular").some((m) => m.id === out[1].modelo)).toBe(true);
    expect(out[1]).not.toBe(frames[1]);
    expect(modelPool(MANIFEST, "redondo").some((m) => m.id === out[2].modelo)).toBe(true);
    expect(out).toHaveLength(3); // F04 (aviador sin pool) no se coloca
    expect(frames[0].modelo).toBeUndefined();
  });

  it("conserva las monturas del stock con su slug de modelo en R2", () => {
    const frames = [
      { id: "F01", forma: "rectangular", modelo: "rectangular-metal" },
      { id: "dluxo-dl21001", forma: "cat-eye", modelo: "dluxo-dl21001", stock: true },
    ];
    const out = applyFrameModels(frames, MANIFEST);
    expect(out.map((f) => f.id)).toEqual(["F01", "dluxo-dl21001"]);
    expect(out[1]).toBe(frames[1]);
    expect(out[1].modelo).toBe("dluxo-dl21001");
    expect(out[0].modelo).toBe("rectangular-metal");
  });

  it("devuelve la misma lista si no hay manifest o catálogo", () => {
    const frames = [{ id: "F01", forma: "rectangular" }];
    expect(applyFrameModels(frames, null)).toBe(frames);
    expect(applyFrameModels(frames, {})).toBe(frames);
    expect(applyFrameModels([], MANIFEST)).toEqual([]);
    expect(applyFrameModels(null, MANIFEST)).toBeNull();
  });
});
