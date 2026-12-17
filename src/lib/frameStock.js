// Los 23 modelos iniciales de demostración anteriores a F53 (TG 629 Pasta).
// Se excluyen de las recomendaciones comerciales del escáner, pero permanecen
// visibles en el catálogo bajo el filtro dedicado «Demo».
export const DEMO_FRAME_IDS = new Set([
  "F01", "F02", "F03", "F04", "F05",
  "F09", "F10",
  "F17", "F18", "F19",
  "F25",
  "F33", "F34", "F35",
  "F41", "F42", "F43", "F44", "F45",
  "F52",
  "F57", "F58", "F59",
]);

// Monturas que el backend puede devolver pero que no se tienen físicamente
// o pertenecen al lote inicial de pruebas (23 monturas Demo) excluidas de
// las recomendaciones comerciales, cuya montura n.º 1 es F53 (TG 629 Pasta).
export const FRAMES_WITHOUT_STOCK = new Set([
  ...DEMO_FRAME_IDS,
  "F27",
]);

/** true si el id pertenece a los 23 modelos Demo iniciales. */
export function isDemoFrameId(id) {
  return DEMO_FRAME_IDS.has(String(id ?? "").trim().toUpperCase());
}

/** true si la montura pertenece al lote Demo (23 modelos iniciales). */
export function isDemoFrame(frame) {
  return !!frame && (frame.demo === true || isDemoFrameId(frame.id));
}

/** true si el id de montura se puede mostrar en el inventario comercial. */
export function isFrameIdAvailable(id) {
  return !FRAMES_WITHOUT_STOCK.has(String(id ?? "").trim().toUpperCase());
}

/** true si la montura se puede mostrar en el inventario comercial. */
export function isFrameAvailable(frame) {
  return !!frame && isFrameIdAvailable(frame.id);
}

/** Copia filtrada del catálogo comercial; conserva el orden original. */
export function filterAvailableFrames(frames) {
  return Array.isArray(frames) ? frames.filter(isFrameAvailable) : [];
}

/**
 * Copia filtrada para `/catalogo`: conserva el inventario comercial real y
 * restablece los 23 modelos iniciales etiquetados con `demo: true` para el
 * filtro «Demo» (sigue ocultando referencias sin stock ni GLB como F27).
 */
export function filterCatalogAvailableFrames(frames) {
  if (!Array.isArray(frames)) return [];
  const out = [];
  for (const frame of frames) {
    if (!frame) continue;
    if (isFrameAvailable(frame)) {
      out.push(frame);
    } else if (isDemoFrameId(frame.id)) {
      out.push({ ...frame, demo: true });
    }
  }
  return out;
}

/** Copia filtrada de las recomendaciones (`POST /recommend`). */
export function filterAvailableRecs(recs) {
  return Array.isArray(recs)
    ? recs.filter((rec) => rec && isFrameIdAvailable(rec.frame_id))
    : [];
}

/** Recomendaciones que tienen una montura válida en el catálogo enriquecido. */
export function filterRecsForFrames(recs, frames) {
  const ids = new Set((Array.isArray(frames) ? frames : []).map((frame) => frame.id));
  return Array.isArray(recs) ? recs.filter((rec) => rec && ids.has(rec.frame_id)) : [];
}
