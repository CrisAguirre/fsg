#!/usr/bin/env node
// Inspecciona los GLB del manifest en coordenadas glTF (las mismas que usa
// Three.js) para detectar modelos girados/volcados y materiales declarados que
// no existen. Uso temporal: node .tmp-inspect-glb.mjs [--json]
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = "C:/Users/USUARIO/Desktop/GPV/fsg";
const manifest = JSON.parse(readFileSync(join(ROOT, "public/glasses/manifest.json"), "utf8"));
const MODELS = manifest.models;
const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));

function parseGlb(path) {
  const buf = readFileSync(path);
  if (buf.toString("ascii", 0, 4) !== "glTF") throw new Error("no es GLB");
  let off = 12;
  let json = null;
  let bin = null;
  while (off < buf.length) {
    const len = buf.readUInt32LE(off);
    const type = buf.readUInt32LE(off + 4);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString("utf8"));
    else if (type === 0x004e4942) bin = data;
    off += 8 + len;
  }
  return { json, bin };
}

const mul = (a, b) => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c += 1) {
    for (let r = 0; r < 4; r += 1) {
      let s = 0;
      for (let k = 0; k < 4; k += 1) s += a[k * 4 + r] * b[c * 4 + k];
      o[c * 4 + r] = s;
    }
  }
  return o;
};
const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const trs = (t = [0, 0, 0], r = [0, 0, 0, 1], s = [1, 1, 1]) => {
  const [x, y, z, w] = r;
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  return [
    (1 - (yy + zz)) * s[0], (xy + wz) * s[0], (xz - wy) * s[0], 0,
    (xy - wz) * s[1], (1 - (xx + zz)) * s[1], (yz + wx) * s[1], 0,
    (xz + wy) * s[2], (yz - wx) * s[2], (1 - (xx + yy)) * s[2], 0,
    t[0], t[1], t[2], 1,
  ];
};
const apply = (m, p) => [
  m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
  m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
  m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
];

const box = () => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
const expand = (b, p) => {
  for (let i = 0; i < 3; i += 1) {
    if (p[i] < b.min[i]) b.min[i] = p[i];
    if (p[i] > b.max[i]) b.max[i] = p[i];
  }
};
const size = (b) => b.min.map((v, i) => b.max[i] - v);
const center = (b) => b.min.map((v, i) => (v + b.max[i]) / 2);
const round = (v, n = 3) => Math.round(v * 10 ** n) / 10 ** n;

function inspect(id, entry) {
  const path = join(ROOT, "public/glasses", entry.file);
  const { json } = parseGlb(path);
  const nodes = json.nodes || [];
  const meshes = json.meshes || [];
  const mats = json.materials || [];
  const matName = (i) => (i == null ? "(sin material)" : (mats[i]?.name ?? `material_${i}`));

  const global = box();
  const byMat = new Map();
  const visited = new Set();

  const walk = (index, parent) => {
    if (visited.has(index)) return;
    visited.add(index);
    const node = nodes[index];
    const local = node.matrix
      ? node.matrix
      : trs(node.translation, node.rotation, node.scale);
    const world = mul(parent, local);
    if (node.mesh != null) {
      for (const prim of meshes[node.mesh]?.primitives || []) {
        const acc = json.accessors[prim.attributes?.POSITION];
        if (!acc?.min || !acc?.max) continue;
        const b = box();
        for (let xi = 0; xi < 2; xi += 1) {
          for (let yi = 0; yi < 2; yi += 1) {
            for (let zi = 0; zi < 2; zi += 1) {
              const p = [
                xi ? acc.max[0] : acc.min[0],
                yi ? acc.max[1] : acc.min[1],
                zi ? acc.max[2] : acc.min[2],
              ];
              const wpt = apply(world, p);
              expand(global, wpt);
              expand(b, wpt);
            }
          }
        }
        const name = matName(prim.material);
        if (!byMat.has(name)) byMat.set(name, box());
        const mb = byMat.get(name);
        expand(mb, b.min);
        expand(mb, b.max);
      }
    }
    for (const child of node.children || []) walk(child, world);
  };

  const scene = json.scenes?.[json.scene ?? 0];
  for (const n of scene?.nodes || []) walk(n, ident());

  const gsize = size(global);
  const gcenter = center(global);
  const declaredLens = new Set(entry.lensMaterials || []);
  const declaredFrame = new Set(entry.frameMaterials || []);
  const names = [...byMat.keys()];

  let lensBox = box();
  let lensFound = false;
  for (const [name, b] of byMat) {
    if (declaredLens.has(name)) {
      expand(lensBox, b.min);
      expand(lensBox, b.max);
      lensFound = true;
    }
  }

  const rec = {
    id,
    forma: entry.forma,
    file: entry.file,
    size: gsize.map((v) => round(v)),
    center: gcenter.map((v) => round(v)),
    meshes: (json.meshes || []).length,
    materials: names,
    missingLens: [...declaredLens].filter((n) => !names.includes(n)),
    missingFrame: [...declaredFrame].filter((n) => !names.includes(n)),
  };

  if (lensFound) {
    const ls = size(lensBox);
    const lc = center(lensBox);
    const axis = ls.indexOf(Math.min(...ls));
    const axisName = ["X", "Y", "Z"][axis];
    const sign = lc[axis] > gcenter[axis] ? 1 : -1;
    rec.lens = {
      size: ls.map((v) => round(v)),
      center: lc.map((v) => round(v)),
      normalAxis: axisName,
      frontSign: sign > 0 ? "+" : "-",
      offset: round((lc[axis] - gcenter[axis]) / Math.max(gsize[axis], 1e-6), 3),
    };
    rec.suggestion = suggestFromNormal(axisName, sign);
  } else {
    rec.suggestion = { note: "sin materiales de cristal; revisar geometría/visual" };
  }
  return rec;
}

function suggestFromNormal(axis, sign) {
  if (axis === "Z") {
    return sign > 0
      ? { rot: [0, 0, 0], note: "frente +Z correcto" }
      : { rot: [0, 180, 0], note: "cristales al fondo: girar 180° en Y" };
  }
  if (axis === "X") {
    return sign > 0
      ? { rot: [0, -90, 0], note: "frente +X: girar -90° en Y" }
      : { rot: [0, 90, 0], note: "frente -X: girar +90° en Y" };
  }
  return sign > 0
    ? { rot: [90, 0, 0], note: "cristales hacia +Y (arriba): girar 90° en X" }
    : { rot: [-90, 0, 0], note: "cristales hacia -Y (abajo): girar -90° en X" };
}

const out = [];
for (const [id, entry] of Object.entries(MODELS)) {
  if (only.length && !only.includes(id)) continue;
  try {
    out.push(inspect(id, entry));
  } catch (err) {
    out.push({ id, error: String(err.message || err) });
  }
}

if (process.argv.includes("--json")) {
  console.log(JSON.stringify(out, null, 2));
} else {
  for (const r of out) {
    if (r.error) {
      console.log(`${r.id}: ERROR ${r.error}`);
      continue;
    }
    const sug = r.suggestion?.rot ? JSON.stringify(r.suggestion.rot) : "?";
    console.log(
      `${r.id.padEnd(22)} ${r.forma.padEnd(11)} size=${JSON.stringify(r.size).padEnd(22)} ` +
      `lens=${r.lens ? `${r.lens.normalAxis}${r.lens.frontSign}` : "—"} rot=${sug.padEnd(12)} ${r.suggestion?.note || ""}`,
    );
    if (r.missingLens.length || r.missingFrame.length) {
      console.log(`  faltan materiales: lens=${JSON.stringify(r.missingLens)} frame=${JSON.stringify(r.missingFrame)}`);
    }
  }
}
