import { describe, expect, it } from "vitest";
import {
  DEFAULT_FRAME_COLOR,
  FRAME_FINISH,
  LENS_KIND,
  LENS_SWATCH,
  frameColorHex,
  frameColorSwatch,
  frameFinish,
  frameMaterialProfile,
  isDarkColor,
  lensKind,
  normalizeCatalogColors,
  withFrameColor,
} from "./frameStyle.js";

describe("frameColorHex", () => {
  it("mapea los materiales del catálogo a su hex", () => {
    expect(frameColorHex("Dorado")).toBe("#c19a3a");
    expect(frameColorHex("dorado rosa")).toBe("#d8a08a");
    expect(frameColorHex("Carey oscuro")).toBe("#4a240a");
    expect(frameColorHex("Negro")).toBe("#17171a");
    expect(frameColorHex("Negro mate")).toBe("#26262b"); // 'mate' tiene prioridad
    expect(frameColorHex("Azul marino")).toBe("#1e3a8a");
  });

  it("tolera mayúsculas y acentos del nombre", () => {
    expect(frameColorHex("TITANIO")).toBe("#b8c0cc");
    expect(frameColorHex("Borgoña")).toBe("#6b1a2a");
  });

  it("devuelve el color por defecto si no reconoce el material", () => {
    expect(frameColorHex("")).toBe("#23232a");
    expect(frameColorHex(undefined)).toBe("#23232a");
    expect(frameColorHex("material-inventado")).toBe("#26262b"); // contiene 'mate'
    expect(frameColorHex("sin-acabado")).toBe("#23232a");
  });

  it("acepta un hex directo del manifest", () => {
    expect(frameColorHex("#333A42")).toBe("#333a42");
    expect(frameColorHex("#abc")).toBe("#abc");
  });

  it("resuelve variaciones reales del catálogo GPV (bitono, vino, oro rosa, cristal, mate)", () => {
    expect(frameColorHex("Rojo/Cristal")).toBe("#8f2a1e");
    expect(frameColorHex("Vino/Dorado")).toBe("#6b1a2a");
    expect(frameColorHex("Oro Rosa")).toBe("#d8a08a");
    expect(frameColorHex("Plata")).toBe("#b8c0cc");
    expect(frameColorHex("Lila Cristal")).toBe("#9a7ec2");
    expect(frameColorHex("Azul/Cristal")).toBe("#244c7a");
    expect(frameColorHex("Fucsia/Azul")).toBe("#c22c6b");
    expect(frameColorHex("Durazno/Cristal")).toBe("#d69b7c");
  });
});

describe("frameColorSwatch y normalizeCatalogColors", () => {
  it("genera muestras visuales para bitono, degradado, carey y cristal", () => {
    expect(frameColorSwatch("Rojo/Cristal")).toContain("linear-gradient(135deg");
    expect(frameColorSwatch("Humo Degrade")).toContain("linear-gradient(180deg");
    expect(frameColorSwatch("Carey Humo")).toContain("radial-gradient");
    expect(frameColorSwatch("Negro")).toBe("#17171a");
  });

  it("deduplica variaciones del catálogo sin perder orden ni grafía", () => {
    expect(normalizeCatalogColors(["Negro", "negro", "Rojo/Cristal", "  ", "Humo Cristal"]))
      .toEqual(["Negro", "Rojo/Cristal", "Humo Cristal"]);
    expect(normalizeCatalogColors(null)).toEqual([]);
  });
});

describe("withFrameColor", () => {
  it("tiñe de negro por defecto sin perder el color del catálogo", () => {
    const original = { id: "F01", color: "Dorado", material: "metal" };
    const tinted = withFrameColor(original);
    expect(DEFAULT_FRAME_COLOR).toBe("Negro");
    expect(tinted).toMatchObject({ color: "Negro", baseColor: "Dorado", forceTint: true });
    expect(original.color).toBe("Dorado");
  });

  it("acepta un color manual y conserva el baseColor original", () => {
    const tinted = withFrameColor({ color: "Carey", forceTint: true }, "Azul");
    expect(tinted).toMatchObject({ color: "Azul", baseColor: "Carey", forceTint: true });
  });

  it("no duplica la copia si ya está en el color pedido", () => {
    const frame = { color: "Negro", forceTint: true };
    expect(withFrameColor(frame)).toBe(frame);
  });
});

describe("frameFinish", () => {
  it("clasifica materiales y colores del catálogo", () => {
    expect(frameFinish({ material: "metal", color: "titanio" })).toBe(FRAME_FINISH.METAL);
    expect(frameFinish({ material: "mixto", color: "negro/rojo" })).toBe(FRAME_FINISH.MIXED);
    expect(frameFinish({ material: "acetato", color: "carey" })).toBe(FRAME_FINISH.CAREY);
    expect(frameFinish({ material: "acetato", color: "negro mate" })).toBe(FRAME_FINISH.MATTE);
    expect(frameFinish({ material: "acetato", color: "cristal" })).toBe(FRAME_FINISH.TRANSPARENT);
    expect(frameFinish({ material: "acetato", color: "negro" })).toBe(FRAME_FINISH.ACETATE);
  });

  it("el color de carey/transparente manda sobre el material", () => {
    expect(frameFinish({ material: "metal", color: "carey claro" })).toBe(FRAME_FINISH.CAREY);
    expect(frameFinish({ material: "metal", color: "transparente" })).toBe(FRAME_FINISH.TRANSPARENT);
  });
});

describe("frameMaterialProfile", () => {
  it("diferencia metal pulido, acetato óptico y acabado mate", () => {
    const metal = frameMaterialProfile({ material: "metal", color: "dorado" });
    const acetate = frameMaterialProfile({ material: "acetato", color: "negro" });
    const matte = frameMaterialProfile({ material: "acetato", color: "negro mate" });
    expect(metal.color).toBe("#c19a3a");
    expect(metal.metalness).toBeGreaterThan(0.9);
    expect(acetate.metalness).toBeLessThan(0.1);
    expect(acetate.clearcoat).toBeGreaterThan(0.7);
    expect(acetate.roughness).toBeLessThan(0.25);
    expect(matte.roughness).toBeGreaterThan(0.55);
    expect(matte.clearcoat).toBeLessThan(0.15);
  });

  it("marca el cristal como transparente y con menos tinte", () => {
    const crystal = frameMaterialProfile({ material: "acetato", color: "cristal" });
    expect(crystal.finish).toBe(FRAME_FINISH.TRANSPARENT);
    expect(crystal.opacity).toBeLessThan(1);
    expect(crystal.tintStrength).toBeLessThan(0.5);
  });
});

describe("isDarkColor", () => {
  it("distingue negros de colores con luminosidad", () => {
    expect(isDarkColor("#17171a")).toBe(true);
    expect(isDarkColor("#000")).toBe(true);
    expect(isDarkColor("#c19a3a")).toBe(false);
    expect(isDarkColor("")).toBe(false);
  });
});

describe("lensKind", () => {
  it("clasifica cada familia de tinte", () => {
    expect(lensKind("polarizado")).toBe(LENS_KIND.SUN);
    expect(lensKind("fotocromático")).toBe(LENS_KIND.PHOTOCHROMIC);
    expect(lensKind("blue-cut")).toBe(LENS_KIND.BLUE);
    expect(lensKind("progresivo")).toBe(LENS_KIND.PROGRESSIVE);
    expect(lensKind("bifocal")).toBe(LENS_KIND.PROGRESSIVE);
    expect(lensKind("monofocal")).toBe(LENS_KIND.CLEAR);
  });

  it("cae en clear para vacío o desconocido", () => {
    expect(lensKind()).toBe(LENS_KIND.CLEAR);
    expect(lensKind("")).toBe(LENS_KIND.CLEAR);
    expect(lensKind("otro")).toBe(LENS_KIND.CLEAR);
  });

  it("no distingue mayúsculas", () => {
    expect(lensKind("POLARIZADO")).toBe(LENS_KIND.SUN);
  });
});

describe("LENS_SWATCH", () => {
  it("cubre todas las familias de tinte", () => {
    expect(Object.keys(LENS_SWATCH).sort()).toEqual(
      ["bifocal", "blue-cut", "fotocromático", "monofocal", "polarizado", "progresivo"].sort(),
    );
  });
});
