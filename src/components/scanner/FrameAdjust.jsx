// Controles manuales de ajuste de la montura sobre la foto o la cámara:
// Tamaño, Altura, Lados, Girar (en el plano) e Inclinación (cabeceo
// frontal/atrás). El ajuste automático (IPD, pose) se conserva; esto suma
// encima. Los límites viven en `lib/frameAdjust.js` (fuente única con los
// motores 2D/3D).
import {
  FRAME_ADJUST_LIMITS,
  isDefaultFrameAdjust,
} from "../../lib/frameAdjust.js";

const signedPct = (v) => `${v > 0 ? "+" : ""}${Math.round(v * 100)} %`;
const signedDeg = (v) => `${v > 0 ? "+" : ""}${Math.round(v)}°`;

/**
 * @param {{
 *   scale?: number, onScale?: (v: number) => void,
 *   rotate?: number, onRotate?: (v: number) => void,
 *   offsetX?: number, onOffsetX?: (v: number) => void,
 *   offsetY?: number, onOffsetY?: (v: number) => void,
 *   tilt?: number, onTilt?: (v: number) => void,
 *   onReset?: () => void,
 * }} props
 */
export default function FrameAdjust({
  scale = 1,
  onScale,
  rotate = 0,
  onRotate,
  offsetX = 0,
  onOffsetX,
  offsetY = 0,
  onOffsetY,
  tilt = 0,
  onTilt,
  onReset,
}) {
  const adjusted = !isDefaultFrameAdjust({ scale, rotate, offsetX, offsetY, tilt });
  return (
    <div className="frameadjust" role="group" aria-label="Ajuste manual de la montura">
      <label className="frameadjust__ctl" title="Escala de la montura">
        <span>Tamaño</span>
        <input
          type="range"
          min={FRAME_ADJUST_LIMITS.scale[0]}
          max={FRAME_ADJUST_LIMITS.scale[1]}
          step="0.01"
          value={scale}
          onChange={(e) => onScale?.(Number(e.target.value))}
          aria-label="Tamaño de la montura"
        />
        <b>{Math.round(scale * 100)}%</b>
      </label>
      <label
        className="frameadjust__ctl"
        title="Altura respecto al rostro (porcentaje de la distancia interpupilar)"
      >
        <span>Altura</span>
        <input
          type="range"
          min={FRAME_ADJUST_LIMITS.offsetY[0]}
          max={FRAME_ADJUST_LIMITS.offsetY[1]}
          step="0.01"
          value={offsetY}
          onChange={(e) => onOffsetY?.(Number(e.target.value))}
          aria-label="Altura de la montura respecto al rostro"
        />
        <b>{signedPct(offsetY)}</b>
      </label>
      <label
        className="frameadjust__ctl"
        title="Desplazamiento lateral respecto al rostro (porcentaje de la distancia interpupilar)"
      >
        <span>Lados</span>
        <input
          type="range"
          min={FRAME_ADJUST_LIMITS.offsetX[0]}
          max={FRAME_ADJUST_LIMITS.offsetX[1]}
          step="0.01"
          value={offsetX}
          onChange={(e) => onOffsetX?.(Number(e.target.value))}
          aria-label="Desplazamiento lateral de la montura"
        />
        <b>{signedPct(offsetX)}</b>
      </label>
      <label className="frameadjust__ctl" title="Rotación en el plano de la montura (giro lateral)">
        <span>Girar</span>
        <input
          type="range"
          min={FRAME_ADJUST_LIMITS.rotate[0]}
          max={FRAME_ADJUST_LIMITS.rotate[1]}
          step="1"
          value={rotate}
          onChange={(e) => onRotate?.(Number(e.target.value))}
          aria-label="Girar la montura en el plano"
        />
        <b>{signedDeg(rotate)}</b>
      </label>
      <label
        className="frameadjust__ctl"
        title="Cabeceo: inclina la parte superior de la montura hacia ti (+) o hacia atrás (−)"
      >
        <span>Inclinación</span>
        <input
          type="range"
          min={FRAME_ADJUST_LIMITS.tilt[0]}
          max={FRAME_ADJUST_LIMITS.tilt[1]}
          step="1"
          value={tilt}
          onChange={(e) => onTilt?.(Number(e.target.value))}
          aria-label="Inclinación frontal y hacia atrás de la montura"
        />
        <b>{signedDeg(tilt)}</b>
      </label>
      {onReset && adjusted && (
        <button
          type="button"
          className="btn btn--glass btn--sm frameadjust__reset"
          onClick={onReset}
          title="Volver al ajuste automático"
        >
          ↺ Restablecer
        </button>
      )}
    </div>
  );
}
