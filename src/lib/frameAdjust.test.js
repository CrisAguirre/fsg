import { describe, expect, it } from "vitest";
import {
  DEFAULT_FRAME_ADJUST,
  FRAME_ADJUST_LIMITS,
  clampFrameAdjust,
  frameOffsetPx,
  isDefaultFrameAdjust,
  tiltSquash,
} from "./frameAdjust.js";

describe("clampFrameAdjust", () => {
  it("devuelve el ajuste automático sin argumentos", () => {
    expect(clampFrameAdjust()).toEqual(DEFAULT_FRAME_ADJUST);
  });

  it("acota cada eje a sus límites", () => {
    const a = clampFrameAdjust({
      scale: 9,
      rotate: -99,
      offsetX: 5,
      offsetY: -5,
      tilt: 90,
    });
    expect(a.scale).toBe(FRAME_ADJUST_LIMITS.scale[1]);
    expect(a.rotate).toBe(FRAME_ADJUST_LIMITS.rotate[0]);
    expect(a.offsetX).toBe(FRAME_ADJUST_LIMITS.offsetX[1]);
    expect(a.offsetY).toBe(FRAME_ADJUST_LIMITS.offsetY[0]);
    expect(a.tilt).toBe(FRAME_ADJUST_LIMITS.tilt[1]);
  });

  it("ignora valores no numéricos y conserva el resto", () => {
    const a = clampFrameAdjust({ scale: 1.1, offsetY: "arriba", tilt: 12 });
    expect(a.scale).toBe(1.1);
    expect(a.offsetY).toBe(0);
    expect(a.tilt).toBe(12);
  });
});

describe("isDefaultFrameAdjust", () => {
  it("detecta el ajuste neutro", () => {
    expect(isDefaultFrameAdjust(DEFAULT_FRAME_ADJUST)).toBe(true);
    expect(isDefaultFrameAdjust({ scale: 1, rotate: 0, offsetX: 0, offsetY: 0, tilt: 0 })).toBe(true);
  });

  it("detecta cualquier desviación", () => {
    expect(isDefaultFrameAdjust({ offsetY: 0.05 })).toBe(false);
    expect(isDefaultFrameAdjust({ tilt: -3 })).toBe(false);
  });
});

describe("frameOffsetPx", () => {
  it("escala con la IPD y sube con offsetY positivo", () => {
    const { x, y } = frameOffsetPx(0.1, 0.1, 100);
    expect(x).toBeCloseTo(10, 6);
    expect(y).toBeCloseTo(-10, 6);
  });

  it("acota y tolera una IPD inválida", () => {
    const { x, y } = frameOffsetPx(9, -9, 0);
    expect(x).toBe(0);
    expect(y).toBe(0);
    const limited = frameOffsetPx(9, 9, 100);
    expect(limited.x).toBeCloseTo(FRAME_ADJUST_LIMITS.offsetX[1] * 100, 6);
    expect(limited.y).toBeCloseTo(-FRAME_ADJUST_LIMITS.offsetY[1] * 100, 6);
  });
});

describe("tiltSquash", () => {
  it("no deforma sin inclinación", () => {
    expect(tiltSquash(0)).toBe(1);
    expect(tiltSquash(null)).toBe(1);
  });

  it("sigue el coseno del ángulo", () => {
    expect(tiltSquash(25)).toBeCloseTo(Math.cos((25 * Math.PI) / 180), 6);
    expect(tiltSquash(-25)).toBeCloseTo(Math.cos((25 * Math.PI) / 180), 6);
  });

  it("acota el ángulo a los límites antes del coseno", () => {
    expect(tiltSquash(180)).toBeCloseTo(Math.cos((25 * Math.PI) / 180), 6);
    expect(tiltSquash(-180)).toBeCloseTo(Math.cos((25 * Math.PI) / 180), 6);
  });
});
