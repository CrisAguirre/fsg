// Calibración de métricas para selfies cercanos (efecto gran angular en móvil)
// y piso de recomendaciones para evitar que un rostro real quede limitado a
// 1 sola montura por distorsión de perspectiva en el ancho temporal.

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round1 = (v) => Math.round(v * 10) / 10;

/**
 * Compensa el sub-cálculo del ancho temporal en selfies muy cercanos, donde la
 * cámara gran angular achica las sienes (234/454) respecto al puente nasal.
 * @template {import("../types").TryMetrics | null | undefined} T
 * @param {T} metrics
 * @returns {T}
 */
export function calibrateSelfieMetrics(metrics) {
  if (!metrics || metrics.face_detected === false) return metrics;
  const rawTemp = Number(metrics.temporal_est);
  if (!Number.isFinite(rawTemp) || rawTemp <= 0) return metrics;

  let temporal = rawTemp;
  let ipd = Number(metrics.ipd_mm_est);
  if (!Number.isFinite(ipd) || ipd <= 0) ipd = 63;

  // En rostro adulto real, `temporal_est <= 129 mm` suele deberse a perspectiva
  // de selfie cercano colapsando contra el mínimo de 122 mm del backend.
  if (rawTemp < 130) {
    temporal = round1(clamp(rawTemp * 1.1, 133, 137.5));
    ipd = round1(clamp(63 * (temporal / 138), 60.5, 65.5));
  } else if (rawTemp > 152) {
    temporal = round1(clamp(rawTemp * 0.96, 146, 150));
    ipd = round1(clamp(63 * (temporal / 138), 64.5, 68.5));
  }

  if (temporal === rawTemp && ipd === metrics.ipd_mm_est) return metrics;
  return {
    ...metrics,
    temporal_est: temporal,
    ipd_mm_est: ipd,
  };
}

/**
 * Selecciona recomendaciones compatibles para el probador (>= `minScore`),
 * garantizando al menos `minCount` opciones cuando existan candidatos viables
 * (>= 58 %) para no bloquear la experiencia en 1 sola montura.
 * @template {{ frame_id: string, score: number, verdict?: string }} R
 * @param {Array<R>} recs
 * @param {Array<{id: string}>} frames
 * @param {number} [minScore]
 * @param {number} [minCount]
 * @returns {Array<R>}
 */
export function selectCompatibleRecs(recs, frames, minScore = 70, minCount = 4) {
  const frameIds = new Set((frames ?? []).map((f) => f.id));
  const eligible = (recs ?? []).filter((rec) => frameIds.has(rec?.frame_id));
  const primary = eligible.filter((rec) => Number(rec.score) >= minScore);
  if (primary.length >= minCount || eligible.length === 0) return primary;

  const chosen = new Set(primary.map((r) => r.frame_id));
  const extras = eligible
    .filter((rec) => !chosen.has(rec.frame_id) && Number(rec.score) >= 58)
    .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0))
    .slice(0, Math.max(0, minCount - primary.length));
  return [...primary, ...extras];
}
