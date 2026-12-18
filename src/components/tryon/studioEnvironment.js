// Iluminación de estudio fotográfico de óptica compartida por el visor 3D,
// el probador en vivo/foto y los montajes del informe.
//
// Usa un entorno PMREM de alto contraste (cúpula oscura controlada + softboxes
// HDR + tarjetas de relleno negativo + catchlights diagonales para los cristales)
// junto con ACESFilmicToneMapping: esto es lo que da reflejos nítidos de bisel
// en acetato, brillo real en oro/acero/titanio y reflejos curvos en lentes.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { setTextureAnisotropy } from "./surfaceTextures.js";

/** Textura de difusor fotográfico con bordes suaves (sin cortes rectangulares). */
function makeSoftboxTexture() {
  if (typeof document === "undefined") return null;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    const ny = (y / (size - 1)) * 2 - 1;
    const wy = Math.max(0, 1 - Math.pow(Math.abs(ny), 2.8));
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const wx = Math.max(0, 1 - Math.pow(Math.abs(nx), 2.8));
      const v = Math.round(Math.pow(wx * wy, 0.72) * 255);
      const o = (y * size + x) * 4;
      d[o] = v;
      d[o + 1] = v;
      d[o + 2] = v;
      d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Escena de estudio tipo cabina fotográfica de joyería/óptica de alto contraste. */
function buildStudioScene() {
  const scene = new THREE.Scene();
  // Cúpula gris pizarra profunda: evita que el acetato oscuro se funda a negro,
  // pero ofrece contraste real para que metales, biseles y lentes brillen.
  scene.background = new THREE.Color(0x232a36);
  const softMap = makeSoftboxTexture();

  const panel = (w, h, color, intensity, pos, rot, { soft = true } = {}) => {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      map: soft && softMap ? softMap : null,
      transparent: Boolean(soft && softMap),
      blending: soft && softMap ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: !(soft && softMap),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    scene.add(mesh);
    return mesh;
  };

  // Bóveda superior difusa (transición suave cielo-estudio sin bordes duros).
  panel(18.0, 18.0, 0x5c6778, 1.0, [0, 6.4, 0], [-Math.PI / 2, 0, 0], { soft: false });

  // Softbox cenital HDR con caída sedosa: línea especular continua sobre la
  // ceja, el puente nasal y el lomo superior de las varillas.
  panel(13.0, 3.2, 0xffffff, 7.6, [0, 4.4, 1.8], [-Math.PI / 2 + 0.24, 0, 0]);

  // Tira especular frontal alta: dibuja un filo luminoso nítido en el bisel CNC.
  panel(10.5, 1.35, 0xf4f8ff, 5.2, [0, 2.85, 4.25], [-0.56, 0, 0]);

  // Catchlights ópticos diagonales suaves: crean el barrido sedoso de ventana
  // de estudio sobre ambos lentes menisco sin manchas cuadradas duras.
  panel(5.0, 3.6, 0xffffff, 5.4, [-2.4, 2.35, 3.9], [-0.4, 0.46, 0.2]);
  panel(3.4, 2.5, 0xeaf2ff, 3.0, [2.85, 2.4, 3.7], [-0.38, -0.52, -0.14]);

  // Tarjetas de relleno negativo laterales (fuera del eje frontal del lente):
  // esculpen reflejos oscuros↔brillantes en oro, plata, acero y biseles sin
  // cortar los cristales polarizados con una banda oscura horizontal.
  panel(2.8, 3.6, 0x07090e, 1, [-4.8, 0.25, 2.5], [0, Math.PI / 2 - 0.36, 0], { soft: false });
  panel(2.8, 3.6, 0x07090e, 1, [4.8, 0.25, 2.5], [0, -Math.PI / 2 + 0.36, 0], { soft: false });

  // Difusores laterales cálido/frío: volumen cromático real en aros y patillas.
  panel(4.2, 5.4, 0xd4e6ff, 3.8, [-4.95, 1.3, 0.15], [0, Math.PI / 2 - 0.12, 0]);
  panel(4.2, 5.4, 0xffefd6, 4.2, [4.95, 1.3, 0.15], [0, -Math.PI / 2 + 0.12, 0]);

  // Acentos traseros (rim light): perfilan patillas, bisagras y bordes de cristal.
  panel(4.4, 2.8, 0xffffff, 4.6, [-3.0, 2.5, -3.8], [0.35, 0.55, 0]);
  panel(4.4, 2.8, 0xffffff, 4.6, [3.0, 2.5, -3.8], [0.35, -0.55, 0]);

  // Rebote frontal suave y piso neutro de cabina fotográfica.
  panel(8.5, 3.6, 0xeef3fa, 1.45, [0, 0.35, 5.5], [0, 0, 0]);
  panel(16, 16, 0x333b48, 1, [0, -3.4, 0], [-Math.PI / 2, 0, 0], { soft: false });

  scene.userData.softMap = softMap;
  return scene;
}

function disposeScene(scene) {
  if (!scene) return;
  scene.userData?.softMap?.dispose?.();
  scene.traverse((o) => {
    if (o.isMesh) {
      o.geometry?.dispose?.();
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => m?.dispose?.());
    }
  });
  scene.clear?.();
}

/**
 * Configura el renderer y la escena con un entorno de estudio óptico HDR.
 * @returns {THREE.WebGLRenderTarget|null} target del PMREM para liberarlo al final
 */
export function setupStudioEnvironment(renderer, scene) {
  if (!renderer || !scene) return null;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setClearColor(0x000000, 0);

  try {
    setTextureAnisotropy(renderer.capabilities?.getMaxAnisotropy?.() ?? 4);
  } catch {
    /* capabilities no disponible: se conserva el valor por defecto */
  }

  let pmrem = null;
  let studio = null;
  let room = null;
  try {
    pmrem = new THREE.PMREMGenerator(renderer);
    studio = buildStudioScene();
    const target = pmrem.fromScene(studio, 0.01);
    scene.environment = target.texture;
    scene.environmentIntensity = 1.08;
    return target;
  } catch {
    try {
      pmrem?.dispose?.();
      pmrem = new THREE.PMREMGenerator(renderer);
      room = new RoomEnvironment();
      const target = pmrem.fromScene(room, 0.04);
      scene.environment = target.texture;
      scene.environmentIntensity = 0.72;
      return target;
    } catch {
      return null;
    }
  } finally {
    disposeScene(studio);
    room?.dispose?.();
    pmrem?.dispose?.();
  }
}

/** Libera el entorno y deja la escena sin referencias al render target. */
export function disposeStudioEnvironment(scene, target) {
  if (scene) scene.environment = null;
  target?.dispose?.();
}

/**
 * Luces de estudio compartidas por el visor 3D, el probador y el informe.
 * Equilibran modelado de bisel, relleno frío lateral, contorno trasero y rebote.
 */
export function addStudioLights(scene) {
  if (!scene) return;
  scene.add(new THREE.HemisphereLight(0xf6f9ff, 0x4b5362, 0.55));
  const key = new THREE.DirectionalLight(0xfffdf8, 1.65);
  key.position.set(2.2, 3.2, 4.6);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xd4e4ff, 0.62);
  fill.position.set(-2.8, 0.3, 3.2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xf2f7ff, 0.95);
  rim.position.set(-2.1, 2.9, -4.2);
  scene.add(rim);
  const bounce = new THREE.DirectionalLight(0xffeed9, 0.34);
  bounce.position.set(0.3, -2.6, 2.6);
  scene.add(bounce);
}

let cachedShadowTex = null;

/** Textura procedural de sombra de contacto de estudio (umbra + penumbra suave). */
function getStudioShadowTexture() {
  if (cachedShadowTex || typeof document === "undefined") return cachedShadowTex;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  const drawLobe = (cx, cy, rx, ry, alpha) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(12, 18, 28, ${alpha})`);
    g.addColorStop(0.55, `rgba(12, 18, 28, ${(alpha * 0.42).toFixed(3)})`);
    g.addColorStop(1, "rgba(12, 18, 28, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // Penumbra general bajo el armazón + dos apoyos suaves bajo aros y puntas de patilla.
  drawLobe(size * 0.5, size * 0.54, size * 0.46, size * 0.34, 0.16);
  drawLobe(size * 0.33, size * 0.68, size * 0.19, size * 0.11, 0.18);
  drawLobe(size * 0.67, size * 0.68, size * 0.19, size * 0.11, 0.18);
  drawLobe(size * 0.24, size * 0.24, size * 0.12, size * 0.14, 0.1);
  drawLobe(size * 0.76, size * 0.24, size * 0.12, size * 0.14, 0.1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedShadowTex = tex;
  return tex;
}

/**
 * Crea un plano ligero de sombra de contacto para asentar la montura en el
 * visor 3D del catálogo sin el coste de shadow maps en GPU móvil.
 * @param {THREE.Box3} box
 */
export function createStudioShadowPlane(box) {
  const tex = getStudioShadowTexture();
  if (!tex || !box || box.isEmpty()) return null;
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const w = Math.max(size.x * 1.42, 0.5);
  const d = Math.max(size.z * 1.48, size.x * 0.85, 0.5);
  const geom = new THREE.PlaneGeometry(w, d);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(center.x, box.min.y - Math.max(size.y * 0.04, 0.015), center.z);
  mesh.userData.isStudioShadow = true;
  return mesh;
}
