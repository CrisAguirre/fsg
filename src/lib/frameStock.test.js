import { describe, expect, it } from "vitest";
import {
  FRAMES_WITHOUT_STOCK,
  filterAvailableFrames,
  filterAvailableRecs,
  filterRecsForFrames,
  isFrameAvailable,
  isFrameIdAvailable,
} from "./frameStock.js";

describe("frameStock", () => {
  it("oculta la montura sin stock físico", () => {
    expect(FRAMES_WITHOUT_STOCK.has("F27")).toBe(true);
    expect(isFrameIdAvailable("F27")).toBe(false);
    expect(isFrameIdAvailable("f27")).toBe(false);
    expect(isFrameIdAvailable("F01")).toBe(true);
    expect(isFrameIdAvailable(null)).toBe(true);
  });

  it("filtra el catálogo sin mutar la lista original", () => {
    const frames = [{ id: "F01" }, { id: "F27" }, { id: "F02" }];
    const out = filterAvailableFrames(frames);
    expect(out.map((f) => f.id)).toEqual(["F01", "F02"]);
    expect(frames).toHaveLength(3);
    expect(isFrameAvailable(null)).toBe(false);
    expect(isFrameAvailable({ id: "F27" })).toBe(false);
  });

  it("filtra las recomendaciones por frame_id", () => {
    const recs = [
      { frame_id: "F27", score: 99 },
      { frame_id: "F01", score: 90 },
      null,
    ];
    expect(filterAvailableRecs(recs).map((r) => r.frame_id)).toEqual(["F01"]);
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
});
