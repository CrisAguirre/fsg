import { describe, expect, it } from "vitest";
import { calibrateSelfieMetrics, selectCompatibleRecs } from "./selfieCalibration.js";

describe("calibrateSelfieMetrics", () => {
  it("compensa selfies cercanos con temporal_est colapsado en 122 mm", () => {
    const raw = {
      face_detected: true,
      face_shape: "oval",
      symmetry_index: 95.9,
      ratios: { largo_ancho: 1.33, frente_pomulo: 0.83, mandibula_frente: 0.99 },
      temporal_est: 122,
      ipd_mm_est: 58,
    };
    const cal = calibrateSelfieMetrics(raw);
    expect(cal.temporal_est).toBe(134.2);
    expect(cal.ipd_mm_est).toBe(61.3);
    expect(cal.face_shape).toBe("oval");
  });

  it("no modifica métricas dentro del rango normal (130-152 mm)", () => {
    const normal = { face_detected: true, temporal_est: 136.4, ipd_mm_est: 62.3 };
    expect(calibrateSelfieMetrics(normal)).toBe(normal);
  });

  it("suaviza valores extremos > 152 mm", () => {
    const wide = { face_detected: true, temporal_est: 156, ipd_mm_est: 71 };
    const cal = calibrateSelfieMetrics(wide);
    expect(cal.temporal_est).toBe(149.8);
    expect(cal.ipd_mm_est).toBe(68.4);
  });
});

describe("selectCompatibleRecs", () => {
  const frames = [{ id: "F01" }, { id: "F02" }, { id: "F03" }, { id: "F04" }, { id: "F05" }];

  it("mantiene las que superan 70 % cuando ya hay suficientes", () => {
    const recs = [
      { frame_id: "F01", score: 92 },
      { frame_id: "F02", score: 85 },
      { frame_id: "F03", score: 78 },
      { frame_id: "F04", score: 71 },
      { frame_id: "F05", score: 62 },
    ];
    expect(selectCompatibleRecs(recs, frames, 70, 4).map((r) => r.frame_id)).toEqual([
      "F01",
      "F02",
      "F03",
      "F04",
    ]);
  });

  it("completa hasta 4 opciones (>= 58 %) si solo 1 pasó de 70 %", () => {
    const recs = [
      { frame_id: "F01", score: 72 },
      { frame_id: "F02", score: 66 },
      { frame_id: "F03", score: 61 },
      { frame_id: "F04", score: 59 },
      { frame_id: "F05", score: 45 },
    ];
    expect(selectCompatibleRecs(recs, frames, 70, 4).map((r) => r.frame_id)).toEqual([
      "F01",
      "F02",
      "F03",
      "F04",
    ]);
  });
});
