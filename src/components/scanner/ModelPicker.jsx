// Selector del modelo 3D del probador. Lista todos los GLB declarados en
// `manifest.models`, agrupados por forma. "Automático" deja que cada montura
// use el modelo que le asigna `glbModels.pickModelForFrame`.
import { useEffect, useMemo, useState } from "react";
import {
  FRAME_SHAPES,
  FRAME_SHAPE_LABEL,
  listModels,
  loadGlbManifest,
} from "../../lib/glbModels.js";

/**
 * @param {{
 *   value: string,
 *   forma?: string,
 *   onChange: (model: {id: string, forma: string, [key: string]: unknown} | null) => void,
 * }} props
 */
export default function ModelPicker({ value = "", forma = "", onChange }) {
  const [models, setModels] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadGlbManifest()
      .then((manifest) => {
        if (alive) setModels(listModels(manifest));
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const groups = useMemo(() => {
    const byShape = new Map();
    for (const model of models) {
      if (!byShape.has(model.forma)) byShape.set(model.forma, []);
      byShape.get(model.forma).push(model);
    }
    const order = [forma, ...FRAME_SHAPES.filter((s) => s !== forma)].filter(Boolean);
    return order
      .filter((shape) => byShape.has(shape))
      .map((shape) => ({
        shape,
        label: FRAME_SHAPE_LABEL[shape] || shape,
        models: byShape.get(shape),
      }));
  }, [models, forma]);

  if (failed) return null;

  const handleChange = (event) => {
    const id = event.target.value;
    onChange(models.find((m) => m.id === id) || null);
  };

  return (
    <label className="scanner__live-select tryon__model">
      Modelo 3D
      <select
        value={value}
        onChange={handleChange}
        className="scanner__select"
        aria-label="Modelo 3D de la montura"
        disabled={models.length === 0}
      >
        <option value="">
          {models.length === 0 ? "Cargando modelos…" : "Automático (según la montura)"}
        </option>
        {groups.map((group) => (
          <optgroup key={group.shape} label={group.label}>
            {group.models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.title || model.id}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
