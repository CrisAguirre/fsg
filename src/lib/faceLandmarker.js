// Landmarker de MediaPipe para imágenes (foto subida o capturada).
// Singleton compartido por el probador y el informe: crear una instancia por
// consumidor duplica el modelo en memoria y puede fallar en móviles con poca RAM.
// La telemetría de MediaPipe se corta antes de cargar el CDN (privacidad).
import { blockMediapipeTelemetry } from "./mediapipeTelemetry.js";
import { MEDIAPIPE_MODEL_URL, MEDIAPIPE_WASM_URL } from "./mediapipeConfig.js";

let landmarkerPromise = null;

function create(fileset, FaceLandmarker, delegate) {
  return FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: MEDIAPIPE_MODEL_URL, delegate },
    runningMode: "IMAGE",
    numFaces: 1,
    minFaceDetectionConfidence: 0.3,
    minFacePresenceConfidence: 0.3,
    minTrackingConfidence: 0.3,
    outputFacialTransformationMatrixes: true,
  });
}

/**
 * Devuelve el landmarker de imagen, creándolo una sola vez.
 * Intenta GPU y cae a CPU si el dispositivo no tiene WebGL disponible.
 * @returns {Promise<import("@mediapipe/tasks-vision").FaceLandmarker>}
 */
export function getImageLandmarker() {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      blockMediapipeTelemetry();
      const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const fileset = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_URL);
      try {
        return await create(fileset, FaceLandmarker, "GPU");
      } catch {
        return create(fileset, FaceLandmarker, "CPU");
      }
    })().catch((err) => {
      // Si falla la descarga del CDN, permitir reintentar en la próxima llamada.
      landmarkerPromise = null;
      throw err;
    });
  }
  return landmarkerPromise;
}

/** Libera el modelo compartido (al desmontar el escáner). */
export function closeImageLandmarker() {
  const pending = landmarkerPromise;
  landmarkerPromise = null;
  pending
    ?.then((landmarker) => {
      try {
        landmarker?.close?.();
      } catch {
        /* noop */
      }
    })
    .catch(() => {});
}

function sourceSize(source) {
  return {
    w: Number(source?.naturalWidth || source?.videoWidth || source?.width || 0),
    h: Number(source?.naturalHeight || source?.videoHeight || source?.height || 0),
  };
}

function remapLandmarks(lm, mapFn) {
  return lm.map((p) => ({
    ...p,
    x: mapFn.x(p.x),
    y: mapFn.y(p.y),
  }));
}

/**
 * Detecta landmarks faciales con respaldo para selfies muy cerrados (agrega
 * margen blanco) y capturas de pantalla con bordes/banners (recorte central),
 * remapeando los puntos a coordenadas [0, 1] de la imagen original.
 * @param {import("@mediapipe/tasks-vision").FaceLandmarker} landmarker
 * @param {HTMLImageElement | HTMLCanvasElement} source
 */
export function detectImageLandmarks(landmarker, source) {
  const direct = landmarker.detect(source);
  if (direct?.faceLandmarks?.[0]) {
    return {
      lm: direct.faceLandmarks[0],
      matrix: direct.facialTransformationMatrixes?.[0]?.data ?? null,
    };
  }
  const { w, h } = sourceSize(source);
  if (w < 16 || h < 16 || typeof document === "undefined") {
    return { lm: null, matrix: null };
  }

  // Respaldo 1: margen blanco para selfies donde frente/mentón rozan el borde.
  try {
    const padX = Math.round(w * 0.22);
    const padY = Math.round(h * 0.22);
    const pw = w + padX * 2;
    const ph = h + padY * 2;
    const c = document.createElement("canvas");
    c.width = pw;
    c.height = ph;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, pw, ph);
      ctx.drawImage(source, padX, padY, w, h);
      const res = landmarker.detect(c);
      if (res?.faceLandmarks?.[0]) {
        return {
          lm: remapLandmarks(res.faceLandmarks[0], {
            x: (nx) => (nx * pw - padX) / w,
            y: (ny) => (ny * ph - padY) / h,
          }),
          matrix: res.facialTransformationMatrixes?.[0]?.data ?? null,
        };
      }
    }
  } catch {
    /* pasa al siguiente respaldo */
  }

  // Respaldo 2: recorte central para capturas con marcos blancos o textos UI.
  try {
    const sx = Math.round(w * 0.12);
    const sy = Math.round(h * 0.08);
    const sw = Math.max(32, Math.round(w * 0.76));
    const sh = Math.max(32, Math.round(h * 0.78));
    const scale = Math.max(1, 720 / Math.max(sw, sh));
    const cw = Math.round(sw * scale);
    const ch = Math.round(sh * scale);
    const c = document.createElement("canvas");
    c.width = cw;
    c.height = ch;
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(source, sx, sy, sw, sh, 0, 0, cw, ch);
      const res = landmarker.detect(c);
      if (res?.faceLandmarks?.[0]) {
        return {
          lm: remapLandmarks(res.faceLandmarks[0], {
            x: (nx) => (sx + nx * sw) / w,
            y: (ny) => (sy + ny * sh) / h,
          }),
          matrix: res.facialTransformationMatrixes?.[0]?.data ?? null,
        };
      }
    }
  } catch {
    /* noop */
  }

  return { lm: null, matrix: null };
}
