// Controles manuales de Tamaño y Girar para ajustar la montura sobre la foto.
// El ajuste automático (IPD, pose, inclinación) se conserva; esto suma encima.
export default function FrameAdjust({ scale = 1, onScale, rotate = 0, onRotate }) {
  return (
    <div className="frameadjust" role="group" aria-label="Ajuste manual de la montura">
      <label className="frameadjust__ctl" title="Escala de la montura">
        <span>Tamaño</span>
        <input
          type="range"
          min="0.75"
          max="1.3"
          step="0.01"
          value={scale}
          onChange={(e) => onScale?.(Number(e.target.value))}
          aria-label="Tamaño de la montura"
        />
        <b>{Math.round(scale * 100)}%</b>
      </label>
      <label className="frameadjust__ctl" title="Rotación en el plano de la montura">
        <span>Girar</span>
        <input
          type="range"
          min="-15"
          max="15"
          step="1"
          value={rotate}
          onChange={(e) => onRotate?.(Number(e.target.value))}
          aria-label="Girar la montura"
        />
        <b>{rotate > 0 ? `+${rotate}°` : `${rotate}°`}</b>
      </label>
    </div>
  );
}
