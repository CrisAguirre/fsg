// Clasificación y filtrado del catálogo basado en el inventario real GPV
// (más el filtro dedicado «Demo» con los 23 modelos iniciales anteriores a F53).
import { isDemoFrame } from "./frameStock.js";

const fold = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

export const PRODUCT_LINES = [
  { id: "todas", label: "Todo el inventario" },
  { id: "acetato", label: "Acetato y TR-90" },
  { id: "cristal", label: "Cristal translúcido" },
  { id: "metal", label: "Acero y Metal" },
  { id: "mixto", label: "Mixtas (TR-90 + Metal)" },
  { id: "semi_al_aire", label: "Semi al aire (Nylon)" },
  { id: "clubmaster", label: "Clubmaster" },
  { id: "al_aire", label: "Al aire (3 piezas)" },
  { id: "infantil", label: "Infantil y Juvenil" },
  { id: "demo", label: "Demo" },
];

export const FORMAS_CATALOGO = [
  { id: "todas", label: "Todas" },
  { id: "cat-eye", label: "Cat-Eye" },
  { id: "rectangular", label: "Rectangular" },
  { id: "cuadrado", label: "Cuadrado" },
  { id: "redondo", label: "Redondo" },
  { id: "aviador", label: "Aviador" },
  { id: "hexagonal", label: "Hexagonal" },
  { id: "wayfarer", label: "Wayfarer" },
  { id: "oval", label: "Oval" },
  { id: "rimless", label: "Rimless" },
];

export const MATERIALES_CATALOGO = [
  { id: "todos", label: "Todos los materiales" },
  { id: "acetato", label: "Acetato / TR-90" },
  { id: "metal", label: "Metal / Acero" },
  { id: "mixto", label: "Mixto (TR-90 + Metal)" },
];

export const COLOR_FAMILIES = [
  { id: "todos", label: "Todos los colores" },
  { id: "cristal", label: "Cristal / Translúcido" },
  { id: "negro", label: "Negro / Oscuro" },
  { id: "dorado", label: "Dorado / Oro Rosa" },
  { id: "carey", label: "Carey / Café / Beige" },
  { id: "vino", label: "Vino / Rojo / Rosa" },
  { id: "frio", label: "Azul / Verde / Lila" },
  { id: "plata", label: "Plateado / Gris" },
];

export const TALLAS_CATALOGO = [
  { id: "todas", label: "Todas las tallas" },
  { id: "S", label: "S (Pequeña)" },
  { id: "M", label: "M (Mediana)" },
  { id: "L", label: "L (Grande)" },
];

export const PUBLICOS_CATALOGO = [
  { id: "todos", label: "Todo público" },
  { id: "adulto", label: "Adulto" },
  { id: "infantil", label: "Infantil / Juvenil" },
];

const ARCH_LABELS = {
  acetate_full: "Aro completo",
  metal_full_wire: "Aro metálico",
  tr90_metal_temples: "Mixta TR-90 + Metal",
  tr90_metal_bridge: "Mixta puente metálico",
  metal_semi_rimless: "Semi al aire",
  clubmaster: "Clubmaster",
  rimless: "Al aire (3 piezas)",
};

export function normalizeCollectionName(frame) {
  const raw = String(frame?.marca || "").trim();
  if (!raw || fold(raw) === "gpv stock") {
    const n = String(frame?.nombre || "").trim();
    const r = String(frame?.referencia || "").trim();
    const derived = r && n.endsWith(r) ? n.slice(0, -r.length).trim() : n;
    return derived || "Colección GPV";
  }
  if (/^retro\s+dyd$/i.test(raw)) return "DYD Retro";
  if (/^fasion\s+/i.test(raw)) return raw.replace(/^fasion\s+/i, "Fashion ");
  return raw;
}

export function isKidsFrame(frame) {
  const pub = fold(frame?.publico);
  if (pub === "infantil" || pub === "nino" || pub === "nina" || pub === "juvenil") return true;
  const txt = fold(`${frame?.marca || ""} ${frame?.nombre || ""}`);
  return txt.includes("kids") || txt.includes("infantil");
}

export function isCrystalFrame(frame) {
  if (fold(frame?.frameColor) === "cristal") return true;
  const col = fold(frame?.color);
  if (col.includes("cristal") || col.includes("translucid") || col.includes("transparente")) return true;
  const firstPreset = fold(Array.isArray(frame?.colores_preset) ? frame.colores_preset[0] : "");
  return firstPreset.includes("cristal");
}

export function getFrameArch(frame) {
  if (frame?.arch && ARCH_LABELS[frame.arch]) return frame.arch;
  if (frame?.forma === "rimless") return "rimless";
  if (frame?.material === "metal") return "metal_full_wire";
  if (frame?.material === "mixto") return "tr90_metal_temples";
  return "acetate_full";
}

export function getArchLabel(frame) {
  return ARCH_LABELS[getFrameArch(frame)] || "Aro completo";
}

export function matchesProductLine(frame, lineId) {
  const demo = isDemoFrame(frame);
  if (lineId === "demo") return demo;
  if (demo) return false;
  if (!lineId || lineId === "todas") return true;
  const arch = getFrameArch(frame);
  switch (lineId) {
    case "acetato":
      return arch === "acetate_full";
    case "cristal":
      return isCrystalFrame(frame);
    case "metal":
      return arch === "metal_full_wire";
    case "mixto":
      return arch === "tr90_metal_temples" || arch === "tr90_metal_bridge";
    case "semi_al_aire":
      return arch === "metal_semi_rimless";
    case "clubmaster":
      return arch === "clubmaster";
    case "al_aire":
      return arch === "rimless" || frame?.forma === "rimless";
    case "infantil":
      return isKidsFrame(frame);
    default:
      return true;
  }
}

export function getColorFamily(frame) {
  if (isCrystalFrame(frame)) return "cristal";
  const raw = fold(frame?.color || (Array.isArray(frame?.colores_preset) ? frame.colores_preset[0] : ""));
  if (!raw) return "negro";
  if (raw.includes("oro") || raw.includes("dorad") || raw.includes("gold")) return "dorado";
  if (raw.includes("carey") || raw.includes("havana") || raw.includes("cafe") || raw.includes("marron") || raw.includes("beige") || raw.includes("nude") || raw.includes("ambar") || raw.includes("bronce") || raw.includes("durazno") || raw.includes("taupe")) return "carey";
  if (raw.includes("vino") || raw.includes("rojo") || raw.includes("rosa") || raw.includes("fucsia") || raw.includes("malva") || raw.includes("terracota")) return "vino";
  if (raw.includes("azul") || raw.includes("verde") || raw.includes("oliva") || raw.includes("lila") || raw.includes("morad") || raw.includes("violet") || raw.includes("turquesa")) return "frio";
  if (raw.includes("plata") || raw.includes("platead") || raw.includes("silver") || raw.includes("gris") || raw.includes("humo") || raw.includes("gunmetal") || raw.includes("blanco")) return "plata";
  return "negro";
}

export function buildCollectionOptions(frames) {
  const counts = new Map();
  for (const f of frames) {
    const col = normalizeCollectionName(f);
    counts.set(col, (counts.get(col) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
    .map(([name, count]) => ({ id: name, label: `${name} (${count})`, count }));
}

export function countByProductLine(frames) {
  const out = {};
  for (const line of PRODUCT_LINES) {
    out[line.id] = frames.filter((f) => matchesProductLine(f, line.id)).length;
  }
  return out;
}

export function countByShape(frames) {
  const out = { todas: frames.length };
  for (const f of frames) {
    if (f?.forma) out[f.forma] = (out[f.forma] || 0) + 1;
  }
  return out;
}

export function filterCatalogFrames(frames, filters) {
  const {
    linea = "todas",
    forma = "todas",
    coleccion = "todas",
    material = "todos",
    color = "todos",
    talla = "todas",
    publico = "todos",
    search = "",
  } = filters || {};

  const q = fold(search);

  return frames.filter((f) => {
    if (!matchesProductLine(f, linea)) return false;
    if (forma !== "todas" && f.forma !== forma) return false;
    if (coleccion !== "todas" && normalizeCollectionName(f) !== coleccion) return false;
    if (material !== "todos" && f.material !== material) return false;
    if (color !== "todos" && getColorFamily(f) !== color) return false;
    if (talla !== "todas" && f.talla !== talla) return false;
    if (publico === "infantil" && !isKidsFrame(f)) return false;
    if (publico === "adulto" && isKidsFrame(f)) return false;

    if (q) {
      const hay = fold(
        `${f.nombre || ""} ${f.marca || ""} ${normalizeCollectionName(f)} ${f.referencia || ""} ${f.forma || ""} ${getArchLabel(f)} ${f.color || ""} ${f.material || ""} ${f.material_detalle || ""} ${f.acabado || ""}`,
      );
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
