// Carga y normaliza los GLB por forma para el probador.
// El manifest (/glasses/manifest.json) define archivo, rotación, offset vertical
// y qué materiales son cristales. Si no hay manifest, se intenta <forma>.glb.
// El grupo devuelto tiene transform identidad en la raíz para que GlassesAR
// pueda aplicarle la pose de la cabeza sin perder la normalización interna.
import * as THREE from "three";
import { clone as cloneWithSkeleton } from "three/addons/utils/SkeletonUtils.js";
import { frameColorHex, frameMaterialProfile, isDarkColor, lensKind, LENS_KIND, secondaryMetalAccentHex } from "./frameStyle.js";
import { lensPreset, mixLensColor } from "./lensStyle.js";
import { applySurfaceDetail } from "./surfaceTextures.js";
import { setupStudioEnvironment, disposeStudioEnvironment, addStudioLights } from "./studioEnvironment.js";
import { loadGlbManifest } from "../../lib/glbModels.js";
import { loadStockManifest } from "../../lib/stockCatalog.js";

const DEFAULT_WIDTH = 2.1; // ancho total de montura en unidades IPD

const gltfCache = new Map();
const lumaCache = new Map();

const deg = (v) => (Number(v) || 0) * Math.PI / 180;

export async function loadManifest() {
  return loadGlbManifest();
}

/**
 * @typedef {Object} GlbEntry
 * @property {string} id
 * @property {string} forma
 * @property {string} url
 * @property {number[]} rot
 * @property {number} y
 * @property {number|null} targetWidth
 * @property {number} scale
 * @property {string[]} lensMaterials
 * @property {number} lensOpacity
 * @property {string[]} frameMaterials
 * @property {string} frameColor
 * @property {string} frameMaterial
 * @property {string} frameTint
 * @property {string} source
 * @property {string} title
 * @property {string} author
 * @property {string} author_url
 * @property {string} source_url
 * @property {string} license
 * @property {string} license_url
 */

function normalizeEntry(modelId, raw) {
  if (!raw) return null;
  const forma = raw.forma || modelId;
  const file = String(raw.file || `${forma}.glb`);
  // `file` puede ser relativo a /glasses/, una ruta absoluta del sitio o una
  // URL completa (stock GPV en Cloudflare R2).
  const baseUrl = /^https?:\/\//i.test(file)
    ? file
    : (file.startsWith("/") ? file : `/glasses/${file}`);
  // Los GLB conservan el nombre al cambiar geometría; la query evita que el
  // service worker o la caché HTTP sigan sirviendo el modelo anterior.
  const version = String(raw.version || raw.modified || "");
  const sep = baseUrl.includes("?") ? "&" : "?";
  const url = version ? `${baseUrl}${sep}v=${encodeURIComponent(version)}` : baseUrl;
  return {
    id: modelId,
    forma,
    url,
    rot: Array.isArray(raw.rot) ? raw.rot : [0, 0, 0],
    y: Number(raw.y) || 0,
    targetWidth: Number(raw.targetWidth) || null,
    scale: Number(raw.scale) || 1,
    lensMaterials: Array.isArray(raw.lensMaterials) ? raw.lensMaterials.map(String) : [],
    lensContours: Array.isArray(raw.lensContours) ? raw.lensContours : null,
    lensOpacity: raw.lensOpacity != null ? Number(raw.lensOpacity) : 0.16,
    frameMaterials: Array.isArray(raw.frameMaterials) ? raw.frameMaterials.map(String) : [],
    frameColor: raw.frameColor || "",
    frameMaterial: raw.frameMaterial || "",
    frameTint: raw.frameTint || "",
    source: raw.source || "",
    title: raw.title || "",
    author: raw.author || "",
    author_url: raw.author_url || "",
    source_url: raw.source_url || "",
    license: raw.license || "",
    license_url: raw.license_url || "",
  };
}

export async function getGlbEntry(forma) {
  if (!forma) return null;
  const manifest = await loadManifest();
  // `forma` puede ser el id de un modelo del catálogo (`models`) o una forma.
  const raw = manifest?.models?.[forma] || manifest?.[forma];
  if (raw) return normalizeEntry(forma, raw);
  // Stock GPV (R2): solo se descarga su manifiesto si el id no está en el local.
  const stock = await loadStockManifest();
  const stockRaw = stock?.models?.[forma];
  if (stockRaw) return normalizeEntry(forma, stockRaw);
  // Compatibilidad con la convención anterior: public/glasses/<forma>.glb.
  // Solo se prueba si el manifest no tiene ninguna forma declarada.
  const forms = Object.keys(manifest || {}).filter(
    (k) => !k.startsWith("_") && k !== "models",
  );
  if (forms.length) return null;
  const url = `/glasses/${forma}.glb`;
  try {
    const r = await fetch(url, { method: "HEAD" });
    if (r.ok) {
      return normalizeEntry(forma, { file: `${forma}.glb` });
    }
  } catch { /* sin red: se sigue con la resolución por manifest */ }
  return null;
}

export async function glbDisponible(forma) {
  return !!(await getGlbEntry(forma));
}

/**
 * Carga (con caché) el GLB de una forma o de un modelo del catálogo.
 * @param {string} [forma] id de modelo (`models`) o forma
 * @returns {Promise<null|{gltf: import("three/addons/loaders/GLTFLoader.js").GLTF, entry: GlbEntry}>}
 */
export async function loadGlb(forma) {
  if (!forma) return null;
  if (gltfCache.has(forma)) return gltfCache.get(forma);
  const p = (async () => {
    const entry = await getGlbEntry(forma);
    if (!entry) return null;
    // Import dinámico: GLTFLoader queda en un chunk aparte del bundle del Scanner.
    const { GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js");
    const gltf = await new GLTFLoader().loadAsync(entry.url);
    return { gltf, entry };
  })();
  gltfCache.set(forma, p);
  try {
    return await p;
  } catch (err) {
    gltfCache.delete(forma);
    throw err;
  }
}

function lensTint(tint, baseOpacity) {
  const preset = lensPreset(tint);
  const color = new THREE.Color(mixLensColor(preset.color, preset.intensity));
  switch (lensKind(tint)) {
    case LENS_KIND.SUN:
    case LENS_KIND.PHOTOCHROMIC:
    case LENS_KIND.BLUE:
    case LENS_KIND.PROGRESSIVE:
      return { color: color.getHex(), opacity: preset.opacity };
    default:
      return { color: color.getHex(), opacity: baseOpacity };
  }
}

/**
 * Silueta del lente según la forma de la montura. Se construye en un cuadrado
 * de 1 × 1 y luego se escala al tamaño óptico real.
 */
function lensShape(forma) {
  const shape = new THREE.Shape();
  if (forma === "redondo" || forma === "oval") {
    shape.absellipse(0, 0, 0.5, 0.5, 0, Math.PI * 2, false, 0);
    return shape;
  }
  if (forma === "aviador") {
    shape.moveTo(-0.5, 0.28);
    shape.quadraticCurveTo(-0.46, 0.5, 0, 0.5);
    shape.quadraticCurveTo(0.46, 0.5, 0.5, 0.28);
    shape.quadraticCurveTo(0.48, -0.12, 0.14, -0.48);
    shape.quadraticCurveTo(0, -0.56, -0.14, -0.48);
    shape.quadraticCurveTo(-0.48, -0.12, -0.5, 0.28);
    return shape;
  }
  if (forma === "wayfarer") {
    // Fondo curvado: el rectángulo plano dejaba un borde visible dentro del aro.
    shape.moveTo(-0.5, 0.12);
    shape.quadraticCurveTo(-0.48, 0.5, 0, 0.5);
    shape.quadraticCurveTo(0.48, 0.5, 0.5, 0.12);
    shape.quadraticCurveTo(0.46, -0.32, 0.12, -0.48);
    shape.quadraticCurveTo(0, -0.54, -0.12, -0.48);
    shape.quadraticCurveTo(-0.46, -0.32, -0.5, 0.12);
    return shape;
  }
  if (forma === "hexagonal") {
    shape.moveTo(-0.32, 0.5);
    shape.lineTo(0.32, 0.5);
    shape.lineTo(0.5, 0.08);
    shape.lineTo(0.34, -0.5);
    shape.lineTo(-0.34, -0.5);
    shape.lineTo(-0.5, 0.08);
    shape.closePath();
    return shape;
  }
  // Rectangular y cuadrado: rectángulo redondeado.
  const r = 0.18;
  shape.moveTo(-0.5 + r, -0.5);
  shape.lineTo(0.5 - r, -0.5);
  shape.quadraticCurveTo(0.5, -0.5, 0.5, -0.5 + r);
  shape.lineTo(0.5, 0.5 - r);
  shape.quadraticCurveTo(0.5, 0.5, 0.5 - r, 0.5);
  shape.lineTo(-0.5 + r, 0.5);
  shape.quadraticCurveTo(-0.5, 0.5, -0.5, 0.5 - r);
  shape.lineTo(-0.5, -0.5 + r);
  shape.quadraticCurveTo(-0.5, -0.5, -0.5 + r, -0.5);
  return shape;
}

/** Medidas del lente en unidades del modelo ya normalizado. */
function lensLayout(frame, targetWidth, forma) {
  const total = Number(frame?.ancho_total_mm) || 0;
  const width = Number(frame?.A_mm) || 0;
  const height = Number(frame?.B_mm) || 0;
  const bridge = Number(frame?.D_mm) || 0;
  if (total > 0 && width > 0 && height > 0) {
    // Un pequeño inset evita que el lente transparente sobresalga del aro
    // (los modelos no siempre respetan exactamente A/B del catálogo).
    const curved = forma === "aviador" || forma === "redondo" || forma === "oval";
    const insetH = curved ? 0.95 : forma === "wayfarer" ? 0.78 : 0.82;
    const insetW = forma === "aviador" ? 0.97 : 0.96;
    return {
      lensW: targetWidth * (width / total) * insetW,
      lensH: targetWidth * (height / total) * insetH,
      cx: targetWidth * ((width + bridge) / 2 / total),
      cy: curved ? 0 : targetWidth * (forma === "wayfarer" ? 0.045 : 0.012),
    };
  }
  const lensW = targetWidth * (forma === "redondo" ? 0.42 : 0.36);
  const ratio = forma === "redondo" ? 1 : forma === "aviador" ? 0.72 : forma === "wayfarer" ? 0.58 : 0.64;
  return { lensW, lensH: lensW * ratio, cx: targetWidth * 0.25, cy: forma === "wayfarer" ? targetWidth * 0.01 : 0 };
}

/**
 * Recolecta vértices del frente óptico de `outer` (excluye patillas traseras).
 *
 * Devuelve `{ all, rim }`: `all` es cualquier malla frontal (para encajar el
 * plano Z del cristal) y `rim` solo las mallas de aro cuando el modelo las
 * nombra (`Rim_L`, `Rim_Left_1`, `FrontRim_Right`, `BrowRim_L`, `BrowBar_L`,
 * `WireRim_L`, `Nylon_L`, `Rims`, …), de modo que ni el puente ni las plaquetas
 * de nariz contaminan la medida de la abertura.
 */
function collectFrontRimVertices(outer, box) {
  const all = [];
  const rim = [];
  const size = box.getSize(new THREE.Vector3());
  const zMin = box.max.z - Math.max(size.z * 0.22, 0.03);
  const v = new THREE.Vector3();
  outer.updateMatrixWorld(true);
  outer.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.visible || !o.geometry?.attributes?.position) return;
    if (o.userData?.isLens) return;
    const isRim = /(rim|nylon|browbar)/i.test(String(o.name || ""));
    const pos = o.geometry.attributes.position;
    // Muestras densas (toda la malla en modelos ligeros o paso corto en pesados)
    const step = pos.count > 12000 ? Math.ceil(pos.count / 6000) : 1;
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (v.z < zMin) continue;
      const p = [v.x, v.y, v.z];
      all.push(p);
      if (isRim) rim.push(p);
    }
  });
  return { all, rim };
}

/**
 * Ajusta un plano suave Z(x, y) = z0 + sx*(x - cx) + sy*(y - cy) usando los
 * vértices del aro frontal cercanos al contorno, manteniendo la superficie del
 * cristal ópticamente plana (sin facetas) y alineada a la inclinación real de cada ojo.
 */
function fitContourRimPlane(points, frontVerts, targetWidth) {
  const n = points.length || 1;
  const cx = points.reduce((s, p) => s + p[0], 0) / n;
  const cy = points.reduce((s, p) => s + p[1], 0) / n;
  if (!frontVerts.length) return () => -0.012;

  const maxR2 = Math.pow(targetWidth * 0.08, 2);
  const samples = [];
  for (const [px, py] of points) {
    let bestD2 = Infinity;
    let bestZ = null;
    const nearZ = [];
    for (let i = 0; i < frontVerts.length; i++) {
      const [vx, vy, vz] = frontVerts[i];
      const dx = vx - px;
      const dy = vy - py;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestZ = vz;
      }
      if (d2 <= maxR2) nearZ.push(vz);
    }
    let zVal = bestZ;
    if (nearZ.length > 0) {
      nearZ.sort((a, b) => a - b);
      zVal = nearZ[Math.floor(nearZ.length * 0.5)];
    }
    if (Number.isFinite(zVal)) samples.push([px - cx, py - cy, zVal]);
  }
  if (!samples.length) return () => -0.012;

  const meanZ = samples.reduce((s, p) => s + p[2], 0) / samples.length;
  let sxx = 0;
  let syy = 0;
  let sxz = 0;
  let syz = 0;
  for (const [dx, dy, z] of samples) {
    sxx += dx * dx;
    syy += dy * dy;
    sxz += dx * (z - meanZ);
    syz += dy * (z - meanZ);
  }
  const slopeX = sxx > 1e-6 ? Math.max(-0.45, Math.min(0.45, sxz / sxx)) : 0;
  const slopeY = syy > 1e-6 ? Math.max(-0.35, Math.min(0.35, syz / syy)) : 0;
  return (x, y) => meanZ + slopeX * (x - cx) + slopeY * (y - cy);
}

/** Sectores angulares de la envolvente del aro (resolución ≈ 5°). */
const RIM_SECTORS = 72;

const rimSector = (angle) =>
  Math.min(RIM_SECTORS - 1, Math.max(0, Math.floor(((angle + Math.PI) / (Math.PI * 2)) * RIM_SECTORS)));

const rimAngle = (s) => -Math.PI + ((s + 0.5) / RIM_SECTORS) * Math.PI * 2;

/** Interpola los sectores sin vértices a partir de sus vecinos. */
function fillRimSectors(arr, seen) {
  for (let i = 0; i < RIM_SECTORS; i++) {
    if (seen[i]) continue;
    let prev = -1;
    let next = -1;
    for (let d = 1; d < RIM_SECTORS; d++) {
      if (prev < 0 && seen[(i - d + RIM_SECTORS) % RIM_SECTORS]) prev = (i - d + RIM_SECTORS) % RIM_SECTORS;
      if (next < 0 && seen[(i + d) % RIM_SECTORS]) next = (i + d) % RIM_SECTORS;
      if (prev >= 0 && next >= 0) break;
    }
    if (prev < 0 || next < 0) return false;
    const span = (next - prev + RIM_SECTORS) % RIM_SECTORS || 1;
    const at = (i - prev + RIM_SECTORS) % RIM_SECTORS;
    arr[i] = arr[prev] + (arr[next] - arr[prev]) * (at / span);
  }
  return true;
}

/** Mediana circular de 3: quita vértices sueltos (remaches, bisagras) sin
 *  redondear las esquinas de la abertura. */
function smoothRimSectors(arr) {
  const out = arr.slice();
  for (let i = 0; i < RIM_SECTORS; i++) {
    const a = arr[(i - 1 + RIM_SECTORS) % RIM_SECTORS];
    const b = arr[i];
    const c = arr[(i + 1) % RIM_SECTORS];
    out[i] = Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
  }
  return out;
}

/**
 * Descarta los sectores que solo traen el canto exterior del tubo: ahí
 * `rimIn` es en realidad el borde exterior y no la abertura, lo que haría
 * sobresalir el lente. Se detecta porque el tubo mide casi cero.
 */
function dropOuterOnlySectors(rimIn, rimOut, seen, minTube) {
  const tubes = [];
  for (let s = 0; s < RIM_SECTORS; s++) {
    if (seen[s] && rimOut[s] > 0) tubes.push(rimOut[s] - rimIn[s]);
  }
  if (tubes.length < RIM_SECTORS * 0.3) return seen;
  tubes.sort((a, b) => a - b);
  const median = tubes[Math.floor(tubes.length / 2)];
  if (!(median > minTube)) return seen;
  const refined = seen.slice();
  const cut = Math.min(median * 0.3, minTube * 1.5);
  for (let s = 0; s < RIM_SECTORS; s++) {
    if (refined[s] && rimOut[s] > 0 && rimOut[s] - rimIn[s] < cut) refined[s] = false;
  }
  return refined;
}

/**
 * Reubica un contorno de lente sobre la abertura real del aro medida en el GLB.
 *
 * El manifiesto normaliza el contorno por el ancho total del frente, pero el
 * modelo se escala contra su caja frontal (tubo del aro y bisagras incluidos),
 * así que el cristal salía ~12 % mayor que la abertura y sobresalía por las
 * esquinas en el visor 3D, el probador y el informe. Aquí se mide el borde
 * interior del aro del propio modelo y cada punto del contorno se proyecta
 * radialmente sobre esa medida: el lente llena la abertura sin holgura ni
 * protrusión, sin depender de la normalización del catálogo.
 *
 * Devuelve `null` cuando el aro no se puede medir con fiabilidad (muy pocos
 * vértices, sectores vacíos o una abertura inverosímil); en ese caso el
 * llamador conserva el ajuste anterior.
 *
 * @param {[number, number][]} pts contorno ya escalado a unidades del modelo
 * @param {[number, number, number][]} frontVerts vértices frontales del marco
 * @returns {[number, number][] | null}
 */
function fitContourToRimOpening(pts, frontVerts) {
  const n = pts?.length || 0;
  if (n < 3 || !Array.isArray(frontVerts) || frontVerts.length < 64) return null;

  let lx = 0;
  let ly = 0;
  for (const p of pts) {
    lx += p[0];
    ly += p[1];
  }
  lx /= n;
  ly /= n;
  let rLens = 0;
  for (const p of pts) rLens = Math.max(rLens, Math.hypot(p[0] - lx, p[1] - ly));
  if (!(rLens > 1e-6)) return null;
  // El contorno de un ojo queda a un lado del eje de simetría de la montura.
  const side = lx < 0 ? -1 : 1;

  /** Envolvente interior/exterior del aro visto desde (ox, oy). */
  const measure = (ox, oy) => {
    const rimIn = new Array(RIM_SECTORS).fill(Infinity);
    const rimOut = new Array(RIM_SECTORS).fill(0);
    const seen = new Array(RIM_SECTORS).fill(false);
    let used = 0;
    for (let i = 0; i < frontVerts.length; i++) {
      const dx = frontVerts[i][0] - ox;
      const dy = frontVerts[i][1] - oy;
      // Fuera de este ojo: el puente y el aro opuesto solo ensucian la medida.
      if (dx * -side > rLens) continue;
      const r = Math.hypot(dx, dy);
      if (r < rLens * 0.35 || r > rLens * 1.6) continue;
      const s = rimSector(Math.atan2(dy, dx));
      used++;
      seen[s] = true;
      if (r < rimIn[s]) rimIn[s] = r;
      if (r > rimOut[s]) rimOut[s] = r;
    }
    return { rimIn, rimOut, seen: dropOuterOnlySectors(rimIn, rimOut, seen, rLens * 0.012), used };
  };

  let env = measure(lx, ly);
  if (env.used < 64) return null;

  // Primer paso desde el centro del contorno; el centro real del bucle del aro
  // se estima con los puntos del borde interior y se vuelve a medir desde ahí.
  const innerCenter = (e, ox, oy) => {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let s = 0; s < RIM_SECTORS; s++) {
      if (!e.seen[s]) continue;
      const a = rimAngle(s);
      const x = ox + e.rimIn[s] * Math.cos(a);
      const y = oy + e.rimIn[s] * Math.sin(a);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    return Number.isFinite(minX) ? [(minX + maxX) / 2, (minY + maxY) / 2] : null;
  };

  const first = innerCenter(env, lx, ly);
  if (!first) return null;
  env = measure(first[0], first[1]);
  const measured = env.seen.filter(Boolean).length;
  if (env.used < 64 || measured < RIM_SECTORS * 0.6) return null;
  if (!fillRimSectors(env.rimIn, env.seen) || !fillRimSectors(env.rimOut, env.seen)) return null;
  const rimIn = smoothRimSectors(env.rimIn);
  const rimOut = smoothRimSectors(env.rimOut);

  // Abertura y tubo: una medida sin tubo o demasiado gruesa no es un aro.
  let openW = 0;
  let openH = 0;
  let openMinX = Infinity;
  let openMaxX = -Infinity;
  let openMinY = Infinity;
  let openMaxY = -Infinity;
  const tubes = [];
  for (let s = 0; s < RIM_SECTORS; s++) {
    const a = rimAngle(s);
    const x = first[0] + rimIn[s] * Math.cos(a);
    const y = first[1] + rimIn[s] * Math.sin(a);
    openMinX = Math.min(openMinX, x);
    openMaxX = Math.max(openMaxX, x);
    openMinY = Math.min(openMinY, y);
    openMaxY = Math.max(openMaxY, y);
    tubes.push(rimOut[s] - rimIn[s]);
  }
  openW = openMaxX - openMinX;
  openH = openMaxY - openMinY;
  if (!(openW > 0) || !(openH > 0)) return null;
  tubes.sort((a, b) => a - b);
  const tube = tubes[Math.floor(tubes.length / 2)];
  if (!(tube > 0) || tube > Math.min(openW, openH) * 0.45) return null;

  // El lente y la abertura deben tener un tamaño comparable: si no, la medida
  // apunta a otra geometría y conviene conservar el ajuste anterior.
  let lensMinX = Infinity;
  let lensMaxX = -Infinity;
  let lensMinY = Infinity;
  let lensMaxY = -Infinity;
  for (const p of pts) {
    lensMinX = Math.min(lensMinX, p[0]);
    lensMaxX = Math.max(lensMaxX, p[0]);
    lensMinY = Math.min(lensMinY, p[1]);
    lensMaxY = Math.max(lensMaxY, p[1]);
  }
  const areaRatio = (openW * openH) / Math.max((lensMaxX - lensMinX) * (lensMaxY - lensMinY), 1e-9);
  if (areaRatio < 0.45 || areaRatio > 1.5) return null;

  const fitted = [];
  let ok = 0;
  for (const p of pts) {
    const dx = p[0] - first[0];
    const dy = p[1] - first[1];
    const r = Math.hypot(dx, dy);
    const target = rimIn[rimSector(Math.atan2(dy, dx))];
    if (!(r > 1e-9) || !(target > 0)) return null;
    // Un punto muy alejado de su destino indica geometría ajena al aro.
    const ratio = target / r;
    if (ratio < 0.6 || ratio > 1.6) return null;
    if (ratio >= 0.65 && ratio <= 1.35) ok++;
    fitted.push([first[0] + (dx * target) / r, first[1] + (dy * target) / r]);
  }
  return ok >= pts.length * 0.9 ? fitted : null;
}

/**
 * Calibra las propiedades ópticas físicas (reflejo de estudio, recubrimiento
 * antirreflejo AR/Crizal o brillo polarizado) sobre un material de cristal.
 * Compartida por `GlassesGLB`, `Frame3D` y `FramePreview3D` para que todos los
 * escenarios y sliders en tiempo real conserven presencia de vidrio real.
 */
export function applyOpticalLensMaterial(material, color, opacity, tint = "monofocal") {
  if (!material) return material;
  const op = Math.max(0.02, Math.min(0.95, Number(opacity) || 0.16));
  const kind = lensKind(tint);
  const isBlue = kind === LENS_KIND.BLUE;
  const isSun = kind === LENS_KIND.SUN || op >= 0.52;
  const isMedium = !isSun && op > 0.28;

  if (material.color && color != null) {
    if (color instanceof THREE.Color) material.color.copy(color);
    else material.color.set(color);
  }
  material.transparent = true;
  material.premultipliedAlpha = false;
  material.opacity = op;
  material.depthWrite = false;
  material.side = THREE.DoubleSide;
  material.roughness = isSun ? 0.02 : 0.012;
  material.metalness = 0;

  if (material.isMeshPhysicalMaterial) {
    material.clearcoat = 1;
    material.clearcoatRoughness = 0.015;
    material.ior = 1.56;
    material.specularIntensity = 1;
    material.sheen = 0;
    if (isSun) {
      material.envMapIntensity = 2.65;
      material.iridescence = 0.16;
      material.iridescenceIOR = 1.34;
      material.iridescenceThicknessRange = [240, 380];
      material.specularColor = new THREE.Color(0xffffff);
    } else if (isBlue) {
      material.envMapIntensity = 2.15;
      material.iridescence = 0.62;
      material.iridescenceIOR = 1.33;
      material.iridescenceThicknessRange = [150, 260];
      material.specularColor = new THREE.Color(0xd4e6ff);
    } else if (isMedium) {
      material.envMapIntensity = 2.35;
      material.iridescence = 0.28;
      material.iridescenceIOR = 1.32;
      material.iridescenceThicknessRange = [210, 340];
      material.specularColor = new THREE.Color(0xf4f9ff);
    } else {
      // Cristal óptico nítido sobre los ojos (sin velo blanco) + reflejo curvo AR sutil.
      material.envMapIntensity = 2.05;
      material.iridescence = 0.56;
      material.iridescenceIOR = 1.31;
      material.iridescenceThicknessRange = [220, 340];
      material.specularColor = new THREE.Color(0xdffef2);
    }
  }
  material.needsUpdate = true;
  return material;
}

/**
 * Construye una malla de lente óptico tipo menisco (curvatura base esférica
 * suave ~5 dioptrías) subdividida en anillos concéntricos desde el centroide
 * hasta el contorno exacto del aro. El borde exterior conserva Δz = 0 exacto
 * sobre `zAt(x, y)` para mantener el sellado 1:1 con el aro sin huecos ni
 * protrusiones, mientras las normales curvas capturan el barrido real de la luz.
 *
 * @param {[number, number][]} rawPts
 * @param {(x: number, y: number) => number} zAt
 * @param {number} targetWidth
 */
function buildMeniscusLensGeometry(rawPts, zAt, targetWidth) {
  const clean = [];
  for (const p of rawPts) {
    if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 1e-6) {
      clean.push([p[0], p[1]]);
    }
  }
  if (clean.length > 2) {
    const first = clean[0];
    const last = clean[clean.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1e-6) clean.pop();
  }
  const n = clean.length;
  if (n < 3) return null;

  // Garantiza sentido antihorario (normales siempre hacia +Z, cara frontal).
  let area2 = 0;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = clean[i];
    const [x1, y1] = clean[(i + 1) % n];
    area2 += x0 * y1 - x1 * y0;
  }
  const pts = area2 < 0 ? clean.slice().reverse() : clean;

  let cx = 0;
  let cy = 0;
  for (const [x, y] of pts) {
    cx += x;
    cy += y;
  }
  cx /= n;
  cy /= n;

  let rMax = 0;
  for (const [x, y] of pts) rMax = Math.max(rMax, Math.hypot(x - cx, y - cy));
  const domeDepth = Math.min(rMax * 0.14, targetWidth * 0.032);
  const RINGS = 6;

  // Vértice 0 = centro del menisco; luego RINGS anillos de n vértices cada uno.
  const vertCount = 1 + RINGS * n;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  positions[0] = cx;
  positions[1] = cy;
  positions[2] = zAt(cx, cy) + domeDepth;
  uvs[0] = 0.5;
  uvs[1] = 0.5;

  const invSpan = 1 / Math.max(rMax * 2, 1e-6);
  let vIdx = 1;
  for (let ring = 1; ring <= RINGS; ring++) {
    const frac = ring / RINGS;
    // Espaciado suavizado cerca del borde para gradiente especular continuo.
    const t = ring === RINGS ? 1 : Math.sin(frac * (Math.PI / 2));
    const dz = domeDepth * (1 - t * t);
    for (let i = 0; i < n; i++) {
      const px = cx + (pts[i][0] - cx) * t;
      const py = cy + (pts[i][1] - cy) * t;
      const pz = zAt(px, py) + dz;
      positions[vIdx * 3] = px;
      positions[vIdx * 3 + 1] = py;
      positions[vIdx * 3 + 2] = pz;
      uvs[vIdx * 2] = 0.5 + (px - cx) * invSpan;
      uvs[vIdx * 2 + 1] = 0.5 + (py - cy) * invSpan;
      vIdx++;
    }
  }

  const indices = [];
  // Abanico central (centro -> anillo 1).
  for (let i = 0; i < n; i++) {
    const a = 1 + i;
    const b = 1 + ((i + 1) % n);
    indices.push(0, a, b);
  }
  // Cuadriláteros entre anillos consecutivos (anillo k -> anillo k+1).
  for (let ring = 1; ring < RINGS; ring++) {
    const baseA = 1 + (ring - 1) * n;
    const baseB = 1 + ring * n;
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      const a0 = baseA + i;
      const a1 = baseA + next;
      const b0 = baseB + i;
      const b1 = baseB + next;
      indices.push(a0, b0, b1);
      indices.push(a0, b1, a1);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Lente recreado por la app: el GLB ya no trae cristal. Dos mallas menisco
 * ajustadas al aro y curvatura frontal real del modelo con reflejos ópticos AR
 * y el color/intensidad/opacidad que luego actualiza `Frame3D.setLensStyle`.
 */
function buildGeneratedLenses(outer, box, frame, entry, targetWidth, tint, forma) {
  const { color, opacity } = lensTint(tint, entry?.lensOpacity ?? 0.16);
  const material = applyOpticalLensMaterial(new THREE.MeshPhysicalMaterial(), color, opacity, tint);
  const group = new THREE.Group();
  const collected = outer && !box.isEmpty() ? collectFrontRimVertices(outer, box) : { all: [], rim: [] };
  const frontVerts = collected.all;
  // Para medir la abertura manda el aro nombrado; si el modelo no lo declara,
  // se usa cualquier malla frontal (los GLB antiguos solo tienen nombres genéricos).
  const rimVerts = collected.rim.length >= 64 ? collected.rim : collected.all;

  // Contornos extraídos de la abertura real del marco (manifest). Son la
  // opción exacta: el lente sigue el aro, no una forma genérica.
  const contours = entry?.lensContours;
  if (Array.isArray(contours) && contours.length === 2) {
    for (const contour of contours) {
      if (!Array.isArray(contour) || contour.length < 3) continue;
      const cx = contour.reduce((sum, p) => sum + Number(p[0]), 0) / contour.length;
      const cy = contour.reduce((sum, p) => sum + Number(p[1]), 0) / contour.length;
      const isAcetateRim = /acetat|pasta|carey/i.test(String(entry?.frameMaterial || frame?.material || ""))
        && forma !== "wayfarer";
      const expand = isAcetateRim ? 1.032 : 1.02;
      /** @type {[number, number][]} */
      const scaledPts = contour.map(([x, y]) => [
        (cx + (Number(x) - cx) * expand) * targetWidth,
        (cy + (Number(y) - cy) * expand) * targetWidth,
      ]);
      // Ajuste al aro medido: corrige a la vez la escala y el descentrado del
      // contorno normalizado. Si el aro no se puede medir, se usa `scaledPts`.
      const fittedPts = fitContourToRimOpening(scaledPts, rimVerts) || scaledPts;
      const zAt = fitContourRimPlane(fittedPts, frontVerts, targetWidth);
      const geom = buildMeniscusLensGeometry(fittedPts, zAt, targetWidth);
      if (!geom) continue;
      const isRimlessFrame = !rimVerts.length;
      const lensMat = isRimlessFrame ? material.clone() : material;
      if (isRimlessFrame && (lensMat.opacity ?? 0) < 0.26) {
        lensMat.opacity = 0.26;
        lensMat.color = new THREE.Color("#cbd5e1");
        lensMat.iridescence = 0.52;
      }
      const mesh = new THREE.Mesh(geom, lensMat);
      mesh.userData.isLens = true;
      mesh.userData.generatedLens = true;
      group.add(mesh);
      if (isRimlessFrame) {
        // Canto pulido óptico sutil para que los cristales al aire (rimless) sean legibles sobre fondo blanco y rostro.
        const edgePts = fittedPts.map(([px, py]) => new THREE.Vector3(px, py, zAt(px, py) + 0.001));
        const edgeGeom = new THREE.BufferGeometry().setFromPoints(edgePts);
        const edgeMat = new THREE.LineBasicMaterial({
          color: 0x64748b,
          transparent: true,
          opacity: 0.72,
        });
        const edgeLoop = new THREE.LineLoop(edgeGeom, edgeMat);
        edgeLoop.userData.isLens = true;
        edgeLoop.userData.generatedLens = true;
        group.add(edgeLoop);
      }
    }
    if (group.children.length >= 2) return group;
    group.clear();
  }

  const layout = lensLayout(frame, targetWidth, forma);
  const shapePts = lensShape(forma).getSpacedPoints(48);
  for (const sign of [-1, 1]) {
    const ox = sign * layout.cx;
    const oy = layout.cy || 0;
    /** @type {[number, number][]} */
    const worldPts = shapePts.map((p) => [
      ox + p.x * layout.lensW * 1.015,
      oy + p.y * layout.lensH * 1.015,
    ]);
    const zAt = fitContourRimPlane(worldPts, frontVerts, targetWidth);
    const geom = buildMeniscusLensGeometry(worldPts, zAt, targetWidth);
    if (!geom) continue;
    const mesh = new THREE.Mesh(geom, material);
    mesh.userData.isLens = true;
    mesh.userData.generatedLens = true;
    group.add(mesh);
  }
  return group;
}

/**
 * Promedio de luminancia de una textura de color base. Sirve para decidir si
 * el mapa horneado es casi negro: en ese caso el tinte del catálogo no se ve
 * (multiplicar por negro da negro) y conviene reemplazarlo conservando los
 * mapas de normal/rugosidad. Se muestrea 8×8 y se cachea por textura.
 */
function baseMapLuma(texture) {
  const image = texture?.image;
  if (!image || typeof document === "undefined") return null;
  if (lumaCache.has(texture.uuid)) return lumaCache.get(texture.uuid);
  let luma = null;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 8;
    canvas.height = 8;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(image, 0, 0, 8, 8);
    const data = ctx.getImageData(0, 0, 8, 8).data;
    let sum = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 8) continue;
      sum += 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
      count += 1;
    }
    if (count) luma = sum / count / 255;
  } catch { /* textura no legible: se conserva el mapa */ }
  lumaCache.set(texture.uuid, luma);
  return luma;
}

/** Convierte un material estándar en físico conservando mapas y color. */
function ensurePhysical(material) {
  if (material.isMeshPhysicalMaterial) return material;
  const physical = new THREE.MeshPhysicalMaterial();
  // copy() de MeshPhysicalMaterial espera props físicas que un estándar no
  // tiene; el copy de MeshStandardMaterial sí copia mapas/color con seguridad.
  THREE.MeshStandardMaterial.prototype.copy.call(physical, material);
  physical.defines = { STANDARD: "", PHYSICAL: "" };
  physical.name = material.name;
  physical.userData = { ...material.userData };
  material.dispose();
  return physical;
}

function shouldDropBaseMap(material, colorHex, darkTarget, forceReplace) {
  if (!material.map || !colorHex) return false;
  if (forceReplace) return true;
  if (darkTarget) return false; // negro sobre negro: el mapa aporta veta
  const luma = baseMapLuma(material.map);
  return luma != null && luma < 0.16;
}

function cloneFrameMaterial(source, profile, colorHex, dropMap, isEntryCrystal = false, preserveNativeFinish = false) {
  // Los armazones se construyen siempre en físico: además del clearcoat,
  // habilita ior/specular/sheen y anisotropía para el metal cepillado.
  const hadBakedMap = Boolean(source.map) && !dropMap;
  const isNativeCrystal = Boolean(
    isEntryCrystal
    || source.transmission > 0
    || (source.transparent && (source.opacity ?? 1) < 0.99),
  );
  let m = ensurePhysical(source.clone());
  // Los marcos son superficies finas: sin DoubleSide, al girar la cabeza el
  // lado derecho puede desaparecer por backface culling.
  m.side = THREE.DoubleSide;
  if (dropMap) m.map = null;
  // Micro-textura procedural (grano, veta, cepillado) cuando el GLB no la trae.
  applySurfaceDetail(m, profile, { forceMap: profile.finish === "carey" && !hadBakedMap });
  if (colorHex && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(colorHex) && m.color) {
    m.color.set(colorHex);
    // El mapa de carey (horneado del GLB o procedural Habana multicapa) ya aporta
    // vetas espresso y ventanas ámbar: acercar el tinte al blanco para no apagarlo.
    if (profile.finish === "carey" && m.map) {
      m.color.lerp(new THREE.Color(0xffffff), hadBakedMap ? 0.72 : 0.86);
    }
  } else if (preserveNativeFinish && profile.finish === "carey" && m.map && m.color) {
    // Carey nativo sin tinte manual: dejar lucir las ventanas ámbar y vetas espresso.
    m.color.lerp(new THREE.Color(0xffffff), 0.88);
  }
  // Respeta metalnessMap / roughnessMap cuando el GLB ya los trae horneados.
  // Si preserveNativeFinish=true (vista original del GLB), conserva el color
  // calibrado del GLB y eleva el acabado físico a calidad de estudio óptico.
  if (!preserveNativeFinish) {
    if ("metalness" in m && !m.metalnessMap) m.metalness = profile.metalness;
    if ("roughness" in m && (!m.roughnessMap || m.userData?._procRoughnessMap)) m.roughness = profile.roughness;
    if ("clearcoat" in m) {
      m.clearcoat = profile.clearcoat;
      m.clearcoatRoughness = profile.clearcoatRoughness;
    }
  } else {
    if ("roughness" in m && (!m.roughnessMap || m.userData?._procRoughnessMap)) {
      if (profile.finish === "matte") {
        m.roughness = Math.max(m.roughness ?? 0.62, 0.64);
      } else if (profile.finish === "metal" || (m.metalness ?? 0) > 0.5) {
        m.roughness = Math.min(m.roughness ?? 0.18, 0.17);
      } else if (profile.finish === "carey") {
        m.roughness = Math.min(m.roughness ?? 0.16, 0.15);
      } else {
        m.roughness = Math.min(m.roughness ?? 0.2, 0.18);
      }
    }
    if ("metalness" in m && !m.metalnessMap && (profile.finish === "metal" || (m.metalness ?? 0) > 0.5)) {
      m.metalness = Math.max(m.metalness ?? 0.9, 0.96);
    }
    if ("clearcoat" in m) {
      if (profile.finish === "matte") {
        m.clearcoat = 0.04;
        m.clearcoatRoughness = 0.58;
      } else if (profile.finish === "metal" || (m.metalness ?? 0) > 0.5) {
        m.clearcoat = 0.22;
        m.clearcoatRoughness = 0.12;
      } else {
        m.clearcoat = Math.max(m.clearcoat ?? 0.86, 0.88);
        m.clearcoatRoughness = Math.min(m.clearcoatRoughness ?? 0.08, 0.07);
      }
    }
  }
  if ("envMapIntensity" in m) m.envMapIntensity = profile.envMapIntensity;
  if (isNativeCrystal) {
    // En WebGL sobre canvas transparente, `transmission > 0` dibuja un buffer
    // opaco; se convierte a transparencia alfa real + acabado cristal óptico.
    // Los modelos humo/transparentes de alta transmisión (como TG 629 Pasta)
    // mantienen opacidad 0.42; los cristales coloreados V3 (ruby, vino, azul)
    // conservan su alfa autoral (0.58–0.84) para no lavarse a pastel sobre blanco.
    const isHighTransSmoke = (source.transmission ?? 0) >= 0.8 && (source.opacity ?? 1) <= 0.58;
    const nativeOp = (source.transparent && source.opacity < 0.99 && !isHighTransSmoke)
      ? Math.max(0.42, Math.min(source.opacity, 0.86))
      : 0.42;
    if ("transmission" in m) m.transmission = 0;
    m.transparent = true;
    m.opacity = nativeOp;
    m.depthWrite = false;
    if ("roughness" in m && (!m.roughnessMap || m.userData?._procRoughnessMap)) m.roughness = 0.035;
    if ("clearcoat" in m) {
      m.clearcoat = 1;
      m.clearcoatRoughness = 0.025;
    }
    if ("ior" in m) m.ior = 1.54;
    if ("specularIntensity" in m) m.specularIntensity = 1;
    if ("envMapIntensity" in m) m.envMapIntensity = Math.max(m.envMapIntensity ?? 1, 1.85);
  } else if (profile.opacity != null) {
    m.transparent = true;
    m.opacity = profile.opacity;
  }
  m.userData = {
    ...m.userData,
    owned: true,
    ...(isNativeCrystal ? { nativeCrystal: true, nativeOpacity: m.opacity } : {}),
  };
  m.needsUpdate = true;
  return m;
}

/** Realza herrajes metálicos, plaquetas de silicona y filamentos nylon sin alterar el frente. */
function enhanceSecondaryMaterial(source, meshName, metalAccentHex = "") {
  const fullName = `${source?.name || ""} ${meshName || ""}`;
  const accent = ensurePhysical(source.clone());
  accent.side = THREE.DoubleSide;
  if (/nylon/i.test(fullName)) {
    accent.transparent = true;
    accent.opacity = 0.34;
    accent.roughness = 0.08;
    accent.clearcoat = 0.92;
    accent.clearcoatRoughness = 0.05;
    accent.depthWrite = false;
    accent.envMapIntensity = 1.3;
  } else if (/nosepad|nose_pad|plaqueta|silicone/i.test(fullName)) {
    accent.transparent = true;
    accent.opacity = 0.44;
    accent.roughness = 0.22;
    accent.clearcoat = 0.72;
    accent.clearcoatRoughness = 0.12;
    accent.ior = 1.43;
    accent.depthWrite = false;
    accent.envMapIntensity = 1.25;
  } else if (/hardware|hinge|corewire|core_.*metal|padarm|wirerim|screw|rivet|gold|metal/i.test(fullName) || (accent.metalness ?? 0) > 0.5) {
    applySurfaceDetail(accent, { finish: "metal" });
    if (metalAccentHex && accent.color && /hardware|hinge|wirerim|padarm|bridge/i.test(fullName)) {
      accent.color.set(metalAccentHex);
    }
    accent.metalness = Math.max(accent.metalness ?? 0.9, 0.96);
    accent.roughness = Math.min(accent.roughness ?? 0.18, 0.16);
    accent.clearcoat = 0.24;
    accent.clearcoatRoughness = 0.1;
    accent.envMapIntensity = Math.max(accent.envMapIntensity ?? 1, 1.85);
  } else {
    accent.envMapIntensity = Math.max(accent.envMapIntensity ?? 1, 1.25);
  }
  accent.userData = { ...accent.userData, owned: true, isSecondary: true };
  accent.needsUpdate = true;
  return accent;
}

/**
 * Aplica color y perfil PBR del catálogo a las mallas del armazón. Si el
 * manifest no declara `frameMaterials`, se tiñen todas las mallas que no sean
 * cristal, plaquetas ni superficies transparentes.
 */
function applyFrameTint(root, entry, frame) {
  const wanted = new Set(entry?.frameMaterials || []);
  const lenses = new Set(entry?.lensMaterials || []);
  const auto = wanted.size === 0;
  const rawEntryColor = String(entry?.frameColor || "").trim();
  const isHexEntry = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(rawEntryColor);
  // Los modelos del stock V3 (`Frame_Primary`) ya traen su color y acabado
  // principal calibrados en el GLB: cuando el usuario no ha forzado un tinte
  // alterno (`forceTint !== true`), se conserva su acabado nativo.
  const useNativeStockColor = wanted.has("Frame_Primary") && frame?.forceTint !== true && !isHexEntry;
  const colorHex = useNativeStockColor
    ? ""
    : (frame?.color ? frameColorHex(frame.color) : (isHexEntry ? rawEntryColor : ""));
  const metalAccentHex = frame?.forceTint === true ? secondaryMetalAccentHex(frame?.color) : "";
  const preserveNativeFinish = useNativeStockColor || (!frame?.color && !isHexEntry);
  if (!colorHex && !wanted.size) return;
  const profile = frameMaterialProfile(useNativeStockColor
    ? { color: rawEntryColor, material: entry?.frameMaterial }
    : (frame || { color: rawEntryColor, material: entry?.frameMaterial }));
  const isEntryCrystal = rawEntryColor.toLowerCase() === "cristal";
  const darkTarget = colorHex ? isDarkColor(colorHex) : false;
  const forceReplace = entry?.frameTint === "replace" || frame?.forceTint === true;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    let changed = false;
    const next = mats.map((m) => {
      if (!m) return m;
      if (!auto && !wanted.has(m.name)) {
        if (!lenses.has(m.name)) {
          changed = true;
          return enhanceSecondaryMaterial(m, o.name, metalAccentHex);
        }
        return m;
      }
      if (auto && (
        lenses.has(m.name)
        || /nose|pad|plaqueta|tornillo|screw/i.test(String(m.name || ""))
        || (m.transparent && (m.opacity ?? 1) < 0.5)
      )) {
        if (!lenses.has(m.name)) {
          changed = true;
          return enhanceSecondaryMaterial(m, o.name, metalAccentHex);
        }
        return m;
      }
      const dropMap = shouldDropBaseMap(m, colorHex, darkTarget, forceReplace);
      changed = true;
      return cloneFrameMaterial(
        m,
        profile,
        colorHex,
        dropMap,
        isEntryCrystal && wanted.has(m.name),
        preserveNativeFinish,
      );
    });
    if (changed) o.material = Array.isArray(o.material) ? next : next[0];
  });
}

/** Meshes cuyos materiales están declarados como cristal en el manifest. */
function findLensMeshes(root, entry) {
  const wanted = new Set(entry?.lensMaterials || []);
  if (!wanted.size) return [];
  const meshes = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some((m) => m && wanted.has(m.name))) meshes.push(o);
  });
  return meshes;
}

/**
 * Caja de las mallas visibles en el espacio local de `root`. Ignora cámaras,
 * luces y mallas auxiliares sin material (p. ej. el Icosphere de
 * `rectangular-cam2`), que de otro modo fijan la escala y dejan la montura
 * diminuta o fuera de encuadre.
 */
function boxOfVisibleMeshes(root) {
  const box = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry?.attributes?.position) return;
    box.union(new THREE.Box3().setFromObject(o));
  });
  return box;
}

function hasBakedTextures(material) {
  if (!material) return false;
  const mats = Array.isArray(material) ? material : [material];
  return mats.some((m) => m && (m.map || m.normalMap || m.roughnessMap || m.metalnessMap));
}

/**
 * Genera UVs triplanares proporcionales al espacio físico de la montura cuando
 * el GLB no trae texturas horneadas (`map`/`normalMap`/`roughnessMap`): varios
 * modelos sin textura tienen UVs ausentes (`cuadrado`, `aviador`), comprimidas
 * en una esquina (`cat-eye` 0.24×0.06) o escaladas por pieza (`rimless`), lo
 * que estira o borra las vetas de carey, el cepillado metálico y el micro-grano.
 */
function ensureBoxUVs(mesh, modelBox, modelSpan) {
  const geometry = mesh?.geometry;
  const pos = geometry?.attributes?.position;
  if (!pos || geometry.userData.boxUvApplied || hasBakedTextures(mesh.material)) return;
  // Conservar UVs limpias exportadas por los GLB V3 (continuas por arco/patilla).
  if (geometry.attributes.uv && geometry.attributes.uv.count === pos.count) {
    geometry.userData.boxUvApplied = true;
    return;
  }
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const norm = geometry.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  const vPos = new THREE.Vector3();
  const vNorm = new THREE.Vector3();
  const normMat = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < pos.count; i += 1) {
    vPos.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    vNorm.fromBufferAttribute(norm, i).applyMatrix3(normMat);
    const x = (vPos.x - modelBox.min.x) / modelSpan;
    const y = (vPos.y - modelBox.min.y) / modelSpan;
    const z = (vPos.z - modelBox.min.z) / modelSpan;
    const nx = Math.abs(vNorm.x);
    const ny = Math.abs(vNorm.y);
    const nz = Math.abs(vNorm.z);
    if (nx >= ny && nx >= nz) {
      uv[i * 2] = z * 2;
      uv[i * 2 + 1] = y * 2;
    } else if (ny >= nx && ny >= nz) {
      uv[i * 2] = x * 2;
      uv[i * 2 + 1] = z * 2;
    } else {
      uv[i * 2] = x * 2;
      uv[i * 2 + 1] = y * 2;
    }
  }
  geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geometry.userData.boxUvApplied = true;
}

/**
 * Construye un grupo listo para GlassesAR:
 * raíz con transform identidad, hijo normalizado a `targetWidth` unidades IPD.
 */
export function buildGlbGroup(scene, { targetWidth = DEFAULT_WIDTH, entry = null, tint = "monofocal", frame = null, generatedLenses = true } = {}) {
  // SkeletonUtils.clone rebindea los huesos de los SkinnedMesh. `scene.clone`
  // deja el esqueleto apuntando a los huesos originales y los modelos con
  // armadura (p. ej. rectangular-cam2) se renderizan vacíos o colapsados.
  const model = cloneWithSkeleton(scene);
  model.updateMatrixWorld(true);
  // El cristal ya no forma parte del modelo: si un GLB antiguo aún lo trae,
  // se retira antes de medir para que solo quede el marco.
  for (const mesh of findLensMeshes(model, entry)) {
    mesh.parent?.remove(mesh);
  }
  // Oculta cámaras/luces y mallas auxiliares sin material antes de medir.
  model.traverse((node) => {
    const o = /** @type {any} */ (node);
    if (o.isCamera || o.isLight) {
      o.visible = false;
      return;
    }
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (!mats.some((m) => m)) o.visible = false;
  });
  const box0 = boxOfVisibleMeshes(model);
  const size0 = box0.getSize(new THREE.Vector3());
  const span0 = Math.max(size0.x, size0.y, size0.z, 1e-6);
  model.traverse((node) => {
    const o = /** @type {any} */ (node);
    if (!o.isMesh) return;
    o.frustumCulled = false;
    if (o.visible) ensureBoxUVs(o, box0, span0);
  });

  // Centrar el modelo antes de rotarlo para que gire sobre su propio centro.
  if (!box0.isEmpty()) {
    const c0 = box0.getCenter(new THREE.Vector3());
    model.position.sub(c0);
  }

  const inner = new THREE.Group();
  inner.add(model);
  const rot = entry?.rot || [0, 0, 0];
  inner.rotation.set(deg(rot[0]), deg(rot[1]), deg(rot[2]));

  const outer = new THREE.Group();
  outer.add(inner);
  outer.updateMatrixWorld(true);

  let box = boxOfVisibleMeshes(outer);
  const size = box.getSize(new THREE.Vector3());
  // Escalado por el frente óptico de la montura (primer 22 % de profundidad):
  // modelos con patillas abiertas (p. ej. `oval`, `wayfarer`, `redondo`) tienen
  // una caja total más ancha que el frente, lo que encogía los aros ~12-15 %.
  const frontBox = new THREE.Box3();
  const frontZCut = box.max.z - size.z * 0.22;
  const tmpV = new THREE.Vector3();
  outer.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.visible || !o.geometry?.attributes?.position) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      tmpV.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (tmpV.z >= frontZCut) frontBox.expandByPoint(tmpV);
    }
  });
  const frontSize = frontBox.isEmpty() ? size : frontBox.getSize(new THREE.Vector3());
  const refWidth = frontSize.x > size.x * 0.4 ? frontSize.x : size.x;
  const scale = targetWidth / Math.max(refWidth, 1e-6);
  outer.scale.setScalar(scale);
  outer.updateMatrixWorld(true);

  box = boxOfVisibleMeshes(outer);
  // Centrar por el frente óptico, no por la caja completa: las patillas y los
  // tornillos pueden desplazar el centro varios píxeles. Al quitar el cristal
  // del GLB ya no hay lensBox; el primer 22 % de profundidad da el frente real.
  const scaledSize = box.getSize(new THREE.Vector3());
  const frontAfter = new THREE.Box3();
  const frontCutAfter = box.max.z - scaledSize.z * 0.22;
  outer.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.visible || !o.geometry?.attributes?.position) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      tmpV.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (tmpV.z >= frontCutAfter) frontAfter.expandByPoint(tmpV);
    }
  });
  const center = (frontAfter.isEmpty() ? box : frontAfter).getCenter(new THREE.Vector3());
  // Pivotar en el plano del frente (z ≈ 0) evita que al girar la cabeza (yaw)
  // la montura se desplace lateralmente respecto a las pupilas.
  const zAnchor = frontAfter.isEmpty() ? box.max.z - 0.08 : frontAfter.max.z - 0.06;
  outer.position.x -= center.x;
  outer.position.y -= center.y - (Number(entry?.y) || 0);
  outer.position.z -= zAnchor;

  applyFrameTint(outer, entry, frame);
  outer.traverse((o) => {
    if (o instanceof THREE.Mesh) o.userData.sharedGlb = true; // geometría/materiales del caché
  });

  // Límite seguro de recorte trasero detrás del frente y las bisagras para no
  // mutilar el aro frontal en monturas curvas como `wayfarer` o `cuadrado`.
  const clipBackZ = Math.max(-0.48, Math.min(-0.22, -0.012 - 0.16));

  const root = new THREE.Group();
  root.add(outer);
  // El lente lo recrea la app para las monturas; se ajusta al plano Z real de cada aro.
  const forma = frame?.forma || entry?.forma || "rectangular";
  if (generatedLenses) {
    const worldBox = boxOfVisibleMeshes(outer);
    root.add(buildGeneratedLenses(outer, worldBox, frame, entry, targetWidth, tint, forma));
  }
  root.userData.glassesGlb = true;
  root.userData.clipBackZ = clipBackZ;
  return root;
}

/**
 * Render estático heredado (no usa pose facial). Mantiene la API anterior.
 */
export async function renderGLB(canvas, { forma = "rectangular", ipdPx = 100, tint = "monofocal", frame = null, generatedLenses = true, viewYaw = 0, viewPitch = 0 } = {}) {
  const loaded = await loadGlb(forma);
  if (!loaded) return false;
  const W = canvas.clientWidth || 640;
  const H = canvas.clientHeight || 480;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(W, H, false);
  const scene = new THREE.Scene();
  const env = setupStudioEnvironment(renderer, scene);
  addStudioLights(scene);
  // La montura normalizada puede medir cientos de unidades de profundidad:
  // una cámara en z=10 recortaba media montura al girarla en 3/4.
  const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 1, 3000);
  cam.position.set(0, 0, 1000);
  const group = buildGlbGroup(loaded.gltf.scene, { targetWidth: ipdPx, entry: loaded.entry, tint, frame, generatedLenses });
  group.position.set(0, 0, 0);
  group.rotation.set(deg(viewPitch), deg(viewYaw), 0);
  scene.add(group);
  renderer.render(scene, cam);
  disposeStudioEnvironment(scene, env);
  renderer.dispose();
  return true;
}
