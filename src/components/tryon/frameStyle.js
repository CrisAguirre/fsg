// Fuente única de color del armazón y clasificación de tintes para el motor
// GLB (GlassesGLB). Cada acabado conserva su opacidad y formato de salida.

function foldColor(name = "") {
  return String(name || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function singleToneHex(raw = "") {
  const s = String(raw || "").trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)) return s.toLowerCase();
  const n = foldColor(s);
  if (!n) return "#23232a";
  if (n.includes("dorado rosa") || n.includes("oro rosa")) return "#d8a08a";
  if (n.includes("dorado-verde") || n.includes("dorado verde")) return "#a89a4a";
  if (n.includes("dorado") || /\boro\b/.test(n)) return "#c19a3a";
  if (n.includes("gunmetal")) return "#505762";
  if (n.includes("plateado") || n.includes("plata") || n.includes("titanio")) return "#b8c0cc";
  if (n.includes("carey oscuro") || n.includes("habana")) return "#4a240a";
  if (n.includes("carey claro") || n.includes("carey miel") || n.includes("miel")) return "#8a5518";
  if (n.includes("carey rosa")) return "#9c5b52";
  if (n.includes("carey humo")) return "#634836";
  if (n.includes("carey nude")) return "#b08a6c";
  if (n.includes("carey")) return "#5c3112";
  if (n.includes("borgo") || n.includes("vino")) return "#6b1a2a";
  if (n.includes("fucsia")) return "#c22c6b";
  if (n.includes("malva")) return "#9c6b88";
  if (n.includes("rosa pastel")) return "#e0a8b8";
  if (n.includes("rosa")) return "#cf6f8d";
  if (n.includes("lila")) return "#9a7ec2";
  if (n.includes("morado") || n.includes("violeta")) return "#63428c";
  if (n.includes("rojo") || n.includes("naranja")) return "#8f2a1e";
  if (n.includes("turquesa") || n.includes("celeste") || n.includes("azul cielo")) return "#3a9ab0";
  if (n.includes("azul rey") || n.includes("azul electrico")) return "#1d4ed8";
  if (n.includes("azul marino") || n.includes("azul oscuro")) return "#1e3a8a";
  if (n.includes("azul gris")) return "#4f657d";
  if (n.includes("azul")) return "#244c7a";
  if (n.includes("oliva")) return "#59663c";
  if (n.includes("lima")) return "#6fa332";
  if (n.includes("verde")) return "#2d5e45";
  if (n.includes("cafe claro")) return "#855a3b";
  if (n.includes("cafe") || n.includes("marron") || n.includes("chocolate")) return "#593822";
  if (n.includes("ambar")) return "#b56c22";
  if (n.includes("durazno")) return "#d69b7c";
  if (n.includes("nude") || n.includes("beige") || n.includes("crema") || n.includes("arena")) return "#cbb096";
  if (n.includes("taupe")) return "#7e7267";
  if (n.includes("grafito")) return "#3a3f4a";
  if (n.includes("humo") || n.includes("gris")) return "#5a6270";
  if (n.includes("blanco") || n.includes("hueso")) return "#e6e9ef";
  if (n.includes("cristal")) return "#b8c0cc";
  if (n.includes("transparente")) return "#9fb3c8";
  if (n.includes("mate")) return "#26262b";
  if (n.includes("negro")) return "#17171a";
  return "#23232a";
}

// Color real del catálogo (nombres en español, incluyendo bitono A/B) → hex para render fotorrealista.
export function frameColorHex(name = "") {
  const raw = String(name || "").trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw)) return raw.toLowerCase();
  const primary = raw.includes("/") ? raw.split("/")[0].trim() : raw;
  const hex = singleToneHex(primary);
  if (hex !== "#23232a") return hex;
  return singleToneHex(raw);
}

/**
 * Si una variante bitono del catálogo declara un acento metálico secundario
 * (p. ej. `Vino/Dorado`, `Negro/Oro Rosa`, `Negro/Plateado`), devuelve su hex
 * para teñir bisagras, puentes y almas metálicas de forma coherente.
 */
export function secondaryMetalAccentHex(name = "") {
  const raw = String(name || "").trim();
  if (!raw.includes("/")) return "";
  const secondary = foldColor(raw.split("/").slice(1).join(" "));
  if (!secondary) return "";
  if (secondary.includes("dorado rosa") || secondary.includes("oro rosa")) return "#d8a08a";
  if (secondary.includes("dorado") || /\boro\b/.test(secondary)) return "#c9a242";
  if (secondary.includes("gunmetal")) return "#505762";
  if (secondary.includes("plateado") || secondary.includes("plata") || secondary.includes("titanio")) return "#c2cad6";
  return "";
}

/**
 * Fondo CSS representativo para la muestra visual de un color del catálogo:
 * soporta bitono (`Rojo/Cristal`), degradado (`Humo Degrade`), carey y cristal.
 */
export function frameColorSwatch(name = "") {
  const raw = String(name || "").trim();
  const n = foldColor(raw);
  if (raw.includes("/")) {
    const [a, b] = raw.split("/").map((p) => p.trim());
    const hexA = singleToneHex(a);
    const hexB = singleToneHex(b);
    return `linear-gradient(135deg, ${hexA} 50%, ${hexB} 50%)`;
  }
  if (n.includes("carey") || n.includes("habana")) {
    return "radial-gradient(circle at 30% 35%, #d48c3b 0%, #6b3814 58%, #2e1506 100%)";
  }
  const hex = frameColorHex(raw);
  if (n.includes("degrade") || n.includes("degradado")) {
    return `linear-gradient(180deg, ${hex} 25%, #e2e8f0 100%)`;
  }
  if (n.includes("cristal") || n.includes("transparente")) {
    return `linear-gradient(135deg, ${hex} 30%, rgba(255, 255, 255, 0.78) 100%)`;
  }
  return hex;
}

/**
 * Deduplica colores reales del catálogo conservando el orden y la grafía original.
 * @param {string[] | null | undefined} list
 * @returns {string[]}
 */
export function normalizeCatalogColors(list) {
  if (!Array.isArray(list) || list.length === 0) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const label = String(item || "").trim();
    if (!label) continue;
    const key = foldColor(label);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(label);
  }
  return out;
}

// Color con el que se muestran todas las monturas al entrar por primera vez.
// El color original del catálogo se conserva en `baseColor` y sigue disponible
// con el botón «Auto» del selector.
export const DEFAULT_FRAME_COLOR = "Negro";

/**
 * Devuelve una copia de la montura teñida con `color` sin perder el color
 * original del catálogo. `forceTint` hace que el motor GLB reemplace el mapa
 * base para que el negro sea uniforme.
 */
export function withFrameColor(frame, color = DEFAULT_FRAME_COLOR) {
  if (!frame || !color) return frame;
  if (frame.color === color && frame.forceTint === true) return frame;
  return { ...frame, color, baseColor: frame.baseColor || frame.color, forceTint: true };
}

// Paleta de colores de armazón para el control manual del probador. Se usan los
// nombres porque `frameColorHex`/`frameFinish` ya los entienden.
export const FRAME_COLOR_OPTIONS = Object.freeze([
  "Negro",
  "Carey",
  "Dorado",
  "Dorado rosa",
  "Plateado",
  "Azul",
  "Rojo",
  "Verde",
  "Cristal",
]);

/** true si el color es tan oscuro que un tinte plano no aportaría nada. */
export function isDarkColor(hex = "") {
  const h = String(hex || "").replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(v, 16);
  if (!Number.isFinite(n)) return false;
  return Math.max((n >> 16) & 255, (n >> 8) & 255, n & 255) < 70;
}

export const FRAME_FINISH = {
  ACETATE: "acetate",
  METAL: "metal",
  MIXED: "mixed",
  CAREY: "carey",
  TRANSPARENT: "transparent",
  MATTE: "matte",
};

/**
 * Acabado real de la montura a partir del material y del nombre de color del
 * catálogo. Es la fuente única para el 3D, el GLB y el tintado 2D.
 */
export function frameFinish(frame = {}) {
  const color = String(frame?.color || "").toLowerCase();
  if (/cristal|transparente/.test(color)) return FRAME_FINISH.TRANSPARENT;
  if (/carey|habana|miel|tortoise|torto/.test(color)) return FRAME_FINISH.CAREY;
  const material = String(frame?.material || "acetato").toLowerCase();
  if (/mixto/.test(material)) return FRAME_FINISH.MIXED;
  if (/metal|titanio|acero|aluminio/.test(material)) return FRAME_FINISH.METAL;
  if (/mate/.test(color)) return FRAME_FINISH.MATTE;
  return FRAME_FINISH.ACETATE;
}

// Valores PBR fotorrealistas calibrados para estudio óptico HDR (ACES Filmic):
// acetato y carey con pulido de óptica (clearcoat nítido), metal cepillado de
// alta reflectancia, cristal óptico limpio y mate aterciopelado tipo TR-90.
const FINISH_PROFILE = {
  [FRAME_FINISH.METAL]: {
    metalness: 0.97, roughness: 0.16, clearcoat: 0.22, clearcoatRoughness: 0.12,
    envMapIntensity: 1.75, tintStrength: 0.85,
  },
  [FRAME_FINISH.MIXED]: {
    // En monturas mixtas (TR-90 + metal / clubmaster), Frame_Primary es el frente
    // de acetato/TR-90; las piezas metálicas conservan su material Hardware_Metal.
    metalness: 0.02, roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.09,
    envMapIntensity: 1.18, tintStrength: 0.9,
  },
  [FRAME_FINISH.CAREY]: {
    metalness: 0.01, roughness: 0.14, clearcoat: 0.92, clearcoatRoughness: 0.06,
    envMapIntensity: 1.32, tintStrength: 0.92,
  },
  [FRAME_FINISH.TRANSPARENT]: {
    metalness: 0, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.035,
    envMapIntensity: 1.65, tintStrength: 0.45, opacity: 0.74,
  },
  [FRAME_FINISH.MATTE]: {
    metalness: 0.01, roughness: 0.66, clearcoat: 0.04, clearcoatRoughness: 0.58,
    envMapIntensity: 0.58, tintStrength: 0.88,
  },
  [FRAME_FINISH.ACETATE]: {
    // Acetato pulido de óptica: superficie lustrosa con bisel especular nítido.
    metalness: 0.01, roughness: 0.16, clearcoat: 0.88, clearcoatRoughness: 0.07,
    envMapIntensity: 1.25, tintStrength: 0.92,
  },
};

/** Perfil PBR completo (color incluido) para un armazón del catálogo. */
export function frameMaterialProfile(frame = {}) {
  const finish = frameFinish(frame);
  return {
    finish,
    color: frameColorHex(frame?.color),
    ...FINISH_PROFILE[finish],
  };
}

// Muestras de tinte usadas por la UI del escáner y por el motor 3D.
export const LENS_SWATCH = {
  monofocal: "#cfe0f0",
  "blue-cut": "#d9a93f",
  "fotocromático": "#646a76",
  polarizado: "#232f38",
  bifocal: "#9dc0e6",
  progresivo: "#9dc0e6",
};

export const LENS_KIND = {
  CLEAR: "clear",
  SUN: "sun",
  PHOTOCHROMIC: "photochromic",
  BLUE: "blue",
  PROGRESSIVE: "progressive",
};

/**
 * Normaliza el nombre de un lente a una familia de tinte.
 * Evita repetir la cadena de `includes()` en cada motor.
 */
export function lensKind(tint = "monofocal") {
  const t = String(tint || "monofocal").toLowerCase();
  if (t.includes("polarizado") || t.includes("sol")) return LENS_KIND.SUN;
  if (t.includes("fotocrom")) return LENS_KIND.PHOTOCHROMIC;
  if (t.includes("blue")) return LENS_KIND.BLUE;
  if (t.includes("progresivo") || t.includes("bifocal")) return LENS_KIND.PROGRESSIVE;
  return LENS_KIND.CLEAR;
}
