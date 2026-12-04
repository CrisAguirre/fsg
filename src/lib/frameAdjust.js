// Ajuste manual del armazón sobre el rostro. Fuente única de límites y
// conversiones para los tres motores (Frame3D, GlassesOverlay y PhotoTryOn) y
// para los sliders de la UI:
//   - scale:   tamaño (1 = automático).
//   - rotate:  giro en el plano de la cara (roll), grados.
//   - offsetX: desplazamiento lateral, fracción de IPD (+ = derecha en pantalla).
//   - offsetY: desplazamiento vertical, fracción de IPD (+ = arriba).
//   - tilt:    cabeceo (pitch): + inclina la parte superior hacia el usuario.
export const FRAME_ADJUST_LIMITS = Object.freeze({
  scale: Object.freeze([0.75, 1.3]),
  rotate: Object.freeze([-15, 15]),
  offsetX: Object.freeze([-0.25, 0.25]),
  offsetY: Object.freeze([-0.25, 0.25]),
  tilt: Object.freeze([-25, 25]),
});

export const DEFAULT_FRAME_ADJUST = Object.freeze({
  scale: 1,
  rotate: 0,
  offsetX: 0,
  offsetY: 0,
  tilt: 0,
});

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const KEYS = ["scale", "rotate", "offsetX", "offsetY", "tilt"];

/** Normaliza y acota un ajuste manual; los valores inválidos caen al default. */
export function clampFrameAdjust(adjust = {}) {
  /** @type {Record<string, number>} */
  const out = { ...DEFAULT_FRAME_ADJUST };
  for (const key of KEYS) {
    const value = Number(adjust[key]);
    if (Number.isFinite(value)) {
      const [lo, hi] = FRAME_ADJUST_LIMITS[key];
      out[key] = clamp(value, lo, hi);
    }
  }
  return out;
}

/** true si el ajuste equivale al automático (para mostrar/ocultar Restablecer). */
export function isDefaultFrameAdjust(adjust = {}) {
  const a = clampFrameAdjust(adjust);
  return KEYS.every((key) => Math.abs(a[key] - DEFAULT_FRAME_ADJUST[key]) < 1e-6);
}

/**
 * Desplazamiento en píxeles del canvas. `offsetX`/`offsetY` son fracciones de
 * IPD. La Y del canvas crece hacia abajo, así que el signo se invierte aquí:
 * +offsetY (arriba) devuelve una Y negativa.
 */
export function frameOffsetPx(offsetX, offsetY, ipdPx) {
  const ipd = Number(ipdPx) > 0 ? Number(ipdPx) : 0;
  const x = Number.isFinite(Number(offsetX)) ? Number(offsetX) : 0;
  const y = Number.isFinite(Number(offsetY)) ? Number(offsetY) : 0;
  const [lo, hi] = FRAME_ADJUST_LIMITS.offsetX;
  const [loY, hiY] = FRAME_ADJUST_LIMITS.offsetY;
  return {
    x: clamp(x, lo, hi) * ipd,
    y: -clamp(y, loY, hiY) * ipd,
  };
}

/**
 * Acortamiento vertical al cabecear. En un plano girado sobre el eje
 * transversal la proyección ortográfica se reduce a cos(tilt); se pone un piso
 * para que el respaldo 2D no colapse.
 */
export function tiltSquash(tiltDeg) {
  const value = Number(tiltDeg);
  const [lo, hi] = FRAME_ADJUST_LIMITS.tilt;
  const deg = Number.isFinite(value) ? clamp(value, lo, hi) : 0;
  return clamp(Math.cos((deg * Math.PI) / 180), 0.6, 1);
}
