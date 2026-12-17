// Iluminación de estudio compartida por el probador 3D y el render estático.
// Un environment map PMREM da reflejos reales a metales y acetatos; el tone
// mapping ACES evita que los brillos del entorno quemen el color del armazón.
//
// El entorno se construye con softboxes (paneles emisivos) en vez de depender
// solo de `RoomEnvironment`: así el acetato y el metal cepillado reciben
// reflejos alargados y direccionales, que es lo que hace que una montura se
// lea como un objeto real y no como un plástico plano.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { setTextureAnisotropy } from "./surfaceTextures.js";

/** Escena de estudio tipo light-tent de óptica: cúpula neutra luminosa + softboxes. */
function buildStudioScene() {
  const scene = new THREE.Scene();
  // Fondo neutro de caja de luz (evita que los ángulos rasantes del acetato se vuelvan negros).
  scene.background = new THREE.Color(0x6e7785);

  const panel = (w, h, color, intensity, pos, rot) => {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    scene.add(mesh);
    return mesh;
  };

  // Softbox cenital amplio: reflejo continuo y natural en ceja, puente y patillas.
  panel(10.0, 3.2, 0xffffff, 3.4, [0, 4.4, 1.4], [-Math.PI / 2 + 0.14, 0, 0]);
  // Tira especular alta suave para definir el micro-bisel frontal sin quemar el color.
  panel(8.2, 1.4, 0xf2f6ff, 2.2, [0, 2.8, 3.8], [-0.48, 0, 0]);
  // Catchlight diagonal suave.
  panel(5.4, 1.4, 0xf8fbff, 1.7, [-2.8, 3.2, 2.8], [-0.45, 0.42, 0]);
  // Laterales amplios (luz envolvente de cabina fotográfica).
  panel(3.8, 5.4, 0xdce7ff, 2.0, [-4.6, 0.7, 1.2], [0, Math.PI / 2 - 0.16, 0]);
  panel(3.8, 5.4, 0xfff5e4, 2.2, [4.6, 0.7, 1.2], [0, -Math.PI / 2 + 0.16, 0]);
  // Acentos traseros (rim limpio para perfilar bordes).
  panel(3.6, 2.4, 0xffffff, 1.9, [-3.0, 2.4, -3.6], [0.35, 0.55, 0]);
  panel(3.6, 2.4, 0xffffff, 1.9, [3.0, 2.4, -3.6], [0.35, -0.55, 0]);
  // Rebote frontal suave: mantiene el color real del frente plano de acetato.
  panel(6.5, 3.4, 0xffffff, 1.35, [0, 0.35, 5.2], [0, 0, 0]);
  // Piso gris medio con contraste controlado (nunca negro puro).
  panel(14, 14, 0x454d5a, 1, [0, -3.2, 0], [-Math.PI / 2, 0, 0]);

  return scene;
}

function disposeScene(scene) {
  if (!scene) return;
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
 * Configura el renderer y la escena con un entorno neutro de estudio.
 * @returns {THREE.WebGLRenderTarget|null} target del PMREM para liberarlo al final
 */
export function setupStudioEnvironment(renderer, scene) {
  if (!renderer || !scene) return null;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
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
    const target = pmrem.fromScene(studio, 0.02);
    scene.environment = target.texture;
    // El IBL aporta reflejos y micro-contraste equilibrados tipo cabina fotográfica.
    scene.environmentIntensity = 0.88;
    return target;
  } catch {
    // Sin WebGL2/PMREM se intenta el entorno neutro de Three.js; si también
    // falla, el probador conserva las luces direccionales.
    try {
      pmrem?.dispose?.();
      pmrem = new THREE.PMREMGenerator(renderer);
      room = new RoomEnvironment();
      const target = pmrem.fromScene(room, 0.04);
      scene.environment = target.texture;
      scene.environmentIntensity = 0.65;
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
 * Luces de estudio compartidas por el probador en vivo y el render estático.
 * La key es neutra (no cálida) para no virar el carey a naranja; el relleno azul
 * separa el armazón del rostro y el rim marca el borde superior.
 */
export function addStudioLights(scene) {
  if (!scene) return;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x626c7a, 0.58));
  const key = new THREE.DirectionalLight(0xffffff, 1.35);
  key.position.set(1.8, 2.6, 4.5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdbe7ff, 0.52);
  fill.position.set(-2.4, -0.4, 3.4);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, 0.65);
  rim.position.set(-2.2, 2.6, -4);
  scene.add(rim);
  // Luz de rebote inferior: separa la montura sin aplanarla.
  const bounce = new THREE.DirectionalLight(0xfff1e2, 0.24);
  bounce.position.set(0, -2.5, 2.5);
  scene.add(bounce);
}
