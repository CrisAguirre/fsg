// Catálogo canónico: una montura por cada GLB de `public/glasses/models`.
//
// El backend conserva el inventario histórico (64 referencias), pero la app
// solo muestra y recomienda las 24 monturas que tienen modelo 3D propio. El
// mapeo es explícito para garantizar que cada GLB aparezca exactamente una vez
// y que ningún frame de otras fuentes se cuele en catálogo, escáner o informe.
import { STOCK_PREVIEWS_BASE } from "./stockCatalog.js";

export const CANONICAL_MODEL_BY_FRAME = Object.freeze({
  // Rectangular (5 modelos)
  F01: "rectangular",
  F02: "rectangular-metal",
  F03: "rectangular-cam",
  F04: "rectangular-cam2",
  F05: "rectangular-safety",
  // Cuadrado (2)
  F09: "cuadrado",
  F10: "cuadrado-black",
  // Redondo (3): John Lennon usa el modelo redondo completo; el pequeño queda
  // en una ficha secundaria.
  F17: "redondo-black",
  F18: "redondo-small",
  F19: "redondo",
  // Oval (1)
  F25: "oval-specs",
  // Aviador (3)
  F33: "aviador",
  F34: "aviador-red",
  F35: "aviador-orange",
  // Wayfarer (5): el ícono usa el modelo wayfarer real; el slim queda con el
  // marco de varilla fina.
  F41: "wayfarer-plastic",
  F42: "wayfarer-moscot",
  F43: "wayfarer-orange",
  F44: "wayfarer",
  F45: "wayfarer-rims",
  // Cat-Eye (2)
  F52: "cat-eye-metal-rose",
  F53: "tg-629-pasta",
  // Rimless (3)
  F57: "rimless",
  F58: "rimless-gold",
  F59: "rimless-titanium",
});

export const CANONICAL_FRAME_IDS = Object.freeze(
  Object.keys(CANONICAL_MODEL_BY_FRAME),
);

const CANONICAL_ID_SET = new Set(CANONICAL_FRAME_IDS);

const CANONICAL_OVERRIDES_BY_FRAME = Object.freeze({
  F53: {
    nombre: "TG 629 Pasta",
    referencia: "TG 629 Pasta",
    material: "acetato",
    color: "cristal",
  },
});

/** true si la montura pertenece a las 22 con GLB propio. */
export function isCanonicalFrameId(id) {
  return CANONICAL_ID_SET.has(String(id ?? "").trim().toUpperCase());
}

/**
 * Filtra y ordena el catálogo a las monturas canónicas oficiales (24 GLB) y
 * conserva las monturas del stock GPV (`stock: true`, con su propio `modelo`
 * slug servido desde R2). Las monturas ajenas sin flag de stock se descartan;
 * nunca se inventa una equivalencia con otro GLB.
 * @param {Array<Record<string, any>>} frames
 */
export function canonicalizeFrames(frames) {
  if (!Array.isArray(frames)) return [];
  const byId = new Map(frames.map((frame) => [String(frame?.id || "").toUpperCase(), frame]));
  const official = CANONICAL_FRAME_IDS.flatMap((id) => {
    const frame = byId.get(id);
    if (!frame) return [];
    const model = CANONICAL_MODEL_BY_FRAME[id];
    // La foto de producto se sustituye por un render del GLB real para que
    // catálogo, paso 2, probador e informe muestren exactamente esa montura.
    const preview = `/frames/previews/${model}.jpg?v=2026-12-09-white`;
    const override = CANONICAL_OVERRIDES_BY_FRAME[id];
    return [{
      ...frame,
      ...(override || {}),
      modelo: model,
      preview_url: preview,
      imagen_url: preview,
    }];
  });
  const seen = new Set();
  const stock = [];
  for (const frame of frames) {
    if (!frame || frame.stock !== true) continue;
    const id = String(frame.id || "").trim();
    const upper = id.toUpperCase();
    if (!id || CANONICAL_ID_SET.has(upper) || seen.has(upper)) continue;
    seen.add(upper);
    const model = String(frame.modelo || id);
    const preview = frame.imagen_url || `${STOCK_PREVIEWS_BASE}/${model}.jpg`;
    stock.push({
      ...frame,
      stock: true,
      modelo: model,
      preview_url: preview,
      imagen_url: preview,
    });
  }
  return [...official, ...stock];
}

/** Recomendaciones limitadas a las 22 monturas canónicas. */
export function filterCanonicalRecs(recs) {
  return Array.isArray(recs)
    ? recs.filter((rec) => rec && isCanonicalFrameId(rec.frame_id))
    : [];
}
