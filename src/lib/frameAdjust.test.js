import { describe, expect, it } from "vitest";
import {
  DEFAULT_FRAME_ADJUST,
  FRAME_ADJUST_LIMITS,
  clampFrameAdjust,
  isDefaultFrameAdjust,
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
      yaw: -99,
    });
    expect(a.scale).toBe(FRAME_ADJUST_LIMITS.scale[1]);
    expect(a.rotate).toBe(FRAME_ADJUST_LIMITS.rotate[0]);
    expect(a.offsetX).toBe(FRAME_ADJUST_LIMITS.offsetX[1]);
    expect(a.offsetY).toBe(FRAME_ADJUST_LIMITS.offsetY[0]);
    expect(a.tilt).toBe(FRAME_ADJUST_LIMITS.tilt[1]);
    expect(a.yaw).toBe(FRAME_ADJUST_LIMITS.yaw[0]);
  });

  it("ignora valores no numéricos y conserva el resto", () => {
    const a = clampFrameAdjust({ scale: 1.1, offsetY: "arriba", tilt: 12, yaw: 8 });
    expect(a.scale).toBe(1.1);
    expect(a.offsetY).toBe(0);
    expect(a.tilt).toBe(12);
    expect(a.yaw).toBe(8);
  });
});

describe("isDefaultFrameAdjust", () => {
  it("detecta el ajuste neutro", () => {
    expect(isDefaultFrameAdjust(DEFAULT_FRAME_ADJUST)).toBe(true);
    expect(isDefaultFrameAdjust({ scale: 1, rotate: 0, offsetX: 0, offsetY: 0, tilt: 0, yaw: 0 })).toBe(true);
  });

  it("detecta cualquier desviación", () => {
    expect(isDefaultFrameAdjust({ offsetY: 0.05 })).toBe(false);
    expect(isDefaultFrameAdjust({ tilt: -3 })).toBe(false);
    expect(isDefaultFrameAdjust({ yaw: 4 })).toBe(false);
  });
});
