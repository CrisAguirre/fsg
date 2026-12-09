import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { buildGlbGroup, loadGlb } from "../tryon/GlassesGLB.js";
import {
  DEFAULT_FRAME_COLOR,
  frameColorHex,
  frameMaterialProfile,
  withFrameColor,
} from "../tryon/frameStyle.js";
import { lensPreset, mixLensColor, normalizeLensStyle } from "../tryon/lensStyle.js";
import { addStudioLights, disposeStudioEnvironment, setupStudioEnvironment } from "../tryon/studioEnvironment.js";

const INITIAL_CAM = new THREE.Vector3(0.45, 0.16, 1.88);

function applyPreviewMaterials(group, frame, frameColor, transparencyPct, lensType, lensStyle) {
  if (!group || !frame) return;
  const styledFrame = frameColor ? withFrameColor(frame, frameColor) : frame;
  const colorHex = styledFrame?.color ? frameColorHex(styledFrame.color) : "";
  const profile = frameMaterialProfile(styledFrame);
  const target = colorHex ? new THREE.Color(colorHex) : null;
  const careyTinted = target ? new THREE.Color(colorHex).lerp(new THREE.Color(0xffffff), 0.72) : null;
  const pct = Math.max(0, Math.min(100, Number(transparencyPct) || 0));
  const t = pct / 100;

  const normLens = normalizeLensStyle(lensStyle || lensPreset(lensType), lensType);
  const lensCol = new THREE.Color(mixLensColor(normLens.color, normLens.intensity));

  group.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      if (o.userData?.isLens) {
        m.color?.copy(lensCol);
        m.transparent = true;
        m.opacity = normLens.opacity;
        m.depthWrite = false;
        m.needsUpdate = true;
        continue;
      }

      if (styledFrame?.forceTint === true) {
        if (m.map) {
          m.userData = { ...m.userData, baseMap: m.userData?.baseMap ?? m.map };
          m.map = null;
        }
      } else if (m.userData?.baseMap && !m.map) {
        m.map = m.userData.baseMap;
      }

      if (m.color && target) {
        m.color.copy(profile.finish === "carey" && m.map && careyTinted ? careyTinted : target);
      }
      if ("metalness" in m && !m.metalnessMap) m.metalness = profile.metalness;
      if ("roughness" in m && !m.roughnessMap) m.roughness = profile.roughness;
      if ("clearcoat" in m) {
        m.clearcoat = profile.clearcoat;
        m.clearcoatRoughness = profile.clearcoatRoughness;
      }
      if ("envMapIntensity" in m) m.envMapIntensity = profile.envMapIntensity;

      const baseCrystal = Boolean(m.userData?.nativeCrystal);
      const baseOp = baseCrystal
        ? (m.userData.nativeOpacity ?? 0.42)
        : (profile.opacity ?? 1);
      const baseTrans = baseCrystal || profile.opacity != null;
      const baseRough = baseCrystal ? 0.05 : profile.roughness;
      const baseCoat = baseCrystal ? 0.96 : profile.clearcoat;
      const baseCoatRough = baseCrystal ? 0.05 : profile.clearcoatRoughness;

      if (t <= 0.001) {
        if ("transmission" in m && baseCrystal) m.transmission = 0;
        m.transparent = baseTrans;
        m.opacity = baseOp;
        m.depthWrite = !baseCrystal;
        if ("roughness" in m && !m.roughnessMap) m.roughness = baseRough;
        if ("clearcoat" in m) {
          m.clearcoat = baseCoat;
          m.clearcoatRoughness = baseCoatRough;
        }
      } else {
        if ("transmission" in m) m.transmission = 0;
        m.transparent = true;
        m.opacity = Math.max(0.14, baseOp * (1 - t * 0.84));
        m.depthWrite = pct < 25 && !baseCrystal;
        if ("roughness" in m && !m.roughnessMap) {
          m.roughness = baseRough * (1 - t) + 0.05 * t;
        }
        if ("clearcoat" in m) {
          m.clearcoat = Math.max(baseCoat, 0.95 * t);
          m.clearcoatRoughness = Math.min(baseCoatRough, 0.05);
        }
        if ("envMapIntensity" in m) {
          m.envMapIntensity = Math.max(m.envMapIntensity ?? 1, 1 + 0.35 * t);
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
  frameColor = DEFAULT_FRAME_COLOR,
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
      controls.minDistance = 0.95;
      controls.maxDistance = 3.6;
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
          targetWidth: 1.18,
          entry: loaded.entry,
          tint: cur.lensType || "monofocal",
          frame: styledFrame,
        });
        const box = new THREE.Box3().setFromObject(group);
        const center = box.getCenter(new THREE.Vector3());
        group.position.sub(center);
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
