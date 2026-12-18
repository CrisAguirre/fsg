// Micro-texturas PBR procedurales para las monturas 3D.
//
// La mayoría de los GLB del catálogo solo traen color plano (sin mapas de
// normal ni rugosidad), así que el armazón se veía como plástico liso. Este
// módulo genera una vez por acabado un juego de texturas PBR (color, normal,
// rugosidad y clearcoatNormal) con el detalle superficial real de cada material:
//
//   - acetato: pulido óptico italiano con micro-flujo sutil de celulosa.
//   - carey: concha Habana multicapa (ventanas ámbar/miel + vetas espresso).
//   - metal: cepillado anisotrópico ultrafino para oro, acero, titanio y gunmetal.
//   - mate: micro-grano arenado aterciopelado tipo TR-90 / Ultem soft-touch.
//   - cristal: pulido óptico casi espejo con mínima ondulación orgánica.
//
// Las texturas se comparten entre materiales y se cachean por acabado. No se
// liberan al desmontar el probador: viven durante toda la sesión.
import * as THREE from "three";

const SIZE = 512;
const cache = new Map();
let anisotropy = 4;

/** Ajusta el filtrado anisotrópico de todas las texturas ya generadas. */
export function setTextureAnisotropy(value) {
  const next = Math.max(1, Math.min(16, Math.round(Number(value) || 4)));
  if (next === anisotropy) return;
  anisotropy = next;
  for (const entry of cache.values()) {
    for (const tex of [entry.colorMap, entry.normalMap, entry.roughnessMap, entry.clearcoatNormalMap]) {
      if (tex) tex.anisotropy = anisotropy;
    }
  }
}

function rand(x, y, seed) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function smoothNoise(x, y, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = rand(xi, yi, seed);
  const b = rand(xi + 1, yi, seed);
  const c = rand(xi, yi + 1, seed);
  const d = rand(xi + 1, yi + 1, seed);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

function fbm(x, y, seed, octaves = 3) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += amp * smoothNoise(x * freq, y * freq, seed + i * 7);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return norm > 0 ? sum / norm : 0;
}

/** Ruido celular periódico para manchas orgánicas redondeadas de carey Habana. */
function worleyPeriodic(u, v, cellsX, cellsY, seed) {
  const gx = u * cellsX;
  const gy = v * cellsY;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  let minD2 = 10;
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const cx = ((ix + dx) % cellsX + cellsX) % cellsX;
      const cy = ((iy + dy) % cellsY + cellsY) % cellsY;
      const px = ix + dx + 0.18 + 0.64 * rand(cx, cy, seed);
      const py = iy + dy + 0.18 + 0.64 * rand(cx, cy, seed + 17);
      const d2 = (gx - px) * (gx - px) + (gy - py) * (gy - py);
      if (d2 < minD2) minD2 = d2;
    }
  }
  return Math.sqrt(minD2);
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1e-6)));
  return t * t * (3 - 2 * t);
}

function makeTexture(data, { repeat = 2, srgb = false } = {}) {
  const tex = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = anisotropy;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildNormal(height, strength) {
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const i = y * SIZE + x;
      const left = height[y * SIZE + ((x - 1 + SIZE) % SIZE)];
      const right = height[y * SIZE + ((x + 1) % SIZE)];
      const up = height[((y - 1 + SIZE) % SIZE) * SIZE + x];
      const down = height[((y + 1) % SIZE) * SIZE + x];
      let nx = (left - right) * strength;
      let ny = (down - up) * strength;
      const nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      const o = i * 4;
      data[o] = Math.round((nx * 0.5 + 0.5) * 255);
      data[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[o + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[o + 3] = 255;
    }
  }
  return data;
}

function buildFinish(finish) {
  const color = new Uint8Array(SIZE * SIZE * 4);
  const rough = new Uint8Array(SIZE * SIZE * 4);
  const height = new Float32Array(SIZE * SIZE);
  const isMetal = finish === "metal";
  const isCarey = finish === "carey";
  const isMatte = finish === "matte";
  const isGlass = finish === "transparent";
  const seed = { metal: 11, mixed: 13, carey: 23, matte: 31, transparent: 41, acetate: 17 }[finish] ?? 17;

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const u = x / SIZE;
      const v = y / SIZE;
      let h;
      let r;
      let cr;
      let cg;
      let cb;

      if (isMetal) {
        // Cepillado óptico ultrafino de doble frecuencia + leve onda satinada
        // para reflejos metálicos anisotrópicos realistas en acero/oro/titanio.
        const fineA = smoothNoise(u * 4, v * 460, seed);
        const fineB = smoothNoise(u * 36, v * 512, seed + 1);
        const sheenWave = smoothNoise(u * 2.5, v * 24, seed + 4);
        const brushed = fineA * 0.56 + fineB * 0.32 + sheenWave * 0.12;
        h = brushed;
        const c = 0.94 + (brushed - 0.5) * 0.12;
        cr = c; cg = c; cb = c;
        r = 0.78 + (brushed - 0.5) * 0.34;
      } else if (isCarey) {
        // Carey Habana multicapa real: pozos orgánicos ámbar/miel luminosos
        // rodeados de halos coñac dentro de vetas espresso profundas.
        const warpX = (fbm(u * 3.0, v * 3.0, seed + 5, 2) - 0.5) * 0.28;
        const warpY = (fbm(u * 3.0, v * 3.0, seed + 9, 2) - 0.5) * 0.28;
        const wu = (u + warpX + 1) % 1;
        const wv = (v + warpY + 1) % 1;
        const cell = worleyPeriodic(wu, wv, 5, 4, seed + 13);
        const veins = fbm(wu * 5.2, wv * 4.4, seed, 4);
        const flecks = fbm(u * 13, v * 11, seed + 11, 2);
        const grain = smoothNoise(u * 140, v * 140, seed + 2);

        // Ventana luminosa miel/ámbar en el corazón celular + halo castaño + fondo espresso.
        const honeyCore = 1 - smoothstep(0.16, 0.44, cell + (veins - 0.5) * 0.26);
        const amberHalo = 1 - smoothstep(0.32, 0.68, cell + (veins - 0.5) * 0.34);
        const darkMottle = smoothstep(0.46, 0.72, veins * 0.72 + flecks * 0.28);
        const lightMask = Math.max(0, Math.min(1, amberHalo * (1 - darkMottle * 0.55) + honeyCore * 0.55));

        h = darkMottle * 0.14 + (1 - honeyCore) * 0.08 + grain * 0.09;
        // Paleta espresso profundo (#180904) → coñac (#7c370f) → miel ámbar (#f2b14a)
        cr = 0.10 + lightMask * 0.68 + honeyCore * 0.18 - (grain - 0.5) * 0.025;
        cg = 0.038 + lightMask * 0.32 + honeyCore * 0.27 - (grain - 0.5) * 0.02;
        cb = 0.015 + lightMask * 0.08 + honeyCore * 0.12 - (grain - 0.5) * 0.012;
        // Las zonas ámbar pulidas reflejan más nítidas que las vetas oscuras.
        r = 0.86 - honeyCore * 0.14 + darkMottle * 0.08 + (grain - 0.5) * 0.04;
      } else if (isMatte) {
        // Micro-grano arenado tipo TR-90 / Ultem soft-touch aterciopelado.
        const grain = fbm(u * 132, v * 132, seed, 3);
        const micro = smoothNoise(u * 240, v * 240, seed + 5);
        h = grain * 0.72 + micro * 0.28;
        const c = 0.94 + (grain - 0.5) * 0.08;
        cr = c; cg = c; cb = c;
        r = 0.95 + (grain - 0.5) * 0.08;
      } else if (isGlass) {
        // Cristal óptico pulido: mínimo micro-relieve para glints limpios.
        const grain = smoothNoise(u * 64, v * 64, seed);
        h = grain * 0.16;
        const c = 0.996 - (grain - 0.5) * 0.012;
        cr = c; cg = c; cb = c;
        r = 0.84 + (grain - 0.5) * 0.06;
      } else {
        // Acetato pulido de óptica: lustre profundo con micro-flujo sutil de celulosa.
        const grain = fbm(u * 118, v * 118, seed, 2);
        const flow = smoothNoise(u * 3.8, v * 18, seed + 3);
        h = grain * 0.18 + flow * 0.28;
        const c = 0.985 + (grain - 0.5) * 0.018 + (flow - 0.5) * 0.02;
        cr = c; cg = c; cb = c;
        r = 0.86 + (flow - 0.5) * 0.1 + (grain - 0.5) * 0.04;
      }

      const i = (y * SIZE + x) * 4;
      const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
      color[i] = clampByte(cr);
      color[i + 1] = clampByte(cg);
      color[i + 2] = clampByte(cb);
      color[i + 3] = 255;
      const rr = clampByte(r);
      rough[i] = rr;
      rough[i + 1] = rr;
      rough[i + 2] = rr;
      rough[i + 3] = 255;
      height[y * SIZE + x] = h;
    }
  }

  const strength = isMetal ? 1.55 : isCarey ? 0.55 : isMatte ? 1.45 : isGlass ? 0.18 : 0.26;
  const normal = buildNormal(height, strength);
  const repeat = isMetal ? 3 : isCarey ? 2 : 2;
  return {
    colorMap: makeTexture(color, { repeat, srgb: true }),
    normalMap: makeTexture(normal, { repeat }),
    roughnessMap: makeTexture(rough, { repeat }),
    clearcoatNormalMap: makeTexture(normal, { repeat: repeat * 2 }),
    normalScale: isMetal ? 0.095 : isCarey ? 0.032 : isMatte ? 0.16 : isGlass ? 0.012 : 0.022,
    clearcoatNormalScale: isGlass ? 0.008 : isMatte ? 0.06 : isMetal ? 0.018 : 0.012,
  };
}

/** Texturas cacheadas de un acabado (`acetate`, `carey`, `metal`, …). */
export function getSurfaceTextures(finish = "acetate") {
  const key = String(finish || "acetate");
  if (!cache.has(key)) cache.set(key, buildFinish(key));
  return cache.get(key);
}

/**
 * Aplica detalle superficial PBR a un material de armazón. Respeta los mapas
 * horneados que ya traiga el GLB y reemplaza limpiamente mapas procedurales
 * previos cuando el usuario cambia de acabado (p. ej. Negro → Carey → Dorado → Mate).
 */
export function applySurfaceDetail(material, profile = {}, { forceMap = false } = {}) {
  if (!material) return material;
  const finish = profile.finish || "acetate";
  const surface = getSurfaceTextures(finish);
  const ud = material.userData || (material.userData = {});

  if (forceMap || !material.map || ud._procColorMap) {
    material.map = surface.colorMap;
    ud._procColorMap = true;
  }
  if (!material.normalMap || ud._procNormalMap) {
    material.normalMap = surface.normalMap;
    material.normalScale = new THREE.Vector2(surface.normalScale, surface.normalScale);
    ud._procNormalMap = true;
  }
  if (!material.roughnessMap || ud._procRoughnessMap) {
    material.roughnessMap = surface.roughnessMap;
    ud._procRoughnessMap = true;
  }

  if (material.isMeshPhysicalMaterial) {
    if (!material.clearcoatNormalMap || ud._procCoatNormalMap) {
      material.clearcoatNormalMap = surface.clearcoatNormalMap;
      material.clearcoatNormalScale = new THREE.Vector2(
        surface.clearcoatNormalScale,
        surface.clearcoatNormalScale,
      );
      ud._procCoatNormalMap = true;
    }
    material.ior = finish === "transparent" ? 1.53 : 1.5;
    material.specularIntensity = finish === "matte" ? 0.24 : finish === "transparent" ? 1 : 0.94;
    material.specularColor = new THREE.Color(0xffffff);

    if (finish === "matte") {
      material.sheen = 0.14;
      material.sheenRoughness = 0.68;
      material.sheenColor = new THREE.Color(0x6b7280);
    } else if (finish === "acetate" || finish === "carey" || finish === "mixed") {
      material.sheen = 0.06;
      material.sheenRoughness = 0.55;
      material.sheenColor = new THREE.Color(0xfff5e8);
    } else {
      material.sheen = 0;
    }

    if (finish === "metal") {
      material.anisotropy = 0.9;
      material.anisotropyRotation = 0;
    } else {
      material.anisotropy = 0;
    }
  }

  material.needsUpdate = true;
  return material;
}
