// Monturas de prueba: cubren todos los campos que pinta el catálogo y el modal.
export const FRAMES = [
  {
    id: "stock-aurora",
    stock: true,
    modelo: "rectangular",
    nombre: "Aurora Rectangular",
    forma: "rectangular",
    marca: "OptiVision",
    genero: "unisex",
    estilo: "casual",
    talla: "M",
    precio_rango: "medio",
    tipo_lente: ["monofocal", "blue-cut"],
    ancho_total_mm: 138,
    A_mm: 52,
    B_mm: 36,
    D_mm: 18,
    patilla_mm: 140,
    material: "Acetato",
    color: "Negro",
    colores_preset: ["Negro/Cristal", "Negro Mate", "Negro/Rojo", "Azul/Cristal"],
    imagen_url: "",
  },
  {
    id: "stock-solar",
    stock: true,
    modelo: "redondo",
    nombre: "Solar Redondo",
    forma: "redondo",
    marca: "Prisma",
    genero: "mujer",
    estilo: "elegante",
    talla: "S",
    precio_rango: "premium",
    tipo_lente: ["polarizado"],
    ancho_total_mm: 132,
    A_mm: 48,
    B_mm: 42,
    D_mm: 20,
    patilla_mm: 145,
    material: "Metal",
    color: "Dorado",
    imagen_url: "",
  },
  {
    id: "F27",
    nombre: "Oval Clásico Metal",
    forma: "oval",
    marca: "Aria",
    genero: "unisex",
    estilo: "formal",
    talla: "M",
    precio_rango: "medio",
    tipo_lente: ["monofocal"],
    ancho_total_mm: 137,
    A_mm: 50,
    B_mm: 33,
    D_mm: 17,
    patilla_mm: 140,
    material: "Metal",
    color: "Dorado",
    imagen_url: "",
  },
  {
    id: "F01",
    nombre: "Clásico Rectangular Demo",
    forma: "rectangular",
    marca: "OptiVision",
    genero: "unisex",
    estilo: "formal",
    talla: "M",
    precio_rango: "medio",
    tipo_lente: ["monofocal", "progresivo"],
    ancho_total_mm: 138,
    A_mm: 52,
    B_mm: 36,
    D_mm: 18,
    patilla_mm: 140,
    material: "acetato",
    color: "negro",
    imagen_url: "",
  },
];

/** Mockea los endpoints que consume el front en las páginas bajo prueba. */
export async function mockApi(page) {
  await page.route("**/api/health", (route) => route.fulfill({ json: { ok: true } }));
  await page.route("**/api/frames", (route) => route.fulfill({ json: FRAMES }));
  await page.route("**/api/analyze", (route) => route.fulfill({ json: METRICS }));
  await page.route("**/api/recommend", (route) => route.fulfill({ json: RECS }));
  await page.route("**/stock_catalog.json", (route) => route.fulfill({ json: { count: 0, models: [] } }));
}

/** Respuesta mínima de `POST /analyze` para el flujo foto → recomendación. */
export const METRICS = {
  face_detected: true,
  face_shape: "oval",
  symmetry_index: 91,
  ratios: { largo_ancho: 1.3, frente_pomulo: 0.95, mandibula_frente: 0.9 },
  ipd_mm_est: 63,
  nose_bridge_mm_est: 18,
  temporal_est: 139,
  eyebrow_in_frame_zone: true,
  warnings: [],
};

/** Respuesta mínima de `POST /recommend`, ordenada por score. */
export const RECS = [
  {
    frame_id: "F27",
    score: 99,
    verdict: "compatible",
    reasons: ["Montura sin stock físico en la óptica"],
  },
  {
    frame_id: "stock-aurora",
    score: 88,
    verdict: "compatible",
    reasons: ["Proporción compatible", "Centrado óptico correcto", "Apoyo nasal adecuado"],
  },
  {
    frame_id: "stock-solar",
    score: 52,
    verdict: "incompatible",
    reasons: ["Forma parcialmente compatible", "Revisar altura del lente", "Apoyo nasal ajustado"],
  },
];
