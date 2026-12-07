#!/usr/bin/env node
// Valida que public/glasses/manifest.json, los GLB y LICENSES.md estén
// sincronizados. Falla con código 1 si falta un archivo, una atribución o un
// campo obligatorio; los avisos no bloquean el build.
//
// Uso: npm run validate:glb

import { readFileSync, existsSync, statSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const GLASSES_DIR = join(ROOT, "public", "glasses");
const MANIFEST_PATH = join(GLASSES_DIR, "manifest.json");
const LICENSES_PATH = join(GLASSES_DIR, "LICENSES.md");

const FORMAS = [
  "rectangular",
  "cuadrado",
  "redondo",
  "oval",
  "aviador",
  "wayfarer",
  "cat-eye",
  "rimless",
];

const errors = [];
const warnings = [];

function fail(msg) {
  errors.push(msg);
}

function warn(msg) {
  warnings.push(msg);
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    fail(`No se pudo leer ${relative(ROOT, path)}: ${err.message}`);
    return null;
  }
}

const manifest = readJson(MANIFEST_PATH);
const licenses = existsSync(LICENSES_PATH) ? readFileSync(LICENSES_PATH, "utf8") : "";
if (!manifest) {
  console.error(errors.join("\n"));
  process.exit(1);
}
if (!licenses) fail("Falta public/glasses/LICENSES.md o está vacío.");

// Claves de primer nivel: las 8 formas, `models` y comentarios `_`.
const declared = new Set(FORMAS);
const manifestKeys = Object.keys(manifest).filter(
  (k) => !k.startsWith("_") && k !== "models",
);
for (const key of manifestKeys) {
  if (!declared.has(key)) fail(`Forma no reconocida en manifest.json: "${key}".`);
}
for (const forma of FORMAS) {
  if (!manifest[forma]) {
    warn(`Sin entrada "${forma}" en manifest.json (se agregará cuando exista el GLB).`);
  }
}

const modelEntries =
  manifest.models && typeof manifest.models === "object" ? manifest.models : {};
if (Object.keys(modelEntries).length === 0) {
  warn("manifest.json no declara `models`; solo se validan las 8 formas.");
}

/** Valida una entrada (forma o modelo) y devuelve su fila de resumen. */
function validateEntry(label, entry, kind) {
  if (!entry) return null;

  if (!entry.file || typeof entry.file !== "string") {
    fail(`[${label}] falta "file".`);
    return null;
  }
  const glbPath = join(GLASSES_DIR, entry.file);
  const exists = existsSync(glbPath) && statSync(glbPath).isFile();
  if (!exists) {
    fail(`[${label}] no existe public/glasses/${entry.file}.`);
  }
  const sizeMB = exists ? statSync(glbPath).size / 1024 / 1024 : 0;

  if (!Array.isArray(entry.rot) || entry.rot.length !== 3 || entry.rot.some((n) => !Number.isFinite(n))) {
    fail(`[${label}] "rot" debe ser [x, y, z] numérico.`);
  }
  if (entry.y != null && !Number.isFinite(Number(entry.y))) {
    fail(`[${label}] "y" debe ser numérico.`);
  }
  if (entry.scale != null && (!Number.isFinite(Number(entry.scale)) || Number(entry.scale) <= 0)) {
    fail(`[${label}] "scale" debe ser numérico > 0.`);
  }
  if (entry.targetWidth != null && (!Number.isFinite(Number(entry.targetWidth)) || Number(entry.targetWidth) <= 0)) {
    fail(`[${label}] "targetWidth" debe ser numérico > 0.`);
  }
  const lic = String(entry.license || "").toUpperCase();
  if (lic === "PENDIENTE") {
    // El responsable del producto pidió integrar los modelos antes de cerrar la
    // atribución. Se avisa (no bloquea) hasta completar autor/fuente/licencia.
    warn(`[${label}] atribución PENDIENTE: ${entry.file}.`);
  } else if (!lic.includes("CC-BY-4.0") && !lic.includes("CC0")) {
    fail(`[${label}] licencia ausente o no permitida (CC-BY-4.0 / CC0): ${entry.license || "vacía"}.`);
  }
  if (!entry.author || !entry.source_url || !entry.title) {
    fail(`[${label}] faltan author/title/source_url para la atribución.`);
  }
  for (const key of ["lensMaterials", "frameMaterials"]) {
    if (entry[key] != null && !Array.isArray(entry[key])) {
      fail(`[${label}] "${key}" debe ser un array.`);
    }
  }

  if (licenses) {
    if (!licenses.includes(entry.file)) {
      fail(`[${label}] LICENSES.md no menciona ${entry.file}.`);
    }
    if (entry.author && !licenses.includes(entry.author)) {
      fail(`[${label}] LICENSES.md no atribuye a ${entry.author}.`);
    }
  }

  if (sizeMB > 3) {
    warn(`[${label}] ${entry.file} pesa ${sizeMB.toFixed(2)} MB; revisa el impacto móvil.`);
  }

  return {
    label,
    kind,
    forma: entry.forma || (kind === "forma" ? label : "—"),
    file: entry.file,
    size: exists ? `${sizeMB.toFixed(2)} MB` : "FALTA",
    license: entry.license || "—",
    author: entry.author || "—",
  };
}

const rows = [];
for (const forma of FORMAS) {
  if (!manifest[forma]) continue;
  const row = validateEntry(forma, manifest[forma], "forma");
  if (row) rows.push(row);
}
for (const [id, entry] of Object.entries(modelEntries)) {
  // Las 8 formas ya se validaron arriba; sus modelos espejo no se repiten.
  if (FORMAS.includes(id) && entry?.file === manifest[id]?.file) continue;
  const row = validateEntry(id, entry, "modelo");
  if (row) rows.push(row);
}

const referenced = new Set([
  ...manifestKeys.map((k) => manifest[k]?.file),
  ...Object.values(modelEntries).map((entry) => entry?.file),
].filter(Boolean));

function scanGlbDir(dir, prefix = "") {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(full).isDirectory()) {
      scanGlbDir(full, rel);
    } else if (name.endsWith(".glb") && !referenced.has(rel)) {
      warn(`GLB sin entrada en manifest.json: ${rel}.`);
    }
  }
}
scanGlbDir(GLASSES_DIR);

console.log("Tipo   Nombre              Forma        Archivo                       Peso       Licencia     Autor");
console.log("----------------------------------------------------------------------------------------------------");
for (const r of rows) {
  console.log(
    `${r.kind.padEnd(6)} ${r.label.padEnd(19)} ${r.forma.padEnd(12)} ${r.file.padEnd(29)} ${r.size.padEnd(10)} ${r.license.padEnd(12)} ${r.author}`,
  );
}

if (warnings.length) {
  console.log("\nAvisos:");
  warnings.forEach((w) => console.log(`  ⚠ ${w}`));
}

if (errors.length) {
  console.error("\nErrores:");
  errors.forEach((e) => console.error(`  ✗ ${e}`));
  process.exit(1);
}

const pendingCount = rows.filter(
  (r) => r.kind === "modelo" && String(r.license).toUpperCase() === "PENDIENTE",
).length;
console.log(
  `\n✓ Manifest válido: ${manifestKeys.length} formas y ${Object.keys(modelEntries).length} modelos con GLB.` +
  (pendingCount ? ` ${pendingCount} con atribución PENDIENTE.` : ""),
);
