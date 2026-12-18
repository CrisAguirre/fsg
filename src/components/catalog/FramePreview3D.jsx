import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { applyOpticalLensMaterial, buildGlbGroup, loadGlb } from "../tryon/GlassesGLB.js";
import {
  frameColorHex,
  frameMaterialProfile,
  secondaryMetalAccentHex,
  withFrameColor,
} from "../tryon/frameStyle.js";
import { applySurfaceDetail } from "../tryon/surfaceTextures.js";
import { lensPreset, mixLensColor, normalizeLensStyle } from "../tryon/lensStyle.js";
import {
  addStudioLights,
  createStudioShadowPlane,
  disposeStudioEnvironment,
  setupStudioEnvironment,
} from "../tryon/studioEnvironment.js";

const INITIAL_CAM = new THREE.Vector3(0.70, 0.25, 2.95);

function isHardwareOrPad(mesh, mat) {
  const name = `${mat?.name || ""} ${mesh?.name || ""}`;
  return /hardware|nosepad|padarm|hinge|corewire|core_.*metal|nylon/i.test(name);
}

function applyPreviewMaterials(group, frame, frameColor, transparencyPct, lensType, lensStyle) {
  if (!group || !frame) return;
  const hasManualColor = Boolean(frameColor);
  const styledFrame = hasManualColor ? withFrameColor(frame, frameColor) : frame;
  const colorHex = hasManualColor ? frameColorHex(frameColor) : "";
  const metalAccentHex = hasManualColor ? secondaryMetalAccentHex(frameColor) : "";
  const profile = frameMaterialProfile(styledFrame);
  const target = colorHex ? new THREE.Color(colorHex) : null;
  const careyTinted = target ? new THREE.Color(colorHex).lerp(new THREE.Color(0xffffff), 0.86) : null;
  const pct = Math.max(0, Math.min(100, Number(transparencyPct) || 0));
  const t = pct / 100;

  // Detecta si el GLB separa el armazón principal (`Frame_Primary`) de herrajes/plaquetas.
  let hasPrimaryFrameMat = false;
  group.traverse((o) => {
    if (!o.isMesh || o.userData?.isLens) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some((m) => m && /frame_primary|frame_crystal/i.test(m.name || ""))) {
      hasPrimaryFrameMat = true;
    }
  });

  const normLens = normalizeLensStyle(lensStyle || lensPreset(lensType), lensType);
  const lensCol = new THREE.Color(mixLensColor(normLens.color, normLens.intensity));

  group.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      if (o.userData?.isStudioShadow) continue;
      if (o.userData?.isLens) {
        applyOpticalLensMaterial(m, lensCol, normLens.opacity, lensType);
        continue;
      }

      // Captura única del estado nativo del GLB para poder volver a «Auto» / color principal sin degradar el modelo.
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
      }

      const baseCrystal = hasManualColor
        ? profile.finish === "transparent"
        : Boolean(m.userData?.nativeCrystal || snap.transparent);
      const baseOp = hasManualColor
        ? (profile.opacity ?? 1)
        : (m.userData?.nativeCrystal ? (m.userData.nativeOpacity ?? snap.opacity) : snap.opacity);
      const baseTrans = baseCrystal || baseOp < 0.99;
      const baseRough = baseCrystal ? 0.035 : (hasManualColor ? profile.roughness : (snap.roughness ?? profile.roughness));
      const baseCoat = baseCrystal ? 1 : (hasManualColor ? profile.clearcoat : (snap.clearcoat ?? profile.clearcoat));
      const baseCoatRough = baseCrystal ? 0.025 : (hasManualColor ? profile.clearcoatRoughness : (snap.clearcoatRoughness ?? profile.clearcoatRoughness));

      if (t <= 0.001) {
        if ("transmission" in m && baseCrystal) m.transmission = 0;
        m.transparent = baseTrans;
        m.opacity = baseOp;
        m.depthWrite = !baseCrystal;
        if ("roughness" in m && (!m.roughnessMap || m.userData?._procRoughnessMap)) m.roughness = baseRough;
        if ("clearcoat" in m) {
          m.clearcoat = baseCoat;
          m.clearcoatRoughness = baseCoatRough;
        }
      } else {
        if ("transmission" in m) m.transmission = 0;
        m.transparent = true;
        m.opacity = Math.max(0.14, baseOp * (1 - t * 0.84));
        m.depthWrite = pct < 25 && !baseCrystal;
        if ("roughness" in m && (!m.roughnessMap || m.userData?._procRoughnessMap)) {
          m.roughness = baseRough * (1 - t) + 0.035 * t;
        }
        if ("clearcoat" in m) {
          m.clearcoat = Math.max(baseCoat, 0.98 * t);
          m.clearcoatRoughness = Math.min(baseCoatRough, 0.035);
        }
        if ("envMapIntensity" in m) {
          m.envMapIntensity = Math.max(m.envMapIntensity ?? 1, 1.25 + 0.55 * t);
        }
      }
      m.needsUpdate = true;
    }
  });
}

/**
 * Visor 3D liviano para inspeccionar una montura individual desde cualquier ángulo,
 * con controles en vivo de color de montura, transparencia y tipo/intensidad/opacidad de lente.
 * @param {{
 *   frame: import("../../types").TryFrame,
 *   frameColor?: string,
 *   transparency?: number,
 *   lensType?: string,
 *   lensStyle?: import("../../types").LensStyle,
 *   onError?: () => void,
 * }} props
 */
export default function FramePreview3D({
  frame,
  frameColor = "",
  transparency = 0,
  lensType = "monofocal",
  lensStyle = null,
  onError,
}) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const groupRef = useRef(null);
  const styleRef = useRef({ frameColor, transparency, lensType, lensStyle });
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);

  useEffect(() => {
    styleRef.current = { frameColor, transparency, lensType, lensStyle };
    if (groupRef.current) {
      applyPreviewMaterials(groupRef.current, frame, frameColor, transparency, lensType, lensStyle);
    }
  }, [frame, frameColor, transparency, lensType, lensStyle]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) controlsRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas || !frame) return undefined;

    let dead = false;
    let rafId = 0;
    let renderer = null;
    let envTarget = null;
    let controls = null;
    let ro = null;
    let shadowMesh = null;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 40);
    camera.position.copy(INITIAL_CAM);
    cameraRef.current = camera;

    const resize = () => {
      if (!wrap || !renderer) return;
      const w = Math.max(200, wrap.clientWidth || 320);
      const h = Math.max(180, wrap.clientHeight || 220);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };

    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "low-power",
      });
      renderer.setClearColor(0x000000, 0);
      envTarget = setupStudioEnvironment(renderer, scene);
      addStudioLights(scene);

      controls = new OrbitControls(camera, canvas);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minDistance = 1.45;
      controls.maxDistance = 5.6;
      controls.autoRotate = autoRotateRef.current;
      controls.autoRotateSpeed = 1.4;
      controls.target.set(0, 0, 0);
      controlsRef.current = controls;

      resize();
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(resize);
        ro.observe(wrap);
      }

      const tick = () => {
        if (dead) return;
        rafId = requestAnimationFrame(tick);
        controls.update();
        renderer.render(scene, camera);
      };
      tick();
    } catch {
      queueMicrotask(() => {
        if (!dead) {
          setStatus("error");
          onError?.();
        }
      });
      return undefined;
    }

    const modelId = frame.modelo || frame.forma || "rectangular";
    loadGlb(modelId)
      .then((loaded) => {
        if (dead) return;
        if (!loaded?.gltf?.scene) {
          setStatus("error");
          onError?.();
          return;
        }
        const cur = styleRef.current;
        const styledFrame = cur.frameColor ? withFrameColor(frame, cur.frameColor) : frame;
        const group = buildGlbGroup(loaded.gltf.scene, {
          entry: loaded.entry,
          tint: cur.lensType || "monofocal",
          frame: styledFrame,
        });
        const box = new THREE.Box3().setFromObject(group);
        const center = box.getCenter(new THREE.Vector3());
        group.position.sub(center);
        const centeredBox = new THREE.Box3().setFromObject(group);
        shadowMesh = createStudioShadowPlane(centeredBox);
        if (shadowMesh) scene.add(shadowMesh);
        applyPreviewMaterials(
          group,
          frame,
          cur.frameColor,
          cur.transparency,
          cur.lensType,
          cur.lensStyle,
        );
        groupRef.current = group;
        scene.add(group);
        setStatus("ready");
      })
      .catch(() => {
        if (dead) return;
        setStatus("error");
        onError?.();
      });

    return () => {
      dead = true;
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      controls?.dispose();
      controlsRef.current = null;
      cameraRef.current = null;
      groupRef.current = null;
      if (shadowMesh) {
        scene.remove(shadowMesh);
        shadowMesh.geometry?.dispose?.();
        shadowMesh.material?.dispose?.();
        shadowMesh = null;
      }
      if (renderer) {
        disposeStudioEnvironment(scene, envTarget);
        renderer.dispose();
      }
    };
  }, [frame, onError]);

  const handleReset = () => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    cam.position.copy(INITIAL_CAM);
    ctrl.target.set(0, 0, 0);
    ctrl.update();
  };

  return (
    <div ref={wrapRef} className="preview3d">
      <canvas
        ref={canvasRef}
        className="preview3d__canvas"
        aria-label={`Visor 3D interactivo de ${frame?.nombre || "la montura"}`}
      />
      {status === "loading" && (
        <div className="preview3d__status" role="status">
          Cargando modelo 3D…
        </div>
      )}
      {status === "error" && (
        <div className="preview3d__status" role="status">
          Visor 3D no disponible en este navegador.
        </div>
      )}
      <div className="preview3d__hud">
        <span className="preview3d__hint">Arrastra para girar · Zoom con rueda</span>
        <div className="preview3d__actions">
          <button
            type="button"
            className={`preview3d__btn ${autoRotate ? "preview3d__btn--active" : ""}`}
            onClick={() => setAutoRotate((v) => !v)}
            aria-pressed={autoRotate}
          >
            {autoRotate ? "Pausar giro" : "Auto-giro"}
          </button>
          <button
            type="button"
            className="preview3d__btn"
            onClick={handleReset}
          >
            Centrar
          </button>
        </div>
      </div>
    </div>
  );
}
