// Cámara en vivo + landmarks MediaPipe + try-on 3D/2D.
// Encapsula el ciclo requestAnimationFrame, las sesiones cancelables y la
// liberación de la cámara/WebGL. `Frame3D` se importa dinámicamente para que
// Three.js no entre en el chunk inicial del escáner.

import { useCallback, useEffect, useRef, useState } from "react";
import { drawGlasses, smoothLandmarks } from "../components/tryon/GlassesOverlay.js";
import { loadGlassesAR } from "../components/tryon/arLoader.js";
import { blockMediapipeTelemetry } from "../lib/mediapipeTelemetry.js";
import { MEDIAPIPE_MODEL_URL, MEDIAPIPE_WASM_URL } from "../lib/mediapipeConfig.js";

let glassesARClass = null;

/**
 * @param {{
 *   tryRef: { current: import("../types").TryState },
 *   onError?: (msg: string) => void,
 *   lightweight?: boolean,
 * }} options
 */
export function useLiveCameraTryOn({ tryRef, onError, lightweight = false }) {
  const videoRef = useRef(null);
  const overlayRef = useRef(null);
  const threeLiveRef = useRef(null);
  const streamRef = useRef(null);
  const landmarkerRef = useRef(null);
  const liveSessionRef = useRef(0);
  const cameraSessionRef = useRef(0);
  const smoothLmRef = useRef(null);
  const rafRef = useRef(0);
  const arLiveRef = useRef(null);
  const [livePts, setLivePts] = useState(0);
  const [arOk, setArOk] = useState(null);

  const stopCamera = useCallback(() => {
    cameraSessionRef.current += 1;
    liveSessionRef.current += 1;
    cancelAnimationFrame(rafRef.current);
    landmarkerRef.current?.close?.();
    landmarkerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    smoothLmRef.current = null;
    try {
      arLiveRef.current?.clear();
      arLiveRef.current?.dispose?.();
    } catch {
      /* noop */
    }
    arLiveRef.current = null;
  }, []);

  const startLiveLandmarks = useCallback(async () => {
    const session = liveSessionRef.current + 1;
    liveSessionRef.current = session;
    blockMediapipeTelemetry();
    const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
    const fileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
    const landmarker = await FaceLandmarker.createFromOptions(fileset, {
      baseOptions: {
        modelAssetPath: MEDIAPIPE_MODEL_URL,
        delegate: "GPU",
      },
      outputFaceBlendshapes: false,
      outputFacialTransformationMatrixes: true,
      runningMode: "VIDEO",
      numFaces: 1,
    });
    // Si se detuvo la cámara o se inició otra sesión mientras cargaba el CDN,
    // cerrar este modelo y no arrancar un loop huérfano.
    if (session !== liveSessionRef.current || !streamRef.current) {
      landmarker.close?.();
      return;
    }
    landmarkerRef.current = landmarker;

    let lastVideoTime = -1;
    let lastTs = 0;
    const loop = async () => {
      if (session !== liveSessionRef.current) return;
      const v = videoRef.current;
      const cnv = overlayRef.current;
      if (v && cnv && v.videoWidth && v.readyState >= 2 && v.currentTime !== lastVideoTime) {
        lastVideoTime = v.currentTime;
        // Usar resolución real del video (no clientWidth) para no deformar el montaje.
        // El CSS (.scanner__overlay 100%) se encarga del escalado visual.
        if (cnv.width !== v.videoWidth || cnv.height !== v.videoHeight) {
          cnv.width = v.videoWidth;
          cnv.height = v.videoHeight;
        }
        try {
          const now = Math.max(lastTs + 1, performance.now());
          lastTs = now;
          const res = landmarker.detectForVideo(v, now);
          const pts = res?.faceLandmarks?.[0]?.length ?? 0;
          setLivePts(pts);
          const ctx = cnv.getContext("2d");
          ctx.clearRect(0, 0, cnv.width, cnv.height);
          if (pts > 0) {
            const raw = res.faceLandmarks[0];
            // Suavizado adaptativo: estable cuando el rostro está quieto (0.35)
            // y ágil cuando gira o cabecea rápido (hasta 0.85) sin retraso.
            const prevLm = smoothLmRef.current;
            let smoothAlpha = 0.55;
            if (prevLm && prevLm.length === raw.length && raw[168] && prevLm[168]) {
              const speed = Math.hypot(raw[168].x - prevLm[168].x, raw[168].y - prevLm[168].y);
              smoothAlpha = Math.min(0.85, Math.max(0.35, 0.35 + speed * 28));
            }
            const lm = smoothLandmarks(prevLm, raw, smoothAlpha);
            smoothLmRef.current = lm;
            const t = tryRef.current;
            // El 3D vive en su propio canvas; el 2D queda como fallback.
            if (t.on) {
              let drew3D = false;
              // El 3D vive en su propio canvas; el 2D queda como fallback.
              if (t.use3D && t.frame) {
                // Primer frame tras habilitar 3D: se dispara la carga y se sigue
                // mostrando el fallback 2D hasta que el chunk esté disponible.
                if (!glassesARClass) {
                  loadGlassesAR()
                    .then((Cls) => {
                      glassesARClass = Cls;
                    })
                    .catch(() => {});
                } else {
                  try {
                    // Si React recreó el canvas, el renderer anterior queda obsoleto.
                    if (arLiveRef.current && arLiveRef.current.canvas !== threeLiveRef.current) {
                      arLiveRef.current.dispose?.();
                      arLiveRef.current = null;
                    }
                    if (!arLiveRef.current && threeLiveRef.current) {
                      arLiveRef.current = new glassesARClass(threeLiveRef.current);
                    }
                    const ar = arLiveRef.current;
                    if (ar) {
                      ar.poseSmoothing = smoothAlpha;
                      ar.setModel(t.frame, t.tint, t.metrics);
                      ar.setLensStyle(t.lensStyle, t.tint);
                      ar.setUserAdjust({
                        scale: t.scale,
                        // El video y los overlays se ven en espejo (scaleX(-1)):
                        // se invierte lo horizontal para que el slider mueva la
                        // montura hacia donde el usuario la ve en pantalla.
                        rotate: -(t.rotate ?? 0),
                        offsetX: -(t.offsetX ?? 0),
                        offsetY: t.offsetY,
                        tilt: t.tilt,
                      });
                      const mat = res?.facialTransformationMatrixes?.[0]?.data ?? null;
                      const pose = ar.render(lm, cnv.width, cnv.height, mat ? { matrix: mat } : null);
                      drew3D = !!pose;
                    }
                  } catch {
                    drew3D = false;
                  }
                }
              }
              setArOk((prev) => (prev === drew3D ? prev : drew3D));
              if (!drew3D) {
                try {
                  arLiveRef.current?.clear();
                } catch {
                  /* noop */
                }
                drawGlasses(ctx, lm, v.videoWidth, v.videoHeight, cnv.width, cnv.height, t.forma, undefined, {
                  frame: t.frame,
                  metrics: t.metrics,
                  alpha: t.alpha,
                  light: 0.55,
                  tint: t.tint,
                  lensStyle: t.lensStyle,
                  scale: t.scale,
                  // Mismo espejo que la vista 3D (ver comentario arriba).
                  rotate: -(t.rotate ?? 0),
                  offsetX: -(t.offsetX ?? 0),
                  offsetY: t.offsetY,
                  tilt: t.tilt,
                });
              }
            } else {
              // Sin probador: limpiar también el canvas 3D para no dejar un armazón fantasma.
              try {
                arLiveRef.current?.clear();
              } catch {
                /* noop */
              }
              ctx.fillStyle = "rgba(0,212,255,.8)";
              const sx = cnv.width / v.videoWidth;
              const sy = cnv.height / v.videoHeight;
              for (let i = 0; i < lm.length; i += 6) {
                ctx.beginPath();
                ctx.arc(lm[i].x * v.videoWidth * sx, lm[i].y * v.videoHeight * sy, 1.6, 0, 7);
                ctx.fill();
              }
            }
          } else {
            smoothLmRef.current = null;
            try {
              arLiveRef.current?.clear();
            } catch {
              /* noop */
            }
          }
        } catch {
          /* un frame fallido no rompe el loop */
        }
      }
      if (session === liveSessionRef.current) {
        rafRef.current = requestAnimationFrame(loop);
      }
    };
    cancelAnimationFrame(rafRef.current);
    loop();
  }, [tryRef]);

  const startCamera = useCallback(async () => {
    onError?.("");
    stopCamera();
    const session = cameraSessionRef.current;
    try {
      // En modo ligero se pide menos resolución: MediaPipe procesa menos píxeles
      // por frame y el video consume menos datos/CPU en equipos modestos.
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: lightweight ? 640 : 1280 } },
        audio: false,
      });
      // Si mientras se pedía permiso se cambió de pestaña o se reintentó,
      // detener este stream huérfano.
      if (session !== cameraSessionRef.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = s;
      if (videoRef.current) {
        videoRef.current.srcObject = s;
        await videoRef.current.play().catch(() => {});
      }
      if (session !== cameraSessionRef.current) return;
      // Overlay landmarks en vivo (progresivo, no bloquea si falla la red/CDN).
      startLiveLandmarks().catch(() => {});
    } catch {
      if (session !== cameraSessionRef.current) return;
      onError?.("No se pudo abrir la cámara (permiso, HTTPS o sin cámara). Usa la pestaña Subir foto.");
    }
  }, [lightweight, onError, startLiveLandmarks, stopCamera]);

  useEffect(() => () => stopCamera(), [stopCamera]);

  return {
    videoRef,
    overlayRef,
    threeLiveRef,
    livePts,
    arOk,
    setArOk,
    startCamera,
    stopCamera,
  };
}
