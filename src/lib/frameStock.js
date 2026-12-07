// Monturas que el backend puede devolver pero que no se tienen físicamente.
// Se ocultan en el catálogo, el probador, las recomendaciones y el informe; el
// backend sigue siendo la fuente del catálogo.
//
// F27 = Oval Clásico Metal (sin stock físico en la óptica).
export const FRAMES_WITHOUT_STOCK = new Set(["F27"]);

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
