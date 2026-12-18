// Armazón 3D para probador (Three.js). Carga el GLB real de la forma desde
// /glasses/manifest.json y lo ancla a la pose de los 478 landmarks. Solo GLB:
// no hay armazón procedural de respaldo (se retiró por aspecto caricaturesco).
// Uso:
//   const ar = new GlassesAR(canvas); ar.setModel(frame, tint); ar.render(lm, cw, ch, metrics)
import * as THREE from "three";
import { applyOpticalLensMaterial, buildGlbGroup, loadGlb } from "./GlassesGLB.js";
import { frameColorHex, frameMaterialProfile, secondaryMetalAccentHex } from "./frameStyle.js";
import { applySurfaceDetail } from "./surfaceTextures.js";
import { lensStyleKey, mixLensColor, normalizeLensStyle } from "./lensStyle.js";
import { eyeAnchors, FACE_IDX } from "./landmarks.js";
import { clampFrameAdjust } from "../../lib/frameAdjust.js";
import { setupStudioEnvironment, disposeStudioEnvironment, addStudioLights } from "./studioEnvironment.js";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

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
  // Ancla compartida con las métricas 2D en píxeles reales (`cw`, `ch`): usar 1×1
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
    this.loadFailed = false;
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
    this._lensTint = "monofocal";
    // Factor (0..1] para suavizar yaw/pitch/roll en cámara en vivo al ritmo
    // de `smoothLandmarks`, evitando que la rotación tiemble respecto al rostro.
    this.poseSmoothing = 1;
    this._lastEuler = null;
    this._lastPos = null;
    this._lastScale = null;
    // Ajuste manual del usuario: escala (1 = automática), rotación en el plano
    // (grados, positivo = sentido horario en pantalla), desplazamiento lateral
    // y vertical (fracción de IPD), cabeceo frontal/atrás y orientación lateral
    // (yaw, hacia dónde miran los lentes).
    this.userScale = 1;
    this.userRotate = 0;
    this.userOffsetX = 0;
    this.userOffsetY = 0;
    this.userTilt = 0;
    this.userYaw = 0;
    this._frameColorKey = "";
    this._frameTransparency = 0;
    this._frameTransparencyKey = "";
  }

  /**
   * Aplica un ajuste manual normalizado. Se llama en cada frame del probador en
   * vivo (barato) y al cambiar los sliders en foto.
   * @param {{scale?: number, rotate?: number, offsetX?: number, offsetY?: number, tilt?: number, yaw?: number}} [adjust]
   */
  setUserAdjust(adjust = {}) {
    const a = clampFrameAdjust(adjust);
    this.userScale = a.scale;
    this.userRotate = a.rotate;
    this.userOffsetX = a.offsetX;
    this.userOffsetY = a.offsetY;
    this.userTilt = a.tilt;
    this.userYaw = a.yaw;
  }

  /**
   * Recolorea el armazón en caliente, sin reconstruir el GLB. Conserva herrajes
   * metálicos, plaquetas de silicona y el acabado nativo V3 cuando no se fuerza
   * un color manual (`forceTint !== true`), en paridad con el visor 3D del catálogo.
   * @param {any} frame
   */
  setFrameColor(frame) {
    if (!this.group || !frame) return;
    const hasManualColor = frame.forceTint === true && Boolean(frame.color);
    const colorHex = hasManualColor ? frameColorHex(frame.color) : "";
    const metalAccentHex = hasManualColor ? secondaryMetalAccentHex(frame.color) : "";
    const key = `${hasManualColor ? frame.color : "native"}|${hasManualColor ? 1 : 0}|${frame.material || ""}`;
    if (key === this._frameColorKey) return;
    this._frameColorKey = key;

    const profile = frameMaterialProfile(frame);
    const target = colorHex ? new THREE.Color(colorHex) : null;
    const careyTinted = target ? new THREE.Color(colorHex).lerp(new THREE.Color(0xffffff), 0.86) : null;
    const isHardwareOrPad = (mesh, mat) => /hardware|nosepad|padarm|hinge|corewire|core_.*metal|nylon/i.test(
      `${mat?.name || ""} ${mesh?.name || ""}`,
    );

    let hasPrimaryFrameMat = false;
    this.group.traverse((o) => {
      if (!o.isMesh || o.userData?.isLens) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (mats.some((m) => m && /frame_primary|frame_crystal/i.test(m.name || ""))) {
        hasPrimaryFrameMat = true;
      }
    });

    this.group.traverse((o) => {
      if (!o.isMesh || o.userData?.isLens) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        if (!m.userData?.nativeSnapshot) {
          m.userData = {
            ...m.userData,
            nativeSnapshot: {
              color: m.color ? m.color.clone() : null,
              map: m.map ?? null,
              normalMap: m.normalMap ?? null,
              normalScale: m.normalScale?.clone?.() ?? null,
              roughnessMap: m.roughnessMap ?? null,
              clearcoatNormalMap: m.clearcoatNormalMap ?? null,
              clearcoatNormalScale: m.clearcoatNormalScale?.clone?.() ?? null,
              metalness: m.metalness,
              roughness: m.roughness,
              clearcoat: m.clearcoat,
              clearcoatRoughness: m.clearcoatRoughness,
              envMapIntensity: m.envMapIntensity,
              anisotropy: m.anisotropy,
              sheen: m.sheen,
              specularIntensity: m.specularIntensity,
              transparent: Boolean(m.transparent),
              opacity: m.opacity ?? 1,
              depthWrite: m.depthWrite !== false,
            },
          };
        }
        const snap = m.userData.nativeSnapshot;

        if (hasPrimaryFrameMat && isHardwareOrPad(o, m)) {
          if (m.color && /hardware|hinge|wirerim|padarm|bridge/i.test(`${m.name || ""} ${o.name || ""}`)) {
            if (metalAccentHex) m.color.set(metalAccentHex);
            else if (snap.color) m.color.copy(snap.color);
            m.needsUpdate = true;
          }
          continue;
        }

        if (!hasManualColor) {
          if (m.color && snap.color) m.color.copy(snap.color);
          m.map = snap.map;
          m.normalMap = snap.normalMap;
          if (snap.normalScale && m.normalScale) m.normalScale.copy(snap.normalScale);
          m.roughnessMap = snap.roughnessMap;
          if ("clearcoatNormalMap" in m) m.clearcoatNormalMap = snap.clearcoatNormalMap;
          if (snap.clearcoatNormalScale && m.clearcoatNormalScale) m.clearcoatNormalScale.copy(snap.clearcoatNormalScale);
          if ("metalness" in m && !m.metalnessMap && snap.metalness != null) m.metalness = snap.metalness;
          if ("roughness" in m && snap.roughness != null) m.roughness = snap.roughness;
          if ("clearcoat" in m && snap.clearcoat != null) {
            m.clearcoat = snap.clearcoat;
            m.clearcoatRoughness = snap.clearcoatRoughness ?? 0.08;
          }
          if ("envMapIntensity" in m && snap.envMapIntensity != null) m.envMapIntensity = snap.envMapIntensity;
          if ("anisotropy" in m && snap.anisotropy != null) m.anisotropy = snap.anisotropy;
          if ("sheen" in m && snap.sheen != null) m.sheen = snap.sheen;
          if ("specularIntensity" in m && snap.specularIntensity != null) m.specularIntensity = snap.specularIntensity;
          m.transparent = snap.transparent;
          m.opacity = snap.opacity;
          m.depthWrite = snap.depthWrite;
        } else {
          m.map = null;
          applySurfaceDetail(m, profile, { forceMap: profile.finish === "carey" });
          if (m.color && target) {
            m.color.copy(profile.finish === "carey" && m.map && careyTinted ? careyTinted : target);
          }
          if ("metalness" in m && !m.metalnessMap) m.metalness = profile.metalness;
          if ("roughness" in m && (!m.roughnessMap || m.userData?._procRoughnessMap)) m.roughness = profile.roughness;
          if ("clearcoat" in m) {
            m.clearcoat = profile.clearcoat;
            m.clearcoatRoughness = profile.clearcoatRoughness;
          }
          if ("envMapIntensity" in m) m.envMapIntensity = profile.envMapIntensity;
          if (profile.opacity != null) {
            m.transparent = true;
            m.opacity = profile.opacity;
            m.depthWrite = false;
          } else {
            m.transparent = false;
            m.opacity = 1;
            m.depthWrite = true;
          }
        }
        m.userData = {
          ...m.userData,
          _baseFinish: {
            transparent: Boolean(m.transparent),
            opacity: typeof m.opacity === "number" ? m.opacity : 1,
            depthWrite: m.depthWrite !== false,
            roughness: typeof m.roughness === "number" ? m.roughness : 0.18,
            clearcoat: typeof m.clearcoat === "number" ? m.clearcoat : 0,
            clearcoatRoughness: typeof m.clearcoatRoughness === "number" ? m.clearcoatRoughness : 0.08,
            envMapIntensity: typeof m.envMapIntensity === "number" ? m.envMapIntensity : 1,
          },
        };
        m.needsUpdate = true;
      }
    });
    this._frameTransparencyKey = "";
    this._applyFrameTransparency();
  }

  /**
   * Ajusta la transparencia suave de la montura (0 = acabado original, 100 =
   * cristal transparente estilo pasta suave), sin alterar los lentes.
   * @param {number} transparencyPct Valor en [0, 100].
   */
  setFrameTransparency(transparencyPct = 0) {
    const pct = Math.max(0, Math.min(100, Number(transparencyPct) || 0));
    if (pct === this._frameTransparency && this._frameTransparencyKey === "applied") return;
    this._frameTransparency = pct;
    this._frameTransparencyKey = "";
    this._applyFrameTransparency();
  }

  /**
   * Equivalente usando opacidad normalizada `alpha` en [0, 1] (`1` = sólido,
   * `0` = 100 % transparencia cristalina).
   * @param {number} [alpha]
   */
  setFrameAlpha(alpha = 1) {
    const a = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
    this.setFrameTransparency(Math.round((1 - a) * 100));
  }

  _applyFrameTransparency() {
    if (!this.group) return;
    const pct = this._frameTransparency;
    const key = `${pct}`;
    if (key === this._frameTransparencyKey) return;
    this._frameTransparencyKey = key;
    const t = pct / 100;
    this.group.traverse((o) => {
      if (!o.isMesh || o.userData?.isLens) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (!m) continue;
        if (!m.userData?._baseFinish) {
          m.userData = {
            ...m.userData,
            _baseFinish: {
              transparent: Boolean(m.transparent),
              opacity: typeof m.opacity === "number" ? m.opacity : 1,
              depthWrite: m.depthWrite !== false,
              roughness: typeof m.roughness === "number" ? m.roughness : 0.35,
              clearcoat: typeof m.clearcoat === "number" ? m.clearcoat : 0,
              clearcoatRoughness: typeof m.clearcoatRoughness === "number" ? m.clearcoatRoughness : 0.1,
              envMapIntensity: typeof m.envMapIntensity === "number" ? m.envMapIntensity : 1,
            },
          };
        }
        const base = m.userData._baseFinish;
        if (t <= 0.001) {
          m.transparent = base.transparent;
          m.opacity = base.opacity;
          m.depthWrite = base.depthWrite;
          if ("roughness" in m && (!m.roughnessMap || m.userData?._procRoughnessMap)) m.roughness = base.roughness;
          if ("clearcoat" in m) {
            m.clearcoat = base.clearcoat;
            m.clearcoatRoughness = base.clearcoatRoughness;
          }
          if ("envMapIntensity" in m) m.envMapIntensity = base.envMapIntensity;
        } else {
          m.transparent = true;
          m.opacity = Math.max(0.14, base.opacity * (1 - t * 0.84));
          m.depthWrite = pct < 25 ? base.depthWrite : false;
          if ("roughness" in m && (!m.roughnessMap || m.userData?._procRoughnessMap)) {
            m.roughness = base.roughness * (1 - t) + 0.035 * t;
          }
          if ("clearcoat" in m) {
            m.clearcoat = Math.max(base.clearcoat, 0.98 * t);
            m.clearcoatRoughness = Math.min(base.clearcoatRoughness, 0.035);
          }
          if ("envMapIntensity" in m) {
            m.envMapIntensity = Math.max(base.envMapIntensity, 1.25 + 0.55 * t);
          }
        }
        m.needsUpdate = true;
      }
    });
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
      this._lensTint = tint || "monofocal";
      return;
    }
    const next = normalizeLensStyle(style, tint);
    const key = `${lensStyleKey(next)}|${tint || "monofocal"}`;
    if (key === this.lensStyleKey) return;
    this.lensStyle = next;
    this.lensStyleKey = key;
    this._lensTint = tint || "monofocal";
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
        applyOpticalLensMaterial(m, color, this.lensStyle.opacity, this._lensTint);
      }
    });
  }

  setModel(frame, tint = "monofocal", metrics = null) {
    const modelId = frame?.modelo || frame?.forma || "rectangular";
    const key = `${frame?.id ?? modelId}|${modelId}|${tint}|${frame?.baseColor || frame?.color}|${frame?.material}|${metrics?.ipd_mm_est ?? "?"}|${frame?.ancho_total_mm ?? "?"}`;
    if (key === this.key) {
      this.setFrameColor(frame);
      return;
    }
    this.key = key;
    this.loadFailed = false;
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
    const { ipd } = frameDims(frame, metrics);

    const targetWidth = glbTargetWidth(frame, { ipd_mm_est: ipd });
    // El `scale` del manifest se calibró contra una guía genérica de la página
    // de ajuste. Cuando hay ancho total y una IPD (real o estándar) el ancho ya
    // es físico y aplicarlo encogería la montura ~25 %. Solo se usa como
    // corrección cuando la montura no declara medidas.
    this.applyEntryScale = !(ipd > 0 && Number(frame?.ancho_total_mm) > 0);
    // El color manual del probador no forma parte de la clave: se aplica en
    // caliente con `setFrameColor` sobre el grupo cacheado.
    const finishKey = `${frame?.baseColor || frame?.color || ""}|${frame?.material || ""}`;
    const glbKey = `${modelId}|${targetWidth.toFixed(3)}|${tint}|${this.applyEntryScale ? "s" : "n"}|${finishKey}`;
    const cachedGlb = this.glbGroups.get(glbKey);
    if (cachedGlb) {
      // El GLB ya está normalizado y cacheado: se reutiliza sin parpadeo.
      this.group = cachedGlb;
      this.usingGlb = true;
      this.scene.add(cachedGlb);
      this._frameColorKey = "";
      this._frameTransparencyKey = "";
      this._applyLensStyle();
      this.setFrameColor(frame);
      this._applyFrameTransparency();
      return;
    }

    // Solo GLB: mientras carga no hay montura y, si falla, no se inventa una
    // procedural. Los motores tratan `render()` null como "3D no disponible".
    this.group = null;
    this.usingGlb = false;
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
      this.loadFailed = false;
      const previous = this.group;
      this.group = group;
      this.usingGlb = true;
      this.scene.add(group);
      this._frameColorKey = "";
      this._frameTransparencyKey = "";
      this._applyLensStyle();
      this.setFrameColor(frame);
      this._applyFrameTransparency();
      if (previous && previous !== group) this._removeGroup(previous);
    }).catch(() => {
      // Sin GLB válido no se dibuja un sustituto: `whenReady` resuelve false y
      // los motores avisan de que el 3D no está disponible.
      if (token === this.glbToken && this.pendingGlbForma === modelId) {
        this.loadFailed = true;
      }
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
    // `poseOverride` puede traer una matriz facial y, encima, ejes sueltos
    // (p. ej. `{ matrix, yaw: 0 }` para fijar el frente en el informe).
    const override = poseOverride?.matrix
      ? { ...poseFromMatrix(poseOverride.matrix), ...poseOverride }
      : poseOverride;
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
      yaw: this.userYaw,
    });
    const userScale = adjust.scale;
    const userRotRad = (adjust.rotate * Math.PI) / 180;
    const tiltRad = (adjust.tilt * Math.PI) / 180;
    const yawRad = (adjust.yaw * Math.PI) / 180;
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
    // Orden YXZ: orientación (yaw) + cabeceo (pitch) + giro en el plano (roll).
    // El yaw manual suma al de la cabeza: positivo gira los lentes hacia la
    // derecha de la pantalla (el frente +Z se acerca a +X).
    const euler = new THREE.Euler(-pose.pitch + tiltRad, -pose.yaw + yawRad, -(pose.roll + userRotRad), "YXZ");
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
    const tl = lm[234], tr = lm[454];
    const tPx = tl && tr
      ? Math.hypot((tr.x - tl.x) * cw, (tr.y - tl.y) * ch)
      : 0;
    const minSide = Math.max(1, Math.min(cw, ch));
    // Solo en selfies muy cercanos (como 2.jpeg, rostro > 56 % del lado menor):
    // compensa la ampliación de perspectiva reduciendo un 10 % el tamaño inicial.
    const closeUpScale = (tPx > 1 && tPx / minSide > 0.56) ? 0.9 : 1;
    const BASE_TRYON_SCALE = 1.1 * closeUpScale;
    const BASE_TRYON_OFFSET_Y = -0.14;
    s = s * BASE_TRYON_SCALE * userScale;
    // Desplazamiento manual en unidades de IPD proyectada: +X derecha de la
    // pantalla y +Y arriba (Three.js ya crece hacia arriba). El oclusor craneal
    // no se mueve con este ajuste: la cabeza no cambia, solo la montura.
    const ipdPx = pose.ipd * cw;
    const shiftX = adjust.offsetX * ipdPx;
    const shiftY = (BASE_TRYON_OFFSET_Y + adjust.offsetY) * ipdPx;
    this.group.position.set(px + shiftX, py + shiftY, 0);
    this.group.scale.setScalar(s);
    // Orden YXZ: guiño (yaw) + cabeceo (pitch) + giro (roll)
    this.group.rotation.copy(euler);
    this.group.updateMatrixWorld(true);
    if (this.occluder) {
      // Ancho de cabeza estimado con las sienes (234/454) para adaptar la oclusión
      // a caras anchas o estrechas sin tapar los aros ni la patilla cercana.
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
      // Recorta la parte trasera (patillas) y conserva el frente.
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
    // Un GLB que ya falló no debe hacer esperar el timeout completo.
    if (this.loadFailed) return Promise.resolve(false);
    const token = this.glbToken;
    const start = performance.now();
    return new Promise((resolve) => {
      const tick = () => {
        if (this.usingGlb) return resolve(true);
        if (this.loadFailed) return resolve(false);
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
    this.loadFailed = false;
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
