// Montajes 2D para el informe: la foto original y las dos monturas con mejor
// compatibilidad, renderizadas en el cliente con el GLB real. Solo GLB: no hay
// respaldo vectorial ni recorte 2D en el informe. No se suben ni se persisten.
import { loadGlassesAR } from "../components/tryon/arLoader.js";
import { detectImageLandmarks, getImageLandmarker } from "./faceLandmarker.js";
import { pickDiverseFrames } from "./frameRanking.js";
import { loadFramesWithModels } from "./glbModels.js";

const MAX_SIDE = 1280;
const LIGHT_MAX_SIDE = 720;
const JPEG_QUALITY = 0.9;
const LIGHT_JPEG_QUALITY = 0.78;
const MODEL_TIMEOUT_MS = 20000;
// El informe espera al GLB real antes de componer cada montaje. Con el
// armazón procedural retirado, un timeout corto dejaba el informe vacío.
const GLB_TIMEOUT_MS = 9000;

/** Rechaza si la promesa no resuelve a tiempo (CDN lento o colgado). */
function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

export const SNAPSHOT_REASON_MESSAGE = {
  "no-photo": "No hay una fotografía disponible para generar los montajes.",
  "no-frames": "No hay monturas recomendadas para generar los montajes.",
  "no-face":
    "No se detectó un rostro claro en la foto, así que no se pudieron generar los montajes.",
  model: "No se pudo cargar el modelo de rostro. Revisa la conexión e inténtalo de nuevo.",
  render: "No se pudieron montar los modelos 3D en este dispositivo. Revisa WebGL y la conexión.",
};

/**
 * Elige las monturas mejor puntuadas que existan en el catálogo, sin repetir y
 * priorizando formas distintas para que los dos montajes del informe no sean
 * dos variantes del mismo tipo. Si no hay formas suficientes, completa por score.
 * @param {Array<{frame_id: string, score: number}>} recs
 * @param {Array<{id: string, forma?: string}>} frames
 * @param {number} limit
 */
export function pickTopFrames(recs, frames, limit = 2) {
  return pickDiverseFrames(recs, frames, limit);
}

function loadPhoto(url) {
  return new Promise((resolve) => {
    if (!url) return resolve(null);
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Genera un JPEG por montura sobre la foto original. Solo GLB: se espera a que
 * el modelo real esté montado y, si no lo está, esa montura no se incluye (no
 * se dibuja un sustituto caricaturesco). En modo ligero se reduce el canvas y
 * la calidad del JPEG, pero se mantiene el GLB: el informe es la salida
 * principal y debe mostrar la montura real.
 * @returns {Promise<{images: Array<object>, reason: string|null}>}
 */
export async function renderTryOnSnapshots({
  photoUrl,
  frames,
  recs,
  metrics,
  limit = 2,
  lightweight = false,
}) {
  if (!photoUrl) return { images: [], reason: "no-photo" };
  const framesWithModels = await loadFramesWithModels(frames);
  const picks = pickTopFrames(recs, framesWithModels, limit);
  if (picks.length === 0) return { images: [], reason: "no-frames" };

  const img = await loadPhoto(photoUrl);
  if (!img || !img.naturalWidth || !img.naturalHeight) {
    return { images: [], reason: "no-photo" };
  }

  let landmarker;
  try {
    landmarker = await withTimeout(getImageLandmarker(), MODEL_TIMEOUT_MS);
  } catch {
    return { images: [], reason: "model" };
  }

  const maxSide = lightweight ? LIGHT_MAX_SIDE : MAX_SIDE;
  const jpegQuality = lightweight ? LIGHT_JPEG_QUALITY : JPEG_QUALITY;
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const width = Math.round(img.naturalWidth * scale);
  const height = Math.round(img.naturalHeight * scale);

  // Los landmarks son independientes de la montura: se detectan una sola vez.
  // La matriz facial permite al 3D respetar la pose real (yaw/pitch/roll).
  let landmarks = null;
  let faceMatrix = null;
  try {
    ({ lm: landmarks, matrix: faceMatrix } = detectImageLandmarks(landmarker, img));
  } catch {
    return { images: [], reason: "model" };
  }
  if (!landmarks) return { images: [], reason: "no-face" };

  const base = document.createElement("canvas");
  base.width = width;
  base.height = height;
  const baseCtx = base.getContext("2d");
  if (!baseCtx) return { images: [], reason: "render" };
  baseCtx.drawImage(img, 0, 0, width, height);

  const images = [];
  let ar = null;
  try {
    for (const pick of picks) {
      // El informe conserva el color nativo real del catálogo de cada montura
      // (coherente con /catalogo y el arranque del probador 3D).
      const { frame, rec } = pick;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) continue;
      ctx.drawImage(base, 0, 0);

      let drew = false;
      try {
        if (!ar) {
          const GlassesAR = await loadGlassesAR();
          const arCanvas = document.createElement("canvas");
          arCanvas.width = width;
          arCanvas.height = height;
          ar = new GlassesAR(arCanvas);
          // Foto estática: recorta las patillas que se proyectarían sobre
          // las mejillas al aplicar la pose.
          ar.clipBack = true;
        }
        ar.setModel(frame, "monofocal", metrics);
        // Solo se compone el montaje cuando el GLB real ya está montado.
        // Antes se renderizaba el armazón procedural de espera y el informe
        // mostraba modelos caricaturescos.
        if (await ar.whenReady(GLB_TIMEOUT_MS)) {
          const pose = ar.render(
            landmarks,
            width,
            height,
            // El informe es una vista de evaluación: los lentes deben mirar al
            // frente. Se conserva el pitch/roll de la foto, pero se anula el
            // yaw para que las dos monturas no salgan giradas hacia un lado.
            faceMatrix ? { matrix: faceMatrix, yaw: 0 } : { yaw: 0 },
          );
          if (pose) {
            // Sombra de contacto suave sobre nariz y pómulos para integrar el
            // armazón 3D fotográficamente sobre el rostro en el informe.
            ctx.save();
            ctx.shadowColor = "rgba(10, 14, 22, 0.28)";
            ctx.shadowBlur = Math.max(4, Math.round(width * 0.0075));
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = Math.max(2, Math.round(height * 0.0045));
            ctx.drawImage(ar.canvas, 0, 0, width, height);
            ctx.restore();
            drew = true;
          }
        }
      } catch {
        drew = false;
      }

      // Sin GLB no se muestra un dibujo sustituto ni una foto repetida.
      if (!drew) continue;

      images.push({
        id: frame.id,
        nombre: frame.nombre ?? frame.id,
        score: Number(rec?.score) || 0,
        verdict: rec?.verdict ?? "",
        dataUrl: canvas.toDataURL("image/jpeg", jpegQuality),
      });
    }
  } finally {
    try {
      ar?.dispose?.();
    } catch {
      /* noop */
    }
  }

  return { images, reason: images.length > 0 ? null : "render" };
}
