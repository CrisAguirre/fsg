// Stock GPV publicado en Cloudflare R2 (bucket gpv26).
//
// - `stock_catalog.json` (ligero, sin contornos) alimenta las fichas del
//   catálogo.
// - `stock_manifest.json` (con `lensContours`) solo se descarga cuando el
//   visor 3D necesita un modelo que no está en el manifest local
//   (`/glasses/manifest.json`). Los GLB viven en el mismo bucket y se
//   versionan con `?v=<hash>`.

export const STOCK_BASE_URL =
  "https://pub-9fd7d31949dc4d839bbb290539c36b49.r2.dev";
export const STOCK_CATALOG_URL = `${STOCK_BASE_URL}/stock_catalog.json`;
export const STOCK_MANIFEST_URL = `${STOCK_BASE_URL}/stock_manifest.json`;
export const STOCK_PREVIEWS_BASE = `${STOCK_BASE_URL}/previews`;

const SHAPES = new Set([
  "rectangular",
  "cuadrado",
  "redondo",
  "oval",
  "aviador",
  "wayfarer",
  "cat-eye",
  "rimless",
  "hexagonal",
]);

let stockManifestPromise = null;
let stockCatalogPromise = null;

/** Manifiesto de modelos del stock (con contornos). Se cachea una vez. */
export function loadStockManifest() {
  if (!stockManifestPromise) {
    stockManifestPromise = fetch(STOCK_MANIFEST_URL)
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
  }
  return stockManifestPromise;
}

/** Listado ligero del stock para el catálogo. Devuelve `{ count, models }`. */
export function loadStockCatalog() {
  if (!stockCatalogPromise) {
    stockCatalogPromise = fetch(STOCK_CATALOG_URL, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : { count: 0, models: [] }))
      .catch(() => ({ count: 0, models: [] }));
  }
  return stockCatalogPromise;
}

/** Solo para pruebas: limpia las promesas cacheadas. */
export function resetStockCaches() {
  stockManifestPromise = null;
  stockCatalogPromise = null;
}

/**
 * Convierte una entrada de `stock_catalog.json` en una montura con la misma
 * forma que las del backend (`Fxx`) para reutilizar catálogo y visor 3D.
 * @param {Record<string, any>} entry
 */
export function stockFrameFromEntry(entry) {
  if (!entry || !entry.slug) return null;
  const slug = String(entry.slug);
  const forma = SHAPES.has(entry.forma) ? entry.forma : "rectangular";
  const preview = String(entry.imagen_url || "");
  return {
    id: slug,
    slug,
    stock: true,
    nombre: String(entry.nombre || entry.referencia || slug),
    referencia: String(entry.referencia || slug),
    marca: String(entry.marca || ""),
    forma,
    arch: String(entry.arch || (forma === "rimless" ? "rimless" : "acetate_full")),
    frameColor: String(entry.frameColor || ""),
    A_mm: Number(entry.A_mm) || 0,
    B_mm: Number(entry.B_mm) || 0,
    D_mm: Number(entry.D_mm) || 0,
    patilla_mm: Number(entry.varilla_mm) || 140,
    varilla_mm: Number(entry.varilla_mm) || 140,
    ancho_total_mm: Number(entry.ancho_total_mm) || 0,
    frame_pd_mm: Number(entry.frame_pd_mm) || 0,
    talla: ["S", "M", "L"].includes(entry.talla) ? entry.talla : "M",
    material: ["metal", "mixto", "acetato"].includes(entry.material) ? entry.material : "acetato",
    material_detalle: String(entry.material_detalle || ""),
    acabado: String(entry.acabado || ""),
    color: String(entry.color || "Negro"),
    colores_preset: Array.isArray(entry.colores_preset)
      ? entry.colores_preset.map(String)
      : [],
    genero: "unisex",
    publico: String(entry.publico || "adulto"),
    estilo: "casual",
    tipo_lente: Array.isArray(entry.tipo_lente) ? entry.tipo_lente.map(String) : [],
    modelo: String(entry.modelo || slug),
    imagen_url: preview,
    degradado: !!entry.degradado,
    pintado_parcial: !!entry.pintado_parcial,
  };
}

/** Lista de monturas del stock a partir del JSON ligero. */
export function stockFramesFromCatalog(data) {
  if (!data || !Array.isArray(data.models)) return [];
  return data.models.map(stockFrameFromEntry).filter(Boolean);
}

/**
 * Combina las monturas oficiales con las del stock sin duplicar modelos que ya
 * estén representados por una montura oficial (mismo `modelo`), enriqueciendo
 * las coincidencias con los metadatos completos del catálogo de stock (`arch`,
 * `frameColor`, `publico`, `acabado`, `colores_preset`, `material_detalle`).
 */
export function mergeCatalogFrames(officialFrames, stockFrames) {
  const official = Array.isArray(officialFrames) ? officialFrames : [];
  const stock = Array.isArray(stockFrames) ? stockFrames : [];
  const stockByModel = new Map();
  for (const s of stock) {
    if (s && s.modelo) stockByModel.set(s.modelo, s);
  }
  const usedModels = new Set();
  const merged = official.map((f) => {
    if (!f || !f.modelo) return f;
    usedModels.add(f.modelo);
    const s = stockByModel.get(f.modelo);
    if (!s) return f;
    return {
      ...s,
      ...f,
      arch: f.arch || s.arch,
      frameColor: f.frameColor || s.frameColor,
      material_detalle: f.material_detalle || s.material_detalle,
      acabado: f.acabado || s.acabado,
      publico: f.publico || s.publico,
      colores_preset:
        Array.isArray(f.colores_preset) && f.colores_preset.length > 0
          ? f.colores_preset
          : s.colores_preset,
      imagen_url: f.imagen_url || s.imagen_url,
    };
  });
  const extra = stock.filter((f) => f && !usedModels.has(f.modelo));
  return [...merged, ...extra];
}

/**
 * Enriquece un listado existente de monturas (p. ej. el de `/scanner`) con los
 * metadatos del catálogo de stock en R2 (`colores_preset`, `arch`, `frameColor`,
 * `acabado`, `material_detalle`) sin añadir ni quitar elementos.
 */
export function enrichFramesWithStock(frames, stockFrames) {
  const list = Array.isArray(frames) ? frames : [];
  const stock = Array.isArray(stockFrames) ? stockFrames : [];
  if (!list.length || !stock.length) return list;
  const byKey = new Map();
  for (const s of stock) {
    if (!s) continue;
    if (s.modelo) byKey.set(s.modelo, s);
    if (s.id) byKey.set(s.id, s);
  }
  return list.map((f) => {
    if (!f) return f;
    const s = byKey.get(f.modelo) || byKey.get(f.id);
    if (!s) return f;
    return {
      ...f,
      arch: f.arch || s.arch,
      frameColor: f.frameColor || s.frameColor,
      material_detalle: f.material_detalle || s.material_detalle,
      acabado: f.acabado || s.acabado,
      publico: f.publico || s.publico,
      colores_preset:
        Array.isArray(f.colores_preset) && f.colores_preset.length > 0
          ? f.colores_preset
          : s.colores_preset,
    };
  });
}
