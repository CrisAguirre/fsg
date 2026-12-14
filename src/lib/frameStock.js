// Monturas que el backend puede devolver pero que no se tienen físicamente
// o pertenecen al lote inicial de pruebas (23 monturas por defecto) ya
// deshabilitadas para dar paso al inventario real de la óptica, cuya montura
// n.º 1 es F53 (TG 629 Pasta).
export const FRAMES_WITHOUT_STOCK = new Set([
  "F01", "F02", "F03", "F04", "F05",
  "F09", "F10",
  "F17", "F18", "F19",
  "F25", "F27",
  "F33", "F34", "F35",
  "F41", "F42", "F43", "F44", "F45",
  "F52",
  "F57", "F58", "F59",
]);

/** true si el id de montura se puede mostrar al cliente. */
export function isFrameIdAvailable(id) {
  return !FRAMES_WITHOUT_STOCK.has(String(id ?? "").trim().toUpperCase());
}

/** true si la montura se puede mostrar al cliente. */
export function isFrameAvailable(frame) {
  return !!frame && isFrameIdAvailable(frame.id);
}

/** Copia filtrada del catálogo; conserva el orden original. */
export function filterAvailableFrames(frames) {
  return Array.isArray(frames) ? frames.filter(isFrameAvailable) : [];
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
