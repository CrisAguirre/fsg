import { describe, expect, it } from "vitest";
import { FORMAS, FORMA_LABEL, formaLabel } from "./faceLabels.js";

describe("formas faciales", () => {
  it("cubre las 7 formas del contrato del backend", () => {
    expect(FORMAS).toEqual([
      "oval",
      "redondo",
      "cuadrado",
      "corazon",
      "diamante",
      "oblongo",
      "triangular",
    ]);
    expect(new Set(FORMAS).size).toBe(7);
  });

  it("tiene etiqueta visible para cada forma", () => {
    for (const forma of FORMAS) {
      expect(FORMA_LABEL[forma]).toBeTruthy();
      expect(formaLabel(forma)).toBe(FORMA_LABEL[forma]);
    }
    expect(formaLabel("desconocida")).toBe("desconocida");
    expect(formaLabel(null)).toBe("—");
  });
});
