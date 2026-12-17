// Selector de color del armazón para el catálogo 3D y el probador virtual.
// Cuando la montura trae variaciones reales del inventario del cliente
// (`catalogColors`), las muestra en una sección propia aparte de la paleta
// libre de colores.
import {
  FRAME_COLOR_OPTIONS,
  frameColorHex,
  frameColorSwatch,
  normalizeCatalogColors,
} from "../tryon/frameStyle.js";
import "./FrameColorControls.css";

/**
 * @param {{
 *   value?: string,
 *   onChange?: (v: string) => void,
 *   catalogColors?: string[],
 *   disabled?: boolean,
 * }} props
 */
export default function FrameColorControls({
  value = "",
  onChange,
  catalogColors = [],
  disabled = false,
}) {
  const realColors = normalizeCatalogColors(catalogColors);
  const hasCatalog = realColors.length > 0;

  return (
    <div className="framecolor" role="group" aria-label="Color de la montura">
      {hasCatalog && (
        <div
          className="framecolor__section framecolor__section--catalog"
          role="group"
          aria-label="Colores del catálogo"
        >
          <div className="framecolor__head">
            <span className="framecolor__label">Colores del catálogo</span>
            <span className="framecolor__count">{realColors.length}</span>
          </div>
          <div className="framecolor__catalog-list">
            {realColors.map((name, index) => {
              const isPrimary = index === 0;
              const active = value === name || (!value && isPrimary);
              return (
                <button
                  key={name}
                  type="button"
                  className={`framecolor__chip ${active ? "is-active" : ""}`}
                  aria-pressed={active}
                  title={
                    isPrimary
                      ? `${name} (color principal del catálogo)`
                      : `Variante del catálogo: ${name}`
                  }
                  onClick={() => onChange?.(isPrimary ? "" : name)}
                  disabled={disabled}
                >
                  <span
                    className="framecolor__chip-dot"
                    style={{ background: frameColorSwatch(name) }}
                    aria-hidden="true"
                  />
                  <span className="framecolor__chip-name">{name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div
        className="framecolor__section framecolor__section--free"
        role="group"
        aria-label={hasCatalog ? "Otros colores" : "Paleta de colores"}
      >
        <span className="framecolor__label">
          {hasCatalog ? "Otros colores" : "Color"}
        </span>
        <div className="framecolor__palette">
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
                style={{ background: frameColorSwatch(name) }}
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
      </div>
    </div>
  );
}
