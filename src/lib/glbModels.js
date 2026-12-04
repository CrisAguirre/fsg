// Catálogo ligero de modelos 3D (sin Three.js).
//
// El manifest (`/glasses/manifest.json`) declara:
//   - una entrada por forma (modelo por defecto del probador), y
//   - `models`: todos los modelos disponibles, cada uno con su `forma`.
//
// Scanner enriquece cada montura con `modelo` (id del GLB a usar) para que el
// catálogo y el informe roten entre todos los modelos de la misma forma. El
// selector del probador permite forzar cualquiera de ellos. Sin dependencias
// de Three.js para poder importarse desde el bundle principal.

export const MANIFEST_URL = "/glasses/manifest.json";

export const FRAME_SHAPES = [
  "rectangular",
  "cuadrado",
  "redondo",
  "oval",
  "aviador",
  "wayfarer",
  "cat-eye",
  "rimless",
];

export const FRAME_SHAPE_LABEL = {
  rectangular: "Rectangular",
  cuadrado: "Cuadrado",
  redondo: "Redondo",
  oval: "Oval",
  aviador: "Aviador",
  wayfarer: "Wayfarer",
  "cat-eye": "Cat-eye",
  rimless: "Rimless",
};

let manifestPromise = null;

/**
 * Carga (una sola vez por página) el manifest de modelos, **sin caché**.
 * El manifest cambia de `rot`/materiales sin cambiar de nombre de archivo; si se
 * sirve desde el service worker o `force-cache`, los ajustes nuevos no llegan al
 * usuario. La query evita además la caché de la versión anterior del SW.
 */
export function loadGlbManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch(`${MANIFEST_URL}?v=${Date.now()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return manifestPromise;
}

/** Lista de modelos declarados en `manifest.models`, en orden estable. */
export function listModels(manifest) {
  const models = manifest?.models || {};
  return Object.entries(models)
    .filter(([id]) => !id.startsWith("_"))
    .map(([id, raw]) => ({ id, ...raw }));
}

/** Modelos de una forma concreta. */
export function modelPool(manifest, forma) {
  return listModels(manifest).filter((m) => m.forma === forma);
}

/** Modelo por id (o null). */
export function findModel(manifest, id) {
  if (!id) return null;
  return listModels(manifest).find((m) => m.id === id) || null;
}

/** Hash estable (FNV-1a) para repartir modelos sin aleatoriedad entre renders. */
export function stableHash(value) {
  const text = String(value ?? "");
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * Modelo que le toca a una montura del catálogo. Determinista por `id` y forma:
 * la misma montura siempre usa el mismo GLB, y las monturas de una misma forma
 * se reparten todos los modelos disponibles.
 */
export function pickModelForFrame(frame, manifest) {
  const forma = frame?.forma;
  const pool = modelPool(manifest, forma);
  if (!pool.length) return frame?.modelo || forma || null;
  return pool[stableHash(frame?.id) % pool.length].id;
}

/** Devuelve una copia de `frames` con `modelo` resuelto (respeta uno previo). */
export function applyFrameModels(frames, manifest) {
  if (!Array.isArray(frames) || !manifest?.models) return frames;
  return frames.map((frame) => (
    frame?.modelo ? frame : { ...frame, modelo: pickModelForFrame(frame, manifest) }
  ));
}

/** Carga el manifest y enriquece las monturas; si falla, deja las originales. */
export async function loadFramesWithModels(frames) {
  if (!Array.isArray(frames) || frames.length === 0) return frames;
  try {
    const manifest = await loadGlbManifest();
    return applyFrameModels(frames, manifest);
  } catch {
    return frames;
  }
}

