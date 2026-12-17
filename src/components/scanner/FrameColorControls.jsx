// Selector de color del armazón para el probador. Usa la paleta de
// `frameStyle.js` y permite un color personalizado; el motor GLB vuelve a teñir
// el marco con `frame.color`.
import { FRAME_COLOR_OPTIONS, frameColorHex } from "../tryon/frameStyle.js";
import "./FrameColorControls.css";

/**
 * @param {{
 *   value?: string,
 *   onChange?: (v: string) => void,
 *   disabled?: boolean,
 * }} props
 */
export default function FrameColorControls({ value = "", onChange, disabled = false }) {
  return (
    <div className="framecolor" role="group" aria-label="Color de la montura">
      <span className="framecolor__label">Color</span>
      <button
        type="button"
        className={`framecolor__swatch framecolor__swatch--auto ${value ? "" : "is-active"}`}
        aria-pressed={!value}
        onClick={() => onChange?.("")}
        title="Color original del catálogo"
        disabled={disabled}
      >
        Auto
      </button>
      {FRAME_COLOR_OPTIONS.map((name) => {
        const active = value === name;
        return (
          <button
            key={name}
            type="button"
            className={`framecolor__swatch ${active ? "is-active" : ""}`}
            style={{ background: frameColorHex(name) }}
            aria-pressed={active}
            aria-label={`Color ${name}`}
            title={name}
            onClick={() => onChange?.(name)}
            disabled={disabled}
          />
        );
      })}
      <input
        type="color"
        className="framecolor__custom"
        value={value && value.startsWith("#") ? value : frameColorHex(value || "Negro")}
        onChange={(e) => onChange?.(e.target.value)}
        aria-label="Color personalizado de la montura"
        title="Color personalizado"
        disabled={disabled}
      />
    </div>
  );
}
