// Armazón 3D para probador (Three.js). Carga el GLB de la forma desde
// /glasses/manifest.json y lo ancla a la pose de los 478 landmarks; mientras
// carga o si falla, dibuja una montura procedural equivalente.
// Uso:
//   const ar = new GlassesAR(canvas); ar.setModel(frame, tint); ar.render(lm, cw, ch, metrics)
import * as THREE from "three";
import { buildGlbGroup, loadGlb } from "./GlassesGLB.js";
import { frameMaterialProfile, lensKind, LENS_KIND } from "./frameStyle.js";
import { lensStyleKey, mixLensColor, normalizeLensStyle } from "./lensStyle.js";
import { applySurfaceDetail, getSurfaceTextures } from "./surfaceTextures.js";
import { eyeAnchors, FACE_IDX } from "./landmarks.js";
import { clampFrameAdjust } from "../../lib/frameAdjust.js";
import { setupStudioEnvironment, disposeStudioEnvironment, addStudioLights } from "./studioEnvironment.js";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function glassTintMaterial(tint = "monofocal") {
  // Opacidades con salto visible entre tipos (antes 0.16–0.55, imperceptible).
  let color = 0xcfe0f0, opacity = 0.2;
  switch (lensKind(tint)) {
    case LENS_KIND.SUN: color = 0x232f38; opacity = 0.72; break;
    case LENS_KIND.PHOTOCHROMIC: color = 0x646a76; opacity = 0.55; break;
    case LENS_KIND.BLUE: color = 0xd9a93f; opacity = 0.42; break;
    case LENS_KIND.PROGRESSIVE: color = 0x9dc0e6; opacity = 0.3; break;
    default: break;
  }
  const kind = lensKind(tint);
  return new THREE.MeshPhysicalMaterial({
    color, transparent: true, opacity, roughness: 0.025, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.02, ior: 1.54, specularIntensity: 1,
    specularColor: new THREE.Color(0xe6f7ff),
    envMapIntensity: 1.85, side: THREE.DoubleSide,
    iridescence: kind === LENS_KIND.SUN ? 0.14 : 0.3,
    iridescenceIOR: 1.34,
    iridescenceThicknessRange: [180, 380],
    clearcoatNormalMap: getSurfaceTextures("transparent").clearcoatNormalMap,
    clearcoatNormalScale: new THREE.Vector2(0.03, 0.03),
  });
}

function frameMaterial(frame) {
  const profile = frameMaterialProfile(frame);
  // Físico siempre: el acetato gana laca (clearcoat) y el metal cepillado
  // puede usar anisotropía, que MeshStandardMaterial no expone.
  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(profile.color),
    metalness: profile.metalness,
    roughness: profile.roughness,
    envMapIntensity: profile.envMapIntensity,
    clearcoat: profile.clearcoat,
    clearcoatRoughness: profile.clearcoatRoughness,
    ...(profile.opacity != null ? { transparent: true, opacity: profile.opacity } : {}),
  });
  return applySurfaceDetail(material, profile);
}

function metalAccentMaterial(color = 0xdfe6ef) {
  const profile = frameMaterialProfile({ material: "metal", color: "#dfe6ef" });
  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    metalness: profile.metalness,
    roughness: profile.roughness,
    envMapIntensity: profile.envMapIntensity,
    clearcoat: profile.clearcoat,
    clearcoatRoughness: profile.clearcoatRoughness,
  });
  return applySurfaceDetail(material, profile);
}

// Contorno del lente en unidades locales (IPD = 1, ojos en x=±0.5).
function lensShape(forma, w, h, mirror = 1) {
  const s = new THREE.Shape();
  const x = w / 2, y = h / 2;
  if (forma === "redondo") {
    s.absellipse(0, 0, x, y * 0.98, 0, Math.PI * 2);
  } else if (forma === "oval" || forma === "rimless") {
    s.absellipse(0, 0, x, y, 0, Math.PI * 2);
  } else if (forma === "aviador") {
    s.moveTo(-x * 0.92, -y * 0.55);
    s.bezierCurveTo(x * 0.92, -y * 0.55, x * 1.02, y * 0.1, x * 0.72, y * 0.72);
    s.bezierCurveTo(x * 0.3, y * 1.05, -x * 0.3, y * 1.05, -x * 0.72, y * 0.72);
    s.bezierCurveTo(-x * 1.02, y * 0.1, -x * 0.92, -y * 0.55, -x * 0.92, -y * 0.55);
  } else if (forma === "cat-eye") {
    const m = mirror;
    s.moveTo(-m * x * 0.82, -y * 0.25);
    s.quadraticCurveTo(0, -y * 0.95, m * x * 1.08, -y * 1.18);
    s.quadraticCurveTo(m * x * 0.95, -y * 0.2, m * x * 0.72, y * 0.55);
    s.quadraticCurveTo(m * x * 0.3, y * 0.95, 0, y * 0.88);
    s.quadraticCurveTo(-m * x * 0.75, y * 0.8, -m * x * 0.82, y * 0.1);
    s.quadraticCurveTo(-m * x * 0.9, -y * 0.1, -m * x * 0.82, -y * 0.25);
  } else if (forma === "wayfarer") {
    const r = Math.min(x, y) * 0.35;
    s.moveTo(-x + r, -y * 0.95);
    s.lineTo(x - r, -y * 0.95);
    s.quadraticCurveTo(x, -y * 0.95, x * 0.9, -y * 0.4);
    s.lineTo(x * 0.82, y);
    s.quadraticCurveTo(x * 0.8, y * 1.02, x * 0.72, y);
    s.lineTo(-x * 0.72, y);
    s.quadraticCurveTo(-x * 0.8, y * 1.02, -x * 0.82, y);
    s.lineTo(-x * 0.9, -y * 0.4);
    s.quadraticCurveTo(-x, -y * 0.95, -x + r, -y * 0.95);
  } else {
    // rectangular / cuadrado
    const r = Math.min(x, y) * (forma === "cuadrado" ? 0.25 : 0.42);
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y - r);
    s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y);
    s.quadraticCurveTo(-x, y, -x, y - r);
    s.lineTo(-x, -y + r);
    s.quadraticCurveTo(-x, -y, -x + r, -y);
  }
  return s;
}

export function buildGlassesGroup(frame, tint = "monofocal", dims = null) {
  const forma = frame?.forma || "rectangular";
  const isRimless = forma === "rimless";
  const isMetal = /metal|mixto/i.test(String(frame?.material || ""));
  // Tamaño óptico real: el lente mide A/IPD y B/IPD en unidades de IPD (ojos en ±0.5).
  // Sin métricas, fallback proporcional clásico.
  const lensW = dims?.lensW ?? 0.44 * (dims?.fitScale ?? 1);
  const lensH = dims?.lensH ?? lensW * (forma === "aviador" ? 0.95 : forma === "redondo" ? 0.92 : forma === "oval" || isRimless ? 0.72 : forma === "wayfarer" ? 0.85 : forma === "cat-eye" ? 0.78 : 0.68);
  const lensCX = dims?.lensCX ?? 0.5; // centro óptico: ±lensCX (0.5 = sobre la pupila)
  const depth = isRimless ? 0.008 : isMetal ? 0.03 : 0.055;

  const g = new THREE.Group();
  const rimMat = frameMaterial(frame);
  const glassMat = glassTintMaterial(tint);

  for (const side of [-1, 1]) {
    const shape = lensShape(forma, lensW, lensH, side);
    // Cristal
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), glassMat);
    glass.userData.isLens = true;
    glass.position.set(side * lensCX, 0, depth * 0.4);
    g.add(glass);
    if (!isRimless) {
      // Aro con volumen real
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth, bevelEnabled: true, bevelThickness: depth * 0.35, bevelSize: depth * 0.3, bevelSegments: 2, curveSegments: 28,
      });
      geo.translate(0, 0, -depth / 2);
      const rim = new THREE.Mesh(geo, rimMat);
      rim.position.set(side * lensCX, 0, 0);
      g.add(rim);
      // Barra superior wayfarer / ceja aviador
      if (forma === "wayfarer") {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(lensW * 0.98, depth * 1.6, depth * 1.3), rimMat);
        bar.position.set(side * lensCX, lensH * 0.48, 0);
        g.add(bar);
      }
    } else {
      // Rimless: mini soportes + hilo superior
      const sup = new THREE.Mesh(new THREE.BoxGeometry(lensW * 0.7, 0.012, 0.012), rimMat);
      sup.position.set(side * lensCX, lensH * 0.42, 0);
      g.add(sup);
      const mountMat = metalAccentMaterial();
      for (const dx of [-lensW * 0.28, lensW * 0.28]) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 12), mountMat);
        dot.position.set(side * lensCX + dx, -lensH * 0.05, depth * 0.5);
        g.add(dot);
      }
    }
    // Patilla hacia atrás (oreja): del borde exterior hacia -Z
    const outerX = side * (lensCX + lensW / 2);
    const templeLen = 0.85;
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.045, templeLen), rimMat);
    temple.position.set(outerX + side * 0.02, lensH * 0.28, -templeLen / 2);
    temple.rotation.y = side * -0.06;
    g.add(temple);
    // Bisagra
    const hinge = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), metalAccentMaterial());
    hinge.position.set(outerX, lensH * 0.28, 0);
    g.add(hinge);
  }

  // Puente
  // Puente: ancho real D/IPD; lentes a ±(A+D)/2 del centro nasal
  const innerGap = dims?.bridgeW ?? Math.max(0.1, 1 - lensW);
  if (forma === "aviador") {
    // doble puente aviador
    const barMat = rimMat;
    const top = new THREE.Mesh(new THREE.BoxGeometry(innerGap + lensW * 0.5, 0.03, 0.03), barMat);
    top.position.set(0, lensH * 0.52, 0);
    g.add(top);
  }
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-innerGap / 2, lensH * 0.28, 0),
    new THREE.Vector3(0, lensH * 0.28 - 0.1, 0.02),
    new THREE.Vector3(innerGap / 2, lensH * 0.28, 0),
  );
  const bridge = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, isMetal ? 0.016 : 0.032, 8), rimMat);
  g.add(bridge);

  // Plaquetas en metal
  if (isMetal && !isRimless) {
    const padMat = new THREE.MeshPhysicalMaterial({
      color: 0xdfe6ef, roughness: 0.32, metalness: 0.02, clearcoat: 0.6,
      clearcoatRoughness: 0.2, envMapIntensity: 0.9, transparent: true, opacity: 0.85,
    });
    for (const s of [-1, 1]) {
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), padMat);
      pad.scale.set(0.6, 1, 0.4);
      pad.position.set(s * 0.09, -0.02, -0.02);
      g.add(pad);
    }
  }
  return g;
}

// Ancho real de la montura en unidades IPD (1.0 = distancia interpupilar).
// Sin análisis todavía (cámara en vivo) se asume una IPD adulta estándar:
// antes se dibujaba ~1 IPD de ancho y la montura se veía diminuta.
const FALLBACK_IPD_MM = 63;

function glbTargetWidth(frame, metrics) {
  const ipd = Number(metrics?.ipd_mm_est) || (Number(frame?.A_mm) > 0 ? FALLBACK_IPD_MM : 0);
  let width = 2.1;
  if (ipd > 0 && Number(frame?.ancho_total_mm) > 0) {
    width = Number(frame.ancho_total_mm) / ipd;
  } else if (ipd > 0 && Number(frame?.A_mm) > 0 && Number(frame?.D_mm) > 0) {
    // 2*A + D es solo la medida óptica; las charnelas/bordes añaden ~14 mm al ancho total.
    width = (2 * Number(frame.A_mm) + Number(frame.D_mm) + 14) / ipd;
  }
  return clamp(width, 1.7, 2.6);
}

/**
 * Dimensiones ópticas de la montura en unidades IPD (1.0 = distancia
 * interpupilar). Sin análisis todavía se asume una IPD adulta estándar para
 * que el armazón no nazca diminuto en la cámara en vivo.
 */
export function frameDims(frame, metrics) {
  const measuredIpd = Number(metrics?.ipd_mm_est);
  const ipd = measuredIpd > 0 ? measuredIpd : Number(frame?.A_mm) > 0 ? FALLBACK_IPD_MM : 0;
  if (frame?.A_mm && frame?.B_mm && frame?.D_mm && ipd > 0) {
    const lensW = clamp(frame.A_mm / ipd, 0.55, 1.05);
    const lensH = clamp(frame.B_mm / ipd, 0.35, 0.9);
    const lensCX = clamp((frame.A_mm + frame.D_mm) / 2 / ipd, 0.4, 0.7);
    return {
      ipd,
      lensW,
      lensH,
      lensCX,
      bridgeW: clamp(frame.D_mm / ipd, 0.12, 0.45),
    };
  }
  let fitScale = 1;
  let ratioHB = null;
  if (frame?.ancho_total_mm && metrics?.temporal_est) {
    fitScale = clamp(frame.ancho_total_mm / metrics.temporal_est, 0.85, 1.25);
  }
  if (frame?.A_mm && frame?.B_mm && frame.A_mm > 0) {
    ratioHB = clamp(frame.B_mm / frame.A_mm, 0.6, 1.0);
  }
  const lensW = 0.44 * fitScale;
  return {
    ipd,
    lensW,
    lensH: lensW * (ratioHB ?? 0.72),
    lensCX: 0.5,
    bridgeW: Math.max(0.1, 1 - lensW),
    fitScale,
  };
}

export function estimatePose(lm, cw = 1, ch = 1) {
  // Ancla compartida con el motor 2D en píxeles reales (`cw`, `ch`): usar 1×1
  // distorsionaba la IPD en fotos/videos verticales cuando había inclinación.
  const w = cw || 1;
  const h = ch || 1;
  const anchors = eyeAnchors(lm, w, h);
  if (!anchors) return null;
  const eyeL = { x: anchors.lc.x / w, y: anchors.lc.y / h };
  const eyeR = { x: anchors.rc.x / w, y: anchors.rc.y / h };
  const nose = lm[FACE_IDX.nose], fore = lm[FACE_IDX.forehead], chin = lm[FACE_IDX.chin];
  const cx = (eyeL.x + eyeR.x) / 2, cy = (eyeL.y + eyeR.y) / 2;
  const ipd = anchors.ipdPx / w;
  const roll = anchors.ang;
  const dl = Math.hypot(nose.x - eyeL.x, nose.y - eyeL.y) || 1e-6;
  const dr = Math.hypot(nose.x - eyeR.x, nose.y - eyeR.y) || 1e-6;
  const yaw = clamp(((dr - dl) / (dr + dl)) * 2.4, -0.65, 0.65);
  const faceH = Math.hypot(chin.x - fore.x, chin.y - fore.y) || 1e-6;
  // Usa la punta de la nariz (1) cuando está disponible para el pitch de respaldo;
  // el puente (168) queda a la altura de los ojos y saturaba a -22°.
  const tip = lm[1];
  const refNose = tip && Number.isFinite(tip.y) && Math.abs(tip.y - nose.y) > 0.02 ? tip : nose;
  const pitch = clamp((((refNose.y - cy) / faceH) - 0.14) * 3.2, -0.38, 0.38);
  // Corrección horizontal por puente nasal: si la nariz no está centrada entre
  // los ojos (rostro asimétrico), el armazón se desplaza para que el puente caiga
  // sobre la nariz. En coordenadas normalizadas de ancho (clamp ±5 %).
  const noseShift = clamp(nose.x - cx, -0.05, 0.05);
  return { cx, cy, ipd, roll, yaw, pitch, anchor: anchors.source, noseShift };
}

/**
 * Pose real a partir de la matriz facial 4x4 de MediaPipe (row-major).
 * Es mucho más estable que deducir pitch de la punta de la nariz: en una foto
 * frontal el heurístico daba -22° y hundía las patillas sobre las mejillas.
 * @returns {{yaw:number, pitch:number, roll:number}|null} radianes
 */
export function poseFromMatrix(data) {
  if (!data || data.length < 16) return null;
  // MediaPipe entrega la matriz 4x4 en orden fila (row-major); Three.js
  // `fromArray` la interpreta en orden columna. Sin transponer, yaw/pitch/roll
  // salen invertidos y la montura gira al revés que la cabeza (hasta ~20° en
  // fotos con inclinación).
  const m = new THREE.Matrix4().fromArray(data).transpose();
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  const e = new THREE.Euler().setFromQuaternion(q, "YXZ");
  if (![e.x, e.y, e.z].every(Number.isFinite)) return null;
  return { yaw: e.y, pitch: e.x, roll: e.z };
}

export class GlassesAR {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    // Cámara lejos con frustum amplio: al girar la cabeza los bordes del
    // armazón se acercan a la cámara y con near/far justos se recortaban.
    // En ortográfica la distancia no cambia el tamaño, solo el rango visible.
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1200);
    this.camera.position.set(0, 0, 600);
    // IBL neutro + ACES: los metales reflejan un estudio real y el acetato
    // gana brillos de laca sin quemar el color del catálogo.
    this.envTarget = setupStudioEnvironment(this.renderer, this.scene);
    addStudioLights(this.scene);
    this.group = null;
    this.key = "";
    this.glbGroups = new Map();
    this.glbToken = 0;
    this.pendingGlbForma = "";
    this.usingGlb = false;
    this.applyEntryScale = true;
    // En el informe la foto es frontal: las patillas del GLB se proyectan como
    // barras sobre las mejillas. Se recortan detrás del plano frontal.
    this.clipBack = false;
    this.clipBackZ = -0.15;
    // Oclusor craneal invisible: escribe solo en el depth buffer para ocultar
    // la patilla lejana detrás de la sien/mejilla al girar la cabeza (tanto en
    // cámara en vivo como en foto) sin recortar el aro frontal ni las bisagras.
    this.occluder = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 16),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true }),
    );
    this.occluder.renderOrder = -1;
    this.scene.add(this.occluder);
    // Estilo de lente (color/intensidad/opacidad) aplicado en caliente sobre
    // los materiales ya construidos, sin reconstruir el GLB en cada slider.
    this.lensStyle = null;
    this.lensStyleKey = "";
    // Factor (0..1] para suavizar yaw/pitch/roll en cámara en vivo al ritmo
    // de `smoothLandmarks`, evitando que la rotación tiemble respecto al rostro.
    this.poseSmoothing = 1;
    this._lastEuler = null;
    this._lastPos = null;
    this._lastScale = null;
    // Ajuste manual del usuario: escala (1 = automática), rotación en el plano
    // (grados, positivo = sentido horario en pantalla), desplazamiento lateral
    // y vertical (fracción de IPD) y cabeceo frontal/atrás (grados).
    this.userScale = 1;
    this.userRotate = 0;
    this.userOffsetX = 0;
    this.userOffsetY = 0;
    this.userTilt = 0;
  }

  /**
   * Aplica un ajuste manual normalizado. Se llama en cada frame del probador en
   * vivo (barato) y al cambiar los sliders en foto.
   * @param {{scale?: number, rotate?: number, offsetX?: number, offsetY?: number, tilt?: number}} [adjust]
   */
  setUserAdjust(adjust = {}) {
    const a = clampFrameAdjust(adjust);
    this.userScale = a.scale;
    this.userRotate = a.rotate;
    this.userOffsetX = a.offsetX;
    this.userOffsetY = a.offsetY;
    this.userTilt = a.tilt;
  }

  /**
   * Actualiza el cristal sin recompilar geometría: recorre las mallas de lente
   * del grupo actual y ajusta color/opacidad. Es seguro llamarlo cada frame:
   * si el estilo no cambió, retorna de inmediato.
   */
  setLensStyle(style, tint = "monofocal") {
    if (!style) {
      this.lensStyle = null;
      this.lensStyleKey = "";
      return;
    }
    const next = normalizeLensStyle(style, tint);
    const key = lensStyleKey(next);
    if (key === this.lensStyleKey) return;
    this.lensStyle = next;
    this.lensStyleKey = key;
    this._applyLensStyle();
  }

  _applyLensStyle() {
    if (!this.lensStyle || !this.group) return;
    const color = new THREE.Color(mixLensColor(this.lensStyle.color, this.lensStyle.intensity));
    this.group.traverse((o) => {
      if (!o.isMesh || !o.userData?.isLens) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        m.color?.copy(color);
        m.transparent = true;
        m.opacity = this.lensStyle.opacity;
        m.depthWrite = false;
        m.needsUpdate = true;
      }
    });
  }

  setModel(frame, tint = "monofocal", metrics = null) {
    const modelId = frame?.modelo || frame?.forma || "rectangular";
    const key = `${frame?.id ?? modelId}|${modelId}|${tint}|${frame?.color}|${frame?.material}|${metrics?.ipd_mm_est ?? "?"}|${frame?.ancho_total_mm ?? "?"}`;
    if (key === this.key) return;
    this.key = key;
    // Al cambiar de modelo se reinicia el suavizado para no interpolar la
    // posición/escala/rotación del armazón anterior con la del nuevo.
    this._lastEuler = null;
    this._lastPos = null;
    this._lastScale = null;
    if (this.group) this._removeGroup(this.group);
    this.group = null;
    // Dimensiones ópticas reales en unidades IPD (1.0 = tu IPD).
    // Ej: A52/D18 con IPD63 → lente 0.83, centros ±0.56, puente 0.29.
    // En vivo, antes del análisis, se usa una IPD adulta estándar para que la
    // montura nazca con el tamaño correcto y no se vea pequeña.
    const { ipd, ...dims } = frameDims(frame, metrics);

    const targetWidth = glbTargetWidth(frame, { ipd_mm_est: ipd });
    // El `scale` del manifest se calibró contra una guía genérica de la página
    // de ajuste. Cuando hay ancho total y una IPD (real o estándar) el ancho ya
    // es físico y aplicarlo encogería la montura ~25 %. Solo se usa como
    // corrección cuando la montura no declara medidas.
    this.applyEntryScale = !(ipd > 0 && Number(frame?.ancho_total_mm) > 0);
    // El color/material forma parte de la clave: el GLB se tiñe por catálogo.
    const finishKey = `${frame?.color || ""}|${frame?.material || ""}`;
    const glbKey = `${modelId}|${targetWidth.toFixed(3)}|${tint}|${this.applyEntryScale ? "s" : "n"}|${finishKey}`;
    const cachedGlb = this.glbGroups.get(glbKey);
    if (cachedGlb) {
      // El GLB ya está normalizado y cacheado: se reutiliza sin parpadeo.
      this.group = cachedGlb;
      this.usingGlb = true;
      this.scene.add(cachedGlb);
      this._applyLensStyle();
      return;
    }

    // Mientras el GLB carga se muestra el armazón procedural; si falla, se queda.
    this.group = buildGlassesGroup(frame, tint, dims);
    this.usingGlb = false;
    this.scene.add(this.group);
    this._applyLensStyle();
    this._loadGlb(frame, tint, targetWidth, glbKey);
  }

  _loadGlb(frame, tint, targetWidth, glbKey) {
    const modelId = frame?.modelo || frame?.forma || "rectangular";
    const token = ++this.glbToken;
    this.pendingGlbForma = modelId;
    loadGlb(modelId).then((loaded) => {
      if (!loaded || token !== this.glbToken || this.pendingGlbForma !== modelId) return;
      const entryScale = this.applyEntryScale ? (Number(loaded.entry?.scale) || 1) : 1;
      const width = (Number(loaded.entry?.targetWidth) || targetWidth) * entryScale;
      const key = glbKey || `${modelId}|${width.toFixed(3)}|${tint}`;
      let group = this.glbGroups.get(key);
      if (!group) {
        group = buildGlbGroup(loaded.gltf.scene, {
          targetWidth: width, entry: loaded.entry, tint, frame,
        });
        this.glbGroups.set(key, group);
      }
      if (token !== this.glbToken || this.pendingGlbForma !== modelId) return;
      const previous = this.group;
      this.group = group;
      this.usingGlb = true;
      this.scene.add(group);
      this._applyLensStyle();
      if (previous && previous !== group) this._removeGroup(previous);
    }).catch(() => {
      // Sin GLB válido se conserva el procedural; no se rompe el try-on.
    });
  }

  _removeGroup(group) {
    if (!group) return;
    this.scene?.remove(group);
    group.traverse((o) => {
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      if (o.userData?.sharedGlb) {
        // La geometría pertenece al GLTF cacheado; los materiales clonados
        // (tintados) sí son de este grupo y deben liberarse.
        mats.forEach((m) => { if (m?.userData?.owned) m.dispose?.(); });
        return;
      }
      o.geometry?.dispose?.();
      mats.forEach((m) => m.dispose?.());
    });
  }

  render(lm, cw, ch, poseOverride = null) {
    if (!this.renderer || !this.scene || !this.camera) return null;
    if (!lm || lm.length < 400 || !this.group) return null;
    if (this.canvas.width !== Math.round(cw) || this.canvas.height !== Math.round(ch)) {
      this.canvas.width = Math.round(cw);
      this.canvas.height = Math.round(ch);
      this.renderer.setSize(cw, ch, false);
    }
    this.camera.left = -cw / 2; this.camera.right = cw / 2;
    this.camera.top = ch / 2; this.camera.bottom = -ch / 2;
    this.camera.updateProjectionMatrix();
    // La posición y la escala salen de los landmarks (centro de ojos e IPD en
    // píxeles). La rotación puede venir de la matriz facial de MediaPipe, que
    // es una pose real y no una heurística de la punta de la nariz.
    const base = estimatePose(lm, cw, ch);
    if (!base) return null;
    const override = poseOverride?.matrix ? poseFromMatrix(poseOverride.matrix) : poseOverride;
    let pose = override
      ? {
        ...base,
        yaw: Number.isFinite(override.yaw) ? override.yaw : base.yaw,
        pitch: Number.isFinite(override.pitch) ? override.pitch : base.pitch,
        roll: Number.isFinite(override.roll) ? override.roll : base.roll,
      }
      : base;
    const alpha = clamp(this.poseSmoothing ?? 1, 0.1, 1);
    const adjust = clampFrameAdjust({
      scale: this.userScale,
      rotate: this.userRotate,
      offsetX: this.userOffsetX,
      offsetY: this.userOffsetY,
      tilt: this.userTilt,
    });
    const userScale = adjust.scale;
    const userRotRad = (adjust.rotate * Math.PI) / 180;
    const tiltRad = (adjust.tilt * Math.PI) / 180;
    if (alpha < 1) {
      // Suavizado de rotación primero: la pose se usa para el euler de abajo.
      const lerp = (a, b) => a + (b - a) * alpha;
      if (this._lastEuler) {
        pose = {
          ...pose,
          yaw: lerp(this._lastEuler.yaw, pose.yaw),
          pitch: lerp(this._lastEuler.pitch, pose.pitch),
          roll: lerp(this._lastEuler.roll, pose.roll),
        };
      }
      this._lastEuler = { yaw: pose.yaw, pitch: pose.pitch, roll: pose.roll };
    } else {
      this._lastEuler = null;
    }
    // El puente se alinea a la nariz cuando el rostro es asimétrico.
    const noseShiftPx = (Number(pose.noseShift) || 0) * cw;
    let px = pose.cx * cw - cw / 2 + noseShiftPx;
    let py = -(pose.cy * ch - ch / 2);
    // `pose.ipd * cw` ya está proyectado en 2D (acortado por cos(yaw)). Compensar
    // ese factor evita que la rotación 3D vuelva a encoger la montura en giros.
    // En la convención de MediaPipe (matriz facial y heurístico), +yaw apunta
    // al lado derecho del sujeto (izquierda de imagen) y +pitch mira arriba; en
    // Three.js (Y arriba, Z hacia cámara) los tres ejes llevan signo opuesto.
    const euler = new THREE.Euler(-pose.pitch + tiltRad, -pose.yaw, -(pose.roll + userRotRad), "YXZ");
    const localX = new THREE.Vector3(1, 0, 0).applyEuler(euler);
    const projScale = clamp(Math.hypot(localX.x, localX.y), 0.55, 1);
    let s = Math.max(1e-6, (pose.ipd * cw) / projScale);
    if (alpha < 1) {
      // Suavizado de posición y escala: el iris tiembla aunque la rotación no,
      // y sin esto la montura "baila" aunque el rostro esté quieto.
      const lerp = (a, b) => a + (b - a) * alpha;
      if (this._lastPos) {
        px = lerp(this._lastPos.x, px);
        py = lerp(this._lastPos.y, py);
      }
      this._lastPos = { x: px, y: py };
      if (this._lastScale) s = lerp(this._lastScale, s);
      this._lastScale = s;
    } else {
      this._lastPos = null;
      this._lastScale = null;
    }
    s = s * userScale;
    // Desplazamiento manual en unidades de IPD proyectada: +X derecha de la
    // pantalla y +Y arriba (Three.js ya crece hacia arriba). El oclusor craneal
    // no se mueve con este ajuste: la cabeza no cambia, solo la montura.
    const ipdPx = pose.ipd * cw;
    const shiftX = adjust.offsetX * ipdPx;
    const shiftY = adjust.offsetY * ipdPx;
    this.group.position.set(px + shiftX, py + shiftY, 0);
    this.group.scale.setScalar(s);
    // Orden YXZ: guiño (yaw) + cabeceo (pitch) + giro (roll)
    this.group.rotation.copy(euler);
    this.group.updateMatrixWorld(true);
    if (this.occluder) {
      // Ancho de cabeza estimado con las sienes (234/454) para adaptar la oclusión
      // a caras anchas o estrechas sin tapar los aros ni la patilla cercana.
      const tl = lm[234], tr = lm[454];
      const tPx = tl && tr
        ? Math.hypot((tr.x - tl.x) * cw, (tr.y - tl.y) * ch)
        : 0;
      const headRatio = tPx > 1 ? clamp(tPx / s, 1.75, 2.45) : 2.05;
      const headW = s * headRatio * 0.5;
      const headH = s * 1.38;
      const headD = s * 0.95;
      const centerLocal = new THREE.Vector3(0, -s * 0.14, -s * 1.16).applyEuler(euler);
      this.occluder.position.set(px + centerLocal.x, py + centerLocal.y, centerLocal.z);
      this.occluder.scale.set(headW, headH, headD);
      this.occluder.rotation.copy(euler);
      this.occluder.visible = true;
    }
    if (this.clipBack) {
      // Plano local seguro detrás de cristales/bisagras: recorta las patillas
      // largas en fotos frontales sin cortar monturas curvas (wayfarer/cuadrado).
      const clipZ = Number.isFinite(this.group.userData?.clipBackZ)
        ? this.group.userData.clipBackZ
        : this.clipBackZ;
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -clipZ);
      plane.applyMatrix4(this.group.matrixWorld);
      this.renderer.clippingPlanes = [plane];
    } else if (this.renderer.clippingPlanes.length) {
      this.renderer.clippingPlanes = [];
    }
    this.renderer.render(this.scene, this.camera);
    return { yawDeg: pose.yaw * 57.3, pitchDeg: pose.pitch * 57.3, rollDeg: pose.roll * 57.3, ipdPx: pose.ipd * cw, glb: this.usingGlb };
  }

  /**
   * Espera (como máximo `timeoutMs`) a que el GLB esté montado. Sirve al modo
   * foto, que necesita decidir entre 3D y 2D en un solo render.
   */
  whenReady(timeoutMs = 1500) {
    if (this.usingGlb) return Promise.resolve(true);
    const token = this.glbToken;
    const start = performance.now();
    return new Promise((resolve) => {
      const tick = () => {
        if (this.usingGlb) return resolve(true);
        if (this.glbToken !== token || performance.now() - start >= timeoutMs) {
          return resolve(this.usingGlb);
        }
        setTimeout(tick, 60);
      };
      tick();
    });
  }

  clear() {
    this._lastEuler = null;
    this._lastPos = null;
    this._lastScale = null;
    if (this.occluder) this.occluder.visible = false;
    if (!this.renderer) return;
    // El canvas ya tiene contexto WebGL: getContext("2d") devuelve null.
    // Para limpiarlo hay que usar el renderer y mantener el fondo transparente.
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear();
  }

  dispose() {
    const seen = new Set();
    if (this.group) {
      this._removeGroup(this.group);
      seen.add(this.group);
      this.group = null;
    }
    for (const group of this.glbGroups.values()) {
      if (!seen.has(group)) this._removeGroup(group);
      seen.add(group);
    }
    this.glbGroups.clear();
    this.glbToken += 1;
    this.pendingGlbForma = "";
    this.usingGlb = false;
    if (this.occluder) {
      this.scene?.remove(this.occluder);
      this.occluder.geometry?.dispose?.();
      this.occluder.material?.dispose?.();
      this.occluder = null;
    }
    disposeStudioEnvironment(this.scene, this.envTarget);
    this.envTarget = null;
    try {
      this.renderer?.dispose?.();
      this.renderer?.forceContextLoss?.();
    } catch { /* noop */ }
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.key = "";
  }
}
