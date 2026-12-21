// Try-on sobre foto capturada/subida con MediaPipe IMAGE + GLB 3D.
// Encapsula el canvas de foto, el landmarker de imagen, el renderer 3D, la
// descarga HD y la liberación de recursos al borrar la foto o desmontar.
// Solo GLB: sin recorte 2D ni dibujo vectorial de respaldo.

import { useCallback, useEffect, useRef, useState } from "react";
import { measureGlasses, pupilDecentration } from "../components/tryon/GlassesOverlay.js";
import { normalizeLensStyle } from "../components/tryon/lensStyle.js";
import { loadGlassesAR } from "../components/tryon/arLoader.js";
import { closeImageLandmarker, detectImageLandmarks, getImageLandmarker } from "../lib/faceLandmarker.js";
import { sampleBrightness } from "../lib/imageUtils.js";

export function usePhotoTryOn({
  preview,
  tryRef,
  tryId,
  tryOn,
  metrics,
  tryOpacity,
  tryLens,
  lensStyle,
  showOriginal,
  frames,
  setArOk,
  lightweight = false,
  closeOnUnmount = false,
  scale = 1,
  rotate = 0,
  offsetX = 0,
  offsetY = 0,
  tilt = 0,
  yaw = 0,
}) {
  const photoCanvasRef = useRef(null);
  const photoImgRef = useRef(null);
  const threePhotoRef = useRef(null);
  const arPhotoRef = useRef(null);
  const lastPhotoLmRef = useRef(null);
  const lastMatrixRef = useRef(null);
  const lastModeRef = useRef("none");
  const photoNatRef = useRef(null);
  // Detección (landmarks + matriz facial) cacheada por `preview`: solo depende
  // de la foto, así que cambiar de montura/lente/opacidad no re-ejecuta MediaPipe.
  const detectCacheRef = useRef(null);
  // El estilo de lente se lee por ref dentro del efecto principal para no
  // volver a ejecutar MediaPipe en cada tick de los sliders.
  const lensStyleRef = useRef(lensStyle);
  useEffect(() => {
    lensStyleRef.current = lensStyle;
  }, [lensStyle]);
  // Ajuste manual: se lee por ref para no re-ejecutar el efecto principal (y
  // MediaPipe) en cada tick; un efecto aparte re-renderiza el GLB.
  const scaleRef = useRef(scale);
  const rotateRef = useRef(rotate);
  const offsetXRef = useRef(offsetX);
  const offsetYRef = useRef(offsetY);
  const tiltRef = useRef(tilt);
  const yawRef = useRef(yaw);
  useEffect(() => {
    scaleRef.current = scale;
  }, [scale]);
  useEffect(() => {
    rotateRef.current = rotate;
  }, [rotate]);
  useEffect(() => {
    offsetXRef.current = offsetX;
  }, [offsetX]);
  useEffect(() => {
    offsetYRef.current = offsetY;
  }, [offsetY]);
  useEffect(() => {
    tiltRef.current = tilt;
  }, [tilt]);
  useEffect(() => {
    yawRef.current = yaw;
  }, [yaw]);
  const [fitInfo, setFitInfo] = useState(null);
  const [photoWarn, setPhotoWarn] = useState("");

  // Try-on en foto capturada/subida (IMAGE mode, reutiliza el mismo CDN).
  useEffect(() => {
    if (!preview) return;
    let dead = false;
    // Estado del probador derivado de las props (no del ref): los efectos del
    // hijo corren antes que el del padre que actualiza `tryRef`.
    const frame = (frames ?? []).find((f) => f.id === tryId) ?? (frames ?? [])[0] ?? null;
    const t = {
      on: tryOn && !showOriginal,
      forma: frame?.forma ?? "rectangular",
      frame,
      metrics,
      alpha: tryOpacity,
      tint: tryLens,
      lensStyle: lensStyleRef.current,
      scale: scaleRef.current,
      rotate: rotateRef.current,
      offsetX: offsetXRef.current,
      offsetY: offsetYRef.current,
      tilt: tiltRef.current,
      yaw: yawRef.current,
    };
    (async () => {
      setPhotoWarn("");
      lastPhotoLmRef.current = null;
      lastModeRef.current = "none";
      try {
        const img = photoImgRef.current;
        const cnv = photoCanvasRef.current;
        if (!img || !cnv) return;
        const arCanvas = threePhotoRef.current;
        if (arPhotoRef.current && arCanvas && arPhotoRef.current.canvas !== arCanvas) {
          try {
            arPhotoRef.current.dispose?.();
          } catch {
            /* noop */
          }
          arPhotoRef.current = null;
        }
        await /** @type {Promise<void>} */ (new Promise((r) => {
          if (img.complete && img.naturalWidth) return r();
          img.onload = () => r();
          img.onerror = () => r();
        }));
        if (dead) return;
        const W = img.naturalWidth;
        const H = img.naturalHeight;
        photoNatRef.current = { W, H };
        // En modo ligero se reduce el canvas: menos memoria y menos trabajo.
        const maxW = lightweight ? 640 : 960; // HD para zoom detalle
        const sc = Math.min(1, maxW / W);
        cnv.width = Math.round(W * sc);
        cnv.height = Math.round(H * sc);
        const ctx = cnv.getContext("2d");
        ctx.clearRect(0, 0, cnv.width, cnv.height);
        ctx.drawImage(img, 0, 0, cnv.width, cnv.height);
        const light = sampleBrightness(cnv);
        if (!t.on) {
          setFitInfo(null);
          lastPhotoLmRef.current = null;
          try {
            arPhotoRef.current?.clear();
          } catch {
            /* noop */
          }
          return;
        }
        // La foto se pinta antes de cargar MediaPipe: si el modelo tarda o falla,
        // el usuario sigue viendo su imagen (no un canvas negro).
        const landmarker = await getImageLandmarker();
        if (dead) return;
        // La detección (landmarks + matriz) solo depende de la foto: se cachea por
        // `preview` para que cambiar de montura o de lente no re-ejecute MediaPipe.
        let lm;
        let matrix;
        if (detectCacheRef.current?.key === preview) {
          ({ lm, matrix } = detectCacheRef.current);
        } else {
          ({ lm, matrix } = detectImageLandmarks(landmarker, img));
          detectCacheRef.current = { key: preview, lm, matrix };
        }
        if (!lm) {
          setFitInfo(null);
          try {
            arPhotoRef.current?.clear();
          } catch {
            /* noop */
          }
          setPhotoWarn(
            "No se detectó rostro en esta foto. Usa foto frontal, con buena luz, sin gafas oscuras.",
          );
          return;
        }
        lastMatrixRef.current = matrix;
        const meas = measureGlasses(lm, cnv.width, cnv.height);
        let drew3D = false;
        let pose3D = null;
        if (t.frame && arCanvas) {
          try {
            const GlassesAR = await loadGlassesAR();
            if (dead) return;
            if (!arPhotoRef.current) arPhotoRef.current = new GlassesAR(arCanvas);
            const ar = arPhotoRef.current;
            ar.clipBack = true;
            ar.setModel(t.frame, t.tint, t.metrics);
            ar.setLensStyle(lensStyleRef.current, t.tint);
            // Se espera al GLB real; si no está listo, no se dibuja un sustituto.
            await ar.whenReady(9000);
            if (dead) return;
            // El estilo pudo cambiar mientras cargaba el GLB.
            ar.setLensStyle(lensStyleRef.current, t.tint);
            ar.setFrameAlpha?.(t.alpha ?? 1);
            ar.setUserAdjust(t);
            pose3D = ar.render(lm, cnv.width, cnv.height, matrix ? { matrix } : null);
            drew3D = !!pose3D;
          } catch {
            drew3D = false;
          }
        }
        setArOk((prev) => (prev === drew3D ? prev : drew3D));
        if (!drew3D) {
          // Sin GLB el canvas WebGL no debe conservar el render anterior.
          try {
            arPhotoRef.current?.clear();
          } catch {
            /* noop */
          }
        }
        if (!dead) {
          lastPhotoLmRef.current = lm;
          lastModeRef.current = drew3D ? "3d" : "none";
          if (drew3D && meas) {
            const decent = pupilDecentration(t.frame, t.metrics);
            let fitScale = 1;
            if (t.frame?.ancho_total_mm && t.metrics?.temporal_est) {
              fitScale = Math.min(
                1.25,
                Math.max(0.85, t.frame.ancho_total_mm / t.metrics.temporal_est),
              );
            }
            setFitInfo({
              ipdPx: Math.round(meas.ipdPx),
              angDeg: Number(meas.angDeg.toFixed(1)),
              fitScale: Number(fitScale.toFixed(2)),
              warnings: meas.warnings,
              lensW: null,
              lensH: null,
              light: Number(light.toFixed(2)),
              decent: decent ?? null,
              mode3D: true,
              modeGlb: !!pose3D?.glb,
              modePhoto: false,
              yaw: pose3D ? Number(pose3D.yawDeg.toFixed(0)) : null,
            });
            if (meas.warnings?.length) setPhotoWarn(meas.warnings.join(" · "));
          } else {
            setFitInfo(null);
          }
        }
      } catch {
        /* foto sin try-on sigue permitiendo análisis */
      }
    })();
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview, tryId, tryOn, metrics, tryLens, showOriginal, frames, lightweight]);

  // Cambios de lente/transparencia/tamaño/posición/inclinación en caliente: el GLB muta los
  // materiales y re-renderiza con la pose cacheada, sin volver a ejecutar
  // MediaPipe por cada tick del slider.
  useEffect(() => {
    const lm = lastPhotoLmRef.current;
    const cnv = photoCanvasRef.current;
    const ar = arPhotoRef.current;
    if (!lm || !cnv || !ar || lastModeRef.current !== "3d" || !threePhotoRef.current) return;
    const style = normalizeLensStyle(lensStyle, tryLens);
    try {
      ar.setLensStyle(style, tryLens);
      ar.setFrameAlpha?.(tryOpacity ?? 1);
      ar.setUserAdjust({ scale, rotate, offsetX, offsetY, tilt, yaw });
      ar.render(lm, cnv.width, cnv.height, lastMatrixRef.current ? { matrix: lastMatrixRef.current } : null);
    } catch {
      /* mantiene el último render válido */
    }
  }, [lensStyle, tryLens, tryOpacity, scale, rotate, offsetX, offsetY, tilt, yaw]);

  // El canvas 3D de la foto se desmonta con la página: liberar su contexto WebGL.
  useEffect(() => {
    return () => {
      try {
        arPhotoRef.current?.dispose?.();
      } catch {
        /* noop */
      }
      arPhotoRef.current = null;
      // El landmarker es compartido con el informe: solo la página que lo
      // posee lo libera, no cada consumidor que se desmonta.
      if (closeOnUnmount) closeImageLandmarker();
    };
  }, [closeOnUnmount]);

  const resetPhotoTryOn = useCallback(() => {
    lastPhotoLmRef.current = null;
    detectCacheRef.current = null;
    try {
      arPhotoRef.current?.clear();
      arPhotoRef.current?.dispose?.();
    } catch {
      /* noop */
    }
    arPhotoRef.current = null;
    setFitInfo(null);
    setPhotoWarn("");
  }, []);

  const composeMontageDataUrl = useCallback(async () => {
    // Compone la foto a resolución natural con el GLB real. Si el modelo no está
    // disponible devuelve la foto base (nunca un dibujo sustituto).
    try {
      const img = photoImgRef.current;
      const lm = lastPhotoLmRef.current;
      const nat = photoNatRef.current;
      const t = tryRef.current;
      if (img && lm && nat && t.frame) {
        const full = document.createElement("canvas");
        full.width = nat.W;
        full.height = nat.H;
        const fctx = full.getContext("2d");
        fctx.drawImage(img, 0, 0, nat.W, nat.H);

        const overlay = threePhotoRef.current;
        if (overlay && arPhotoRef.current) {
          const prevW = overlay.width;
          const prevH = overlay.height;
          const maxTexture = lightweight ? 2048 : 4096;
          const hd = Math.min(1, maxTexture / Math.max(nat.W, nat.H));
          const rw = Math.max(2, Math.round(nat.W * hd));
          const rh = Math.max(2, Math.round(nat.H * hd));
          const matrix = lastMatrixRef.current;
          try {
            arPhotoRef.current.setModel(t.frame, t.tint, t.metrics);
            arPhotoRef.current.setLensStyle(t.lensStyle, t.tint);
            arPhotoRef.current.setFrameAlpha?.(t.alpha ?? 1);
            arPhotoRef.current.setUserAdjust({
              scale: t.scale,
              rotate: t.rotate,
              offsetX: t.offsetX,
              offsetY: t.offsetY,
              tilt: t.tilt,
              yaw: t.yaw,
            });
            await arPhotoRef.current.whenReady(3000);
            const pose = arPhotoRef.current.render(lm, rw, rh, matrix ? { matrix } : null);
            if (pose) fctx.drawImage(overlay, 0, 0, nat.W, nat.H);
          } catch {
            /* devuelve la foto base */
          } finally {
            try {
              arPhotoRef.current.render(lm, prevW, prevH, matrix ? { matrix } : null);
            } catch {
              /* noop */
            }
          }
        }

        return {
          url: full.toDataURL("image/jpeg", lightweight ? 0.85 : 0.95),
          hd: true,
        };
      }
    } catch {
      /* fallback abajo */
    }
    const cnv = photoCanvasRef.current;
    if (!cnv) return null;
    return {
      url: cnv.toDataURL("image/jpeg", lightweight ? 0.82 : 0.92),
      hd: false,
    };
  }, [lightweight, tryRef]);

  const downloadHD = useCallback(async () => {
    const res = await composeMontageDataUrl();
    if (!res?.url) return;
    const a = document.createElement("a");
    a.href = res.url;
    a.download = res.hd
      ? `escaner-facial-HD-${tryId || "montura"}.jpg`
      : `escaner-facial-${tryId || "montura"}.jpg`;
    a.click();
  }, [composeMontageDataUrl, tryId]);

  const downloadMontagePdf = useCallback(async () => {
    const res = await composeMontageDataUrl();
    if (!res?.url) return;
    const frame = tryRef.current?.frame;
    const title = frame?.nombre || "Montaje 3D";
    const dims = frame?.A_mm
      ? `${frame.A_mm}□${frame.D_mm ?? "—"} · ${frame.forma || ""}`
      : "";
    const dateStr = new Date().toLocaleDateString("es-CO", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const safe = (s) =>
      String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
    const win = window.open("", "_blank", "noopener,noreferrer");
    if (!win) return;
    win.document.open();
    win.document.write(`<!doctype html>
<html lang="es"><head><meta charset="utf-8" />
<title>Montaje 3D · ${safe(title)} · Grupo Prisma Visión</title>
<style>
  @page { size: A4; margin: 16mm; }
  body { margin: 0; font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; text-align: center; }
  header { border-bottom: 2px solid #0b2a3d; padding-bottom: 10px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: baseline; }
  h1 { margin: 0; font-size: 16pt; color: #0b2a3d; }
  .meta { font-size: 9pt; color: #475569; }
  figure { margin: 0 auto; max-width: 100%; }
  img { max-width: 100%; max-height: 210mm; border-radius: 10px; border: 1px solid #cbd5e1; object-fit: contain; }
  figcaption { margin-top: 10px; font-size: 11pt; font-weight: 600; color: #0b2a3d; }
  figcaption small { display: block; font-weight: 400; color: #475569; font-size: 9pt; margin-top: 3px; }
</style></head><body>
  <header>
    <h1>Grupo Prisma Visión · Montaje 3D</h1>
    <span class="meta">${safe(dateStr)}</span>
  </header>
  <figure>
    <img src="${res.url}" alt="${safe(title)}" />
    <figcaption>${safe(title)}<small>${safe(dims)}</small></figcaption>
  </figure>
</body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => {
      try {
        win.print();
      } catch {
        /* noop */
      }
    }, 250);
  }, [composeMontageDataUrl, tryRef]);

  return {
    photoCanvasRef,
    photoImgRef,
    threePhotoRef,
    fitInfo,
    photoWarn,
    downloadHD,
    downloadMontagePdf,
    resetPhotoTryOn,
  };
}
