// Carga y normaliza los GLB por forma para el probador.
// El manifest (/glasses/manifest.json) define archivo, rotación, offset vertical
// y qué materiales son cristales. Si no hay manifest, se intenta <forma>.glb.
// El grupo devuelto tiene transform identidad en la raíz para que GlassesAR
// pueda aplicarle la pose de la cabeza sin perder la normalización interna.
import * as THREE from "three";
import { clone as cloneWithSkeleton } from "three/addons/utils/SkeletonUtils.js";
import { frameColorHex, frameMaterialProfile, isDarkColor, lensKind, LENS_KIND } from "./frameStyle.js";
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

/** Recolecta vértices del frente óptico de `outer` (excluye patillas traseras). */
function collectFrontRimVertices(outer, box) {
  const verts = [];
  const size = box.getSize(new THREE.Vector3());
  const zMin = box.max.z - Math.max(size.z * 0.22, 0.03);
  const v = new THREE.Vector3();
  outer.updateMatrixWorld(true);
  outer.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || !o.visible || !o.geometry?.attributes?.position) return;
    if (o.userData?.isLens) return;
    const pos = o.geometry.attributes.position;
    // Muestras densas (toda la malla en modelos ligeros o paso corto en pesados)
    const step = pos.count > 12000 ? Math.ceil(pos.count / 6000) : 1;
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      if (v.z >= zMin) verts.push([v.x, v.y, v.z]);
    }
  });
  return verts;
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

/**
 * Lente recreado por la app: el GLB ya no trae cristal. Dos mallas ajustadas al
 * aro y curvatura frontal real del modelo con el color/intensidad/opacidad que
 * luego actualiza `Frame3D.setLensStyle`.
 */
function buildGeneratedLenses(outer, box, frame, entry, targetWidth, tint, forma) {
  const { color, opacity } = lensTint(tint, entry?.lensOpacity ?? 0.16);
  const material = new THREE.MeshPhysicalMaterial({
    color,
    opacity,
    transparent: true,
    roughness: 0.03,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.25,
    ior: 1.54,
    iridescence: 0.3,
    iridescenceIOR: 1.34,
    iridescenceThicknessRange: [180, 380],
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const group = new THREE.Group();
  const frontVerts = outer && !box.isEmpty() ? collectFrontRimVertices(outer, box) : [];

  // Contornos extraídos de la abertura real del marco (manifest). Son la
  // opción exacta: el lente sigue el aro, no una forma genérica.
  const contours = entry?.lensContours;
  if (Array.isArray(contours) && contours.length === 2) {
    for (const contour of contours) {
      if (!Array.isArray(contour) || contour.length < 3) continue;
      // Ajuste fino (~1.2 % sobre la abertura interna): encaja en el bisel del
      // aro sin sobresalir en monturas metálicas de hilo fino.
      const cx = contour.reduce((sum, p) => sum + Number(p[0]), 0) / contour.length;
      const cy = contour.reduce((sum, p) => sum + Number(p[1]), 0) / contour.length;
      const isAcetateRim = /acetat|pasta|carey/i.test(String(entry?.frameMaterial || frame?.material || ""))
        && forma !== "wayfarer";
      const expand = isAcetateRim ? 1.032 : 1.02;
      const scaledPts = contour.map(([x, y]) => [
        (cx + (Number(x) - cx) * expand) * targetWidth,
        (cy + (Number(y) - cy) * expand) * targetWidth,
      ]);
      const zAt = fitContourRimPlane(scaledPts, frontVerts, targetWidth);
      const shape = new THREE.Shape();
      scaledPts.forEach(([px, py], index) => {
        if (index === 0) shape.moveTo(px, py);
        else shape.lineTo(px, py);
      });
      shape.closePath();
      const geom = new THREE.ShapeGeometry(shape, 8);
      const pos = geom.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        pos.setZ(i, zAt(vx, vy));
      }
      pos.needsUpdate = true;
      geom.computeVertexNormals();
      const mesh = new THREE.Mesh(geom, material);
      mesh.userData.isLens = true;
      mesh.userData.generatedLens = true;
      group.add(mesh);
    }
    if (group.children.length === 2) return group;
    group.clear();
  }

  const layout = lensLayout(frame, targetWidth, forma);
  for (const sign of [-1, 1]) {
    const geometry = new THREE.ShapeGeometry(lensShape(forma), 32);
    geometry.scale(layout.lensW * 1.015, layout.lensH * 1.015, 1);
    const ox = sign * layout.cx;
    const oy = layout.cy || 0;
    const samplePts = [
      [ox - layout.lensW * 0.45, oy],
      [ox + layout.lensW * 0.45, oy],
      [ox, oy + layout.lensH * 0.45],
      [ox, oy - layout.lensH * 0.45],
    ];
    const zAt = fitContourRimPlane(samplePts, frontVerts, targetWidth);
    const pos = geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i) + ox;
      const vy = pos.getY(i) + oy;
      pos.setZ(i, zAt(vx, vy));
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(ox, oy, 0);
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

function cloneFrameMaterial(source, profile, colorHex, dropMap, isEntryCrystal = false) {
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
  applySurfaceDetail(m, profile);
  if (colorHex && m.color) {
    m.color.set(colorHex);
    // El mapa de carey (horneado del GLB o procedural RGB cálido) ya aporta vetas
    // espresso y ámbar: acercar el tinte al blanco solo cuando hay mapa activo.
    if (profile.finish === "carey" && m.map) {
      m.color.lerp(new THREE.Color(0xffffff), hadBakedMap ? 0.68 : 0.72);
    }
  }
  // Respeta metalnessMap / roughnessMap cuando el GLB ya los trae horneados
  // (p. ej. monturas con bisagras metálicas sobre acetato en un mismo material).
  if ("metalness" in m && !m.metalnessMap) m.metalness = profile.metalness;
  if ("roughness" in m && !m.roughnessMap) m.roughness = profile.roughness;
  if ("clearcoat" in m) {
    m.clearcoat = profile.clearcoat;
    m.clearcoatRoughness = profile.clearcoatRoughness;
  }
  if ("envMapIntensity" in m) m.envMapIntensity = profile.envMapIntensity;
  if (isNativeCrystal) {
    // En WebGL sobre canvas transparente, `transmission > 0` dibuja un buffer
    // opaco; se convierte a transparencia alfa real + acabado cristal suave.
    const nativeOp = (source.transparent && source.opacity < 0.99)
      ? Math.min(source.opacity, 0.42)
      : 0.42;
    if ("transmission" in m) m.transmission = 0;
    m.transparent = true;
    m.opacity = nativeOp;
    m.depthWrite = false;
    if ("roughness" in m && !m.roughnessMap) m.roughness = 0.05;
    if ("clearcoat" in m) {
      m.clearcoat = 0.96;
      m.clearcoatRoughness = 0.05;
    }
    if ("envMapIntensity" in m) m.envMapIntensity = Math.max(m.envMapIntensity ?? 1, 1.2);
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

/**
 * Aplica color y perfil PBR del catálogo a las mallas del armazón. Si el
 * manifest no declara `frameMaterials`, se tiñen todas las mallas que no sean
 * cristal, plaquetas ni superficies transparentes.
 */
function applyFrameTint(root, entry, frame) {
  const wanted = new Set(entry?.frameMaterials || []);
  const lenses = new Set(entry?.lensMaterials || []);
  const auto = wanted.size === 0;
  const colorHex = frame?.color ? frameColorHex(frame.color) : (entry?.frameColor || "");
  if (!colorHex && !wanted.size) return;
  const profile = frameMaterialProfile(frame || {
    color: entry?.frameColor,
    material: entry?.frameMaterial,
  });
  const isEntryCrystal = String(entry?.frameColor || "").toLowerCase() === "cristal";
  const darkTarget = colorHex ? isDarkColor(colorHex) : false;
  const forceReplace = entry?.frameTint === "replace" || frame?.forceTint === true;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    let changed = false;
    const next = mats.map((m) => {
      if (!m) return m;
      if (!auto && !wanted.has(m.name)) {
        // Realza reflejos IBL en detalles secundarios (bisagras metálicas, nose pads)
        // sin alterar el color propio que trae el GLB.
        if (!lenses.has(m.name) && "envMapIntensity" in m) {
          const accent = ensurePhysical(m.clone());
          accent.envMapIntensity = Math.max(accent.envMapIntensity ?? 1, 1.3);
          accent.userData = { ...accent.userData, owned: true };
          accent.needsUpdate = true;
          changed = true;
          return accent;
        }
        return m;
      }
      if (auto && (
        lenses.has(m.name)
        || /nose|pad|plaqueta|tornillo|screw/i.test(String(m.name || ""))
        || (m.transparent && (m.opacity ?? 1) < 0.5)
      )) return m;
      const dropMap = shouldDropBaseMap(m, colorHex, darkTarget, forceReplace);
      changed = true;
      return cloneFrameMaterial(m, profile, colorHex, dropMap, isEntryCrystal && wanted.has(m.name));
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
