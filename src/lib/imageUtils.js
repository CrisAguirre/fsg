// Utilidades de imagen del escáner: brillo de referencia y normalización de
// archivos subidos (máx. 1280 px, JPEG 0.88) antes de enviarlos al backend.

export function sampleBrightness(canvas) {
  try {
    const sw = 48;
    const sh = 48;
    const tmp = document.createElement("canvas");
    tmp.width = sw;
    tmp.height = sh;
    tmp.getContext("2d").drawImage(canvas, 0, 0, sw, sh);
    const d = tmp.getContext("2d").getImageData(0, 0, sw, sh).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) {
      sum += (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
    }
    return sum / (d.length / 4);
  } catch {
    return 0.5;
  }
}

export async function normalizeImageFile(file, { maxDim = 1280, minDim = 960, quality = 0.88 } = {}) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const limit = Math.max(320, Math.min(2048, Number(maxDim) || 1280));
      const floor = Math.max(320, Math.min(limit, Number(minDim) || 960));
      const jpegQuality = Math.max(0.5, Math.min(0.95, Number(quality) || 0.88));
      let w = img.naturalWidth || img.width || 640;
      let h = img.naturalHeight || img.height || 480;
      const maxSide = Math.max(w, h);
      if (maxSide > limit) {
        const s = limit / maxSide;
        w = Math.round(w * s);
        h = Math.round(h * s);
      } else if (maxSide < floor) {
        // Fotos pequeñas o capturas de pantalla: reescalado suave (máx 2.6x) para
        // superar el mínimo de detección frontal de OpenCV/MediaPipe.
        const s = Math.min(2.6, floor / maxSide);
        w = Math.round(w * s);
        h = Math.round(h * s);
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      // Fondo blanco para PNG/WebP con canal alfa transparente antes de pasar a JPEG.
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, w, h);
      if (sampleBrightness(canvas) < 0.34) {
        // Recupera detalle suave en selfies subexpuestos o con sombra lateral.
        ctx.save();
        ctx.filter = "brightness(1.18) contrast(1.06)";
        ctx.drawImage(canvas, 0, 0);
        ctx.restore();
      }
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const normalizedFile = new File([blob], "rostro.jpg", { type: "image/jpeg" });
            resolve({ file: normalizedFile, previewUrl: URL.createObjectURL(blob) });
          } else {
            resolve({ file, previewUrl: URL.createObjectURL(file) });
          }
        },
        "image/jpeg",
        jpegQuality,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve({ file, previewUrl: URL.createObjectURL(file) });
    };
    img.src = url;
  });
}
