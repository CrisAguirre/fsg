import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { buildGlbGroup, loadGlb } from "../tryon/GlassesGLB.js";
import { addStudioLights, disposeStudioEnvironment, setupStudioEnvironment } from "../tryon/studioEnvironment.js";

const INITIAL_CAM = new THREE.Vector3(0.45, 0.16, 1.88);

/**
 * Visor 3D liviano para inspeccionar una montura individual desde cualquier ángulo.
 * Se carga de forma diferida desde el modal del catálogo para no inflar el bundle inicial.
 * @param {{
 *   frame: import("../../types").TryFrame,
 *   onError?: () => void,
 * }} props
 */
export default function FramePreview3D({ frame, onError }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [autoRotate, setAutoRotate] = useState(true);
  const autoRotateRef = useRef(true);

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
        const group = buildGlbGroup(loaded.gltf.scene, {
          targetWidth: 1.18,
          entry: loaded.entry,
          frame: {
            ...frame,
            color: loaded.entry?.frameColor === "cristal" ? "cristal" : (frame.color || "negro"),
          },
        });
        const box = new THREE.Box3().setFromObject(group);
        const center = box.getCenter(new THREE.Vector3());
        group.position.sub(center);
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
