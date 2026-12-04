// Ajuste manual del armazón sobre el rostro. Fuente única de límites y
// conversiones para Frame3D, el probador de foto y los sliders de la UI:
//   - scale:   tamaño (1 = automático).
//   - rotate:  giro en el plano de la cara (roll), grados.
//   - offsetX: desplazamiento lateral, fracción de IPD (+ = derecha en pantalla).
//   - offsetY: desplazamiento vertical, fracción de IPD (+ = arriba).
//   - tilt:    cabeceo (pitch): + inclina la parte superior hacia el usuario.
//   - yaw:     orientación (yaw): + gira los lentes hacia la derecha de la pantalla.
export const FRAME_ADJUST_LIMITS = Object.freeze({
  scale: Object.freeze([0.75, 1.3]),
  rotate: Object.freeze([-15, 15]),
  offsetX: Object.freeze([-0.25, 0.25]),
  offsetY: Object.freeze([-0.25, 0.25]),
  tilt: Object.freeze([-25, 25]),
  yaw: Object.freeze([-30, 30]),
});

export const DEFAULT_FRAME_ADJUST = Object.freeze({
  scale: 1,
  rotate: 0,
  offsetX: 0,
  offsetY: 0,
  tilt: 0,
  yaw: 0,
});

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const KEYS = ["scale", "rotate", "offsetX", "offsetY", "tilt", "yaw"];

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
