// One-off: copia los GLB candidatos a public/glasses/models y construye la
// sección "models" del manifest (sin tocar las 8 entradas de forma).
import { copyFileSync, mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = "C:/Users/USUARIO/Desktop/GPV/fsg";
const SRC = "C:/Users/USUARIO/Desktop/gpv/glb";
const GLASSES = join(ROOT, "public", "glasses");
const MODELS = join(GLASSES, "models");

const SHAPES = [
  ["rectangular", "Rectangular"],
  ["cuadrado", "Cuadrado"],
  ["redondo", "Redondo"],
  ["oval", "Oval"],
  ["aviador", "Aviador"],
  ["wayfarer", "Wayfarer"],
  ["cat-eye", "Cat-eye"],
  ["rimless", "Rimless"],
];

const pending = {
  author: "Pendiente de atribución",
  author_url: "",
  source_url: "Pendiente",
  license: "PENDIENTE",
  license_url: "",
  modified: "Integrado para el probador virtual (atribución pendiente).",
};

// source -> { id, forma, file (destino), frameMaterial, lensMaterials, frameMaterials, title }
const VARIANTS = [
  {
    id: "rectangular-metal",
    source: "black_rectangular_metal-frame_eyeglasses.glb",
    file: "rectangular-metal.glb",
    forma: "rectangular",
    title: "Rectangular Metal Frame",
    frameMaterial: "metal",
    lensMaterials: [],
    frameMaterials: ["material_0"],
  },
  {
    id: "cuadrado-black",
    source: "black_square_eyeglasses.glb",
    file: "cuadrado-black.glb",
    forma: "cuadrado",
    title: "Black Square Eyeglasses",
    frameMaterial: "acetato",
    lensMaterials: [],
    frameMaterials: ["material_0"],
  },
  {
    id: "redondo-black",
    source: "black_round_eyeglasses.glb",
    file: "redondo-black.glb",
    forma: "redondo",
    title: "Black Round Eyeglasses",
    frameMaterial: "acetato",
    lensMaterials: [],
    frameMaterials: ["material_0"],
  },
  {
    id: "oval-specs",
    source: "eyeglass_specs2.glb",
    file: "oval-specs.glb",
    forma: "oval",
    title: "Oval Eyeglasses Specs",
    frameMaterial: "acetato",
    lensMaterials: ["Material.004"],
    frameMaterials: ["Material.005"],
  },
  {
    id: "rimless-gold",
    source: "eyeglasses_specs_gold.glb",
    file: "rimless-gold.glb",
    forma: "rimless",
    title: "Rimless Gold Eyeglasses",
    frameMaterial: "metal",
    lensMaterials: ["Material.028", "Material.029"],
    frameMaterials: [
      "Material.002", "Material.003", "Material.004", "Material.006", "Material.007",
      "Material.008", "Material.009", "Material.010", "Material.011", "Material.012",
      "Material.013", "Material.014", "Material.015", "Material.016", "Material.017",
      "Material.018", "Material.019", "Material.020", "Material.021", "Material.030",
      "Material.031",
    ],
  },
  {
    id: "wayfarer-moscot",
    source: "eyewear_moscot_d_black.glb",
    file: "wayfarer-moscot.glb",
    forma: "wayfarer",
    title: "Moscot D Black",
    frameMaterial: "acetato",
    lensMaterials: ["glass"],
    frameMaterials: ["Material.001", "glass.001"],
  },
  {
    id: "aviador-red",
    source: "gafas_aviator_red.glb",
    file: "aviador-red.glb",
    forma: "aviador",
    title: "Red Aviator",
    frameMaterial: "metal",
    lensMaterials: ["vidrio.001"],
    frameMaterials: ["Metal", "negro.001", "SVGMat"],
  },
  {
    id: "rectangular-white",
    source: "gafas_blanca__adiadas.glb",
    file: "rectangular-white.glb",
    forma: "rectangular",
    title: "Adidas White Sport",
    frameMaterial: "mixto",
    lensMaterials: ["ASSET_MAT_MR.001", "ASSET_MAT_MR.002"],
    frameMaterials: ["ASSET_MAT_MR.003"],
  },
  {
    id: "cat-eye-9",
    source: "gafas_catier_9.glb",
    file: "cat-eye-9.glb",
    forma: "cat-eye",
    title: "Cat Eye 9",
    frameMaterial: "metal",
    lensMaterials: ["CRISTAL.001"],
    frameMaterials: ["Metal.003", "PATILLAS.001", "Metal.002", "LOGO.002"],
  },
  {
    id: "rectangular-adidas",
    source: "gafas_negras_adi_das.glb",
    file: "rectangular-adidas.glb",
    forma: "rectangular",
    title: "Adidas Black Sport",
    frameMaterial: "mixto",
    lensMaterials: ["ASSET_MAT_MR.001", "ASSET_MAT_MR.002"],
    frameMaterials: ["ASSET_MAT_MR.003"],
  },
  {
    id: "aviador-orange",
    source: "gafas_polaoid_orange.glb",
    file: "aviador-orange.glb",
    forma: "aviador",
    title: "Polaroid Orange",
    frameMaterial: "acetato",
    lensMaterials: ["Material.001", "Material.002", "Material.003"],
    frameMaterials: ["material.006", "material.004", "material.005", "Material.004"],
  },
  {
    id: "wayfarer-orange",
    source: "gafas_rayban_classicgross_orange.glb",
    file: "wayfarer-orange.glb",
    forma: "wayfarer",
    title: "Ray-Ban Classic Orange",
    frameMaterial: "acetato",
    lensMaterials: ["LOD_Instalod_Material_GLTF.010"],
    frameMaterials: [
      "LOD_Instalod_Material_GLTF.008",
      "LOD_Instalod_Material_GLTF.009",
      "X501_GLTF.001",
    ],
  },
  {
    id: "redondo-small",
    source: "glasses_circle_small.glb",
    file: "redondo-small.glb",
    forma: "redondo",
    title: "Small Circle Glasses",
    frameMaterial: "metal",
    lensMaterials: [],
    frameMaterials: ["DefaultMaterial"],
  },
  {
    id: "cuadrado-hipster",
    source: "hipster_glasses_eyewear_spectacles.glb",
    file: "cuadrado-hipster.glb",
    forma: "cuadrado",
    title: "Hipster Eyewear",
    frameMaterial: "acetato",
    lensMaterials: [],
    frameMaterials: ["default"],
  },
  {
    id: "rectangular-cam",
    source: "pervert_glasses.glb",
    file: "rectangular-cam.glb",
    forma: "rectangular",
    title: "Camera Glasses",
    frameMaterial: "mixto",
    lensMaterials: ["Glass_Lenses"],
    frameMaterials: [
      "hdb7", "camera_innerSheath", "silver", "shinyBlack", "nosepadMatteBlack",
      "speaker", "logoBacking", "standardMetal",
    ],
  },
  {
    id: "rectangular-cam2",
    source: "pervert_glasses_4.glb",
    file: "rectangular-cam2.glb",
    forma: "rectangular",
    title: "Camera Glasses Gold",
    frameMaterial: "mixto",
    lensMaterials: ["Glass_Lenses"],
    frameMaterials: [
      "Gold", "Frame_ShinyBlack", "Glass_Logo_L", "Glass_Logo_R", "speakers",
      "logoBacking", "StandardMetal",
    ],
  },
  {
    id: "wayfarer-plastic",
    source: "plastic_sunglasses.glb",
    file: "wayfarer-plastic.glb",
    forma: "wayfarer",
    title: "Plastic Sunglasses",
    frameMaterial: "acetato",
    lensMaterials: [],
    frameMaterials: [],
  },
  {
    id: "rectangular-safety",
    source: "safety_glasses_gross.glb",
    file: "rectangular-safety.glb",
    forma: "rectangular",
    title: "Safety Glasses",
    frameMaterial: "mixto",
    lensMaterials: ["Material.007"],
    frameMaterials: ["Main_Frame", "Metal_Frame", "Second_Frame"],
  },
  {
    id: "rimless-titanium",
    source: "titanium_plain_frame_glass (1).glb",
    file: "rimless-titanium.glb",
    forma: "rimless",
    title: "Titanium Plain Frame",
    frameMaterial: "metal",
    lensMaterials: ["glass"],
    frameMaterials: ["SVGMat", "handle", "nose_piece", "material", "body_texture"],
  },
  {
    id: "wayfarer-rims",
    source: "wayfarer_sunglasses_eyeglasses_rims.glb",
    file: "wayfarer-rims.glb",
    forma: "wayfarer",
    title: "Wayfarer Rims",
    frameMaterial: "acetato",
    lensMaterials: [],
    frameMaterials: ["glasses"],
  },
  {
    id: "cat-eye-alt",
    source: "cat-eye_glasses.glb",
    file: "cat-eye-alt.glb",
    forma: "cat-eye",
    title: "Cat Eye Alt",
    frameMaterial: "acetato",
    lensMaterials: ["phong1SG"],
    frameMaterials: ["blinn2SG"],
  },
];

mkdirSync(MODELS, { recursive: true });

const manifest = JSON.parse(readFileSync(join(GLASSES, "manifest.json"), "utf8"));
const models = {};

// Las 8 formas actuales son también modelos seleccionables con el mismo id.
for (const [forma] of SHAPES) {
  const entry = manifest[forma];
  if (!entry) throw new Error(`Falta la forma ${forma} en el manifest`);
  models[forma] = { ...entry, forma };
}

for (const v of VARIANTS) {
  const from = join(SRC, v.source);
  if (!existsSync(from)) throw new Error(`No existe ${from}`);
  const to = join(MODELS, v.file);
  copyFileSync(from, to);
  const size = statSync(to).size / 1024 / 1024;
  if (size > 3) console.log(`AVISO peso ${v.id}: ${size.toFixed(2)} MB`);
  models[v.id] = {
    forma: v.forma,
    file: `models/${v.file}`,
    rot: [0, 0, 0],
    y: 0,
    scale: 1,
    lensOpacity: 0.16,
    lensMaterials: v.lensMaterials,
    frameMaterials: v.frameMaterials,
    frameMaterial: v.frameMaterial,
    source: v.source,
    title: v.title,
    ...pending,
  };
}

// Orden estable: formas primero y luego variantes agrupadas por forma.
const ordered = {};
for (const [forma] of SHAPES) {
  for (const [id, entry] of Object.entries(models)) {
    if (entry.forma === forma) ordered[id] = entry;
  }
}

manifest._comment =
  "Modelos 3D por forma y catálogo completo de modelos. rot en grados [x,y,z]; y en unidades IPD. ATRIBUCIÓN PENDIENTE en las variantes.";
manifest.models = ordered;
writeFileSync(join(GLASSES, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

const rows = Object.entries(ordered).map(([id, m]) => {
  const size = statSync(join(GLASSES, m.file)).size / 1024 / 1024;
  return `| ${SHAPES.find(([s]) => s === m.forma)[1]} | \`${id}\` | \`${m.file}\` | \`${m.source}\` | ${m.author} | ${m.license} | ${size.toFixed(2)} MB |`;
});
const licenseMd = `# Atribuciones de los modelos 3D

> ⚠️ **ATRIBUCIÓN PENDIENTE** — Las variantes nuevas se integraron a pedido del
> responsable del producto y aún **no tienen licencia confirmada**. Falta
> registrar autor, fuente y licencia (CC0 / CC-BY-4.0) de cada una.
> \`validate:glb\` fallará hasta completarlo.

Los modelos se distribuyen bajo licencias abiertas ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
o [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)). Se normalizan
en tiempo de ejecución (centrado, rotación, escala por IPD y ajuste de
materiales); la geometría original no se edita en disco.

| Forma | Modelo (id) | Archivo local | Obra original | Autor | Licencia | Peso |
|---|---|---|---|---|---|---|
${rows.join("\n")}

La página \`/creditos-3d\` de la aplicación muestra la atribución al usuario final.
`;
writeFileSync(join(GLASSES, "LICENSES.md"), licenseMd);

console.log(`OK: ${Object.keys(ordered).length} modelos en manifest.models`);
