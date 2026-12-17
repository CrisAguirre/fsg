// Barra HUD flotante sobrepuesta en la imagen del montaje o en la cámara en
// tiempo real (Pasos 4, 5 y 6). Permite desplegar u ocultar los controles de
// Color de montura, Color/Opacidad de lente y Ajuste 3D sin hacer scroll,
// dejando siempre despejada la zona del rostro y las gafas.
import { useEffect, useId, useRef, useState } from "react";
import { isDefaultFrameAdjust } from "../../lib/frameAdjust.js";
import { frameColorSwatch } from "../tryon/frameStyle.js";
import { mixLensColor, normalizeLensStyle } from "../tryon/lensStyle.js";
import FrameAdjust from "./FrameAdjust.jsx";
import FrameColorControls from "./FrameColorControls.jsx";
import LensControls from "./LensControls.jsx";
import "./TryOnControlsOverlay.css";

const PANEL_TITLE = {
  color: "Color de montura",
  lente: "Color y opacidad del lente",
  ajuste: "Ajuste 3D de la montura",
};

/**
 * @param {{
 *   frameColor?: string,
 *   onFrameColor?: (v: string) => void,
 *   catalogColors?: string[],
 *   lensStyle?: import("../../types").LensStyle,
 *   tryLens?: string,
 *   onLensStyle?: (next: import("../../types").LensStyle) => void,
 *   scale?: number, onScale?: (v: number) => void,
 *   rotate?: number, onRotate?: (v: number) => void,
 *   offsetX?: number, onOffsetX?: (v: number) => void,
 *   offsetY?: number, onOffsetY?: (v: number) => void,
 *   tilt?: number, onTilt?: (v: number) => void,
 *   yaw?: number, onYaw?: (v: number) => void,
 *   transparency?: number, onTransparency?: (v: number) => void,
 *   onResetAdjust?: () => void,
 *   disabled?: boolean,
 *   showTryToggle?: boolean,
 *   tryOn?: boolean,
 *   onTryOn?: (v: boolean) => void,
 * }} props
 */
export default function TryOnControlsOverlay({
  frameColor = "",
  onFrameColor,
  catalogColors = [],
  lensStyle,
  tryLens = "monofocal",
  onLensStyle,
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
  yaw = 0,
  onYaw,
  transparency = 0,
  onTransparency,
  onResetAdjust,
  disabled = false,
  showTryToggle = false,
  tryOn = true,
  onTryOn,
}) {
  /** @type {[null | "color" | "lente" | "ajuste", Function]} */
  const [openTab, setOpenTab] = useState(null);
  const [compactStage, setCompactStage] = useState(false);
  const rootRef = useRef(null);
  const id = useId();

  // En móvil con fotos horizontales bajas (< 320 px), el panel abierto se
  // despliega justo debajo de la foto para no tapar el rostro; medimos
  // `.scanner__zoomwrap` (aislado del HUD) para evitar bucles de redimensión y
  // nunca alterar el alto de `.scanner__camwrap` (donde los canvas calcan <video>).
  useEffect(() => {
    const parent = rootRef.current?.parentElement;
    const stage = parent?.querySelector(":scope > .scanner__zoomwrap");
    if (!stage || typeof ResizeObserver === "undefined") {
      setCompactStage(false);
      return undefined;
    }
    const update = () => {
      const rect = stage.getBoundingClientRect();
      setCompactStage(rect.height > 0 && rect.height < 320);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!openTab) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpenTab(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [openTab]);

  const toggle = (tab) => {
    setOpenTab((current) => (current === tab ? null : tab));
  };

  const lens = normalizeLensStyle(lensStyle, tryLens);
  const lensPreview = mixLensColor(lens.color, Math.max(0.28, lens.intensity));
  const activeFrameSwatch = frameColor
    ? frameColorSwatch(frameColor)
    : Array.isArray(catalogColors) && catalogColors.length > 0
      ? frameColorSwatch(catalogColors[0])
      : "linear-gradient(135deg, #cbd5e1 0%, #475569 100%)";
  const adjusted =
    !isDefaultFrameAdjust({ scale, rotate, offsetX, offsetY, tilt, yaw }) ||
    transparency !== 0;

  return (
    <div
      ref={rootRef}
      className={`tryon-hud${openTab ? " tryon-hud--open" : ""}${compactStage ? " tryon-hud--compact" : ""}`}
      role="region"
      aria-label="Controles en tiempo real de montura y lente"
    >
      {openTab && (
        <div
          id={`${id}-drawer`}
          className={`tryon-hud__drawer tryon-hud__drawer--${openTab}`}
        >
          <div className="tryon-hud__head">
            <span className="tryon-hud__title">{PANEL_TITLE[openTab]}</span>
            <button
              type="button"
              className="tryon-hud__close"
              onClick={() => setOpenTab(null)}
              aria-label="Ocultar controles"
              title="Ocultar controles (Escape)"
            >
              ✕
            </button>
          </div>
          <div className="tryon-hud__body">
            {openTab === "color" && (
              <FrameColorControls
                value={frameColor}
                onChange={onFrameColor}
                catalogColors={catalogColors}
                disabled={disabled}
              />
            )}
            {openTab === "lente" && (
              <LensControls
                lensStyle={lensStyle}
                tint={tryLens}
                onChange={onLensStyle}
                disabled={disabled}
                inline
              />
            )}
            {openTab === "ajuste" && (
              <FrameAdjust
                scale={scale}
                onScale={onScale}
                rotate={rotate}
                onRotate={onRotate}
                offsetX={offsetX}
                onOffsetX={onOffsetX}
                offsetY={offsetY}
                onOffsetY={onOffsetY}
                tilt={tilt}
                onTilt={onTilt}
                yaw={yaw}
                onYaw={onYaw}
                transparency={transparency}
                onTransparency={onTransparency}
                onReset={onResetAdjust}
              />
            )}
          </div>
        </div>
      )}

      <div className="tryon-hud__dock" role="toolbar" aria-label="Mostrar u ocultar controles">
        <button
          type="button"
          className={`tryon-hud__pill${openTab === "color" ? " is-active" : ""}`}
          aria-expanded={openTab === "color"}
          aria-controls={`${id}-drawer`}
          onClick={() => toggle("color")}
          title="Desplegar u ocultar color de la montura"
        >
          <span
            className="tryon-hud__dot"
            style={{ background: activeFrameSwatch }}
            aria-hidden="true"
          />
          <span>Montura</span>
          <span className="tryon-hud__chev" aria-hidden="true">
            {openTab === "color" ? "▾" : "▴"}
          </span>
        </button>

        <button
          type="button"
          className={`tryon-hud__pill${openTab === "lente" ? " is-active" : ""}`}
          aria-expanded={openTab === "lente"}
          aria-controls={`${id}-drawer`}
          onClick={() => toggle("lente")}
          title="Desplegar u ocultar color y opacidad del lente"
        >
          <span
            className="tryon-hud__dot"
            style={{ background: lensPreview, opacity: 0.45 + lens.opacity * 0.55 }}
            aria-hidden="true"
          />
          <span>Lente</span>
          <span className="tryon-hud__chev" aria-hidden="true">
            {openTab === "lente" ? "▾" : "▴"}
          </span>
        </button>

        <button
          type="button"
          className={`tryon-hud__pill${openTab === "ajuste" ? " is-active" : ""}`}
          aria-expanded={openTab === "ajuste"}
          aria-controls={`${id}-drawer`}
          onClick={() => toggle("ajuste")}
          title="Desplegar u ocultar ajuste de posición, tamaño e inclinación"
        >
          <span className="tryon-hud__icon" aria-hidden="true">sliders</span>
          <span>Ajuste</span>
          {adjusted && <span className="tryon-hud__badge" aria-label="Ajustado" />}
          <span className="tryon-hud__chev" aria-hidden="true">
            {openTab === "ajuste" ? "▾" : "▴"}
          </span>
        </button>

        {showTryToggle && onTryOn && (
          <button
            type="button"
            className={`tryon-hud__pill tryon-hud__pill--eye${tryOn ? " is-on" : ""}`}
            aria-pressed={tryOn}
            onClick={() => onTryOn(!tryOn)}
            title={tryOn ? "Ocultar referencia 3D en cámara" : "Mostrar referencia 3D en cámara"}
          >
            <span>{tryOn ? "3D ON" : "3D OFF"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
