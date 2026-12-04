// Métricas y anclas 2D para el GLB (MediaPipe 478): centro de ojos, IPD, roll y
// descentramiento pupilar. El dibujo vectorial y el recorte 2D se retiraron del
// probador; la montura se renderiza solo con modelos GLB.
import { eyeAnchors } from "./landmarks.js";

export function measureGlasses(lm, cw, ch) {
  const a = eyeAnchors(lm, cw, ch);
  if (!a) return null;
  const {
    lc,
    rc,
    source,
    irisL,
    irisR,
    cornerL,
    cornerR,
    eyeW,
    eyeWL,
    eyeWR,
    ipdPx,
    ang,
    cornerIpdPx,
    cornerAng,
    bridge,
    nose,
  } = a;
  const angDeg = Math.abs((ang * 180) / Math.PI);
  const asym = eyeW > 1 ? Math.abs(eyeWL - eyeWR) / eyeW : 0;
  const warnings = [];
  if (angDeg > 15) warnings.push(`Rostro rotado ${angDeg.toFixed(0)}° (máx 15°) — mira de frente`);
  if (asym > 0.25) warnings.push("Asimetría alta entre ojos — centra el rostro y mejora la luz");
  if (ipdPx < cw * 0.08) warnings.push("Rostro muy lejos — acércate a la cámara");
  return {
    lc,
    rc,
    eyeW,
    eyeWL,
    eyeWR,
    ipdPx,
    ang,
    angDeg,
    asym,
    warnings,
    nose,
    bridge,
    anchor: source,
    irisL,
    irisR,
    cornerL,
    cornerR,
    cornerIpdPx,
    cornerAng,
  };
}

// Suavizado exponencial anti-temblor para vivo (prev=null en primer frame).
export function smoothLandmarks(prev, curr, alpha = 0.55) {
  if (!curr) return prev;
  if (!prev || prev.length !== curr.length) return curr;
  const out = new Array(curr.length);
  for (let i = 0; i < curr.length; i++) {
    const p = prev[i], c = curr[i];
    out[i] = { x: p.x + (c.x - p.x) * alpha, y: p.y + (c.y - p.y) * alpha, z: (p.z ?? 0) + ((c.z ?? 0) - (p.z ?? 0)) * alpha };
  }
  return out;
}

// Descentramiento pupilar: distancia centro óptico del marco vs IPD real.
// Marco ideal: A + D ≈ IPD. Si difiere >2mm por ojo, avisar (calidad óptica).
export function pupilDecentration(frame, metrics) {
  if (!frame?.A_mm || !frame?.D_mm || !metrics?.ipd_mm_est) return null;
  const framePD = frame.A_mm + frame.D_mm;
  const diff = Math.abs(framePD - metrics.ipd_mm_est);
  return { framePD: Number(framePD.toFixed(1)), diff: Number(diff.toFixed(1)), perEye: Number((diff / 2).toFixed(1)), ok: diff <= 4 };
}
