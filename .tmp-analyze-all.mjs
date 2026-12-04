import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const DIR = "C:/Users/USUARIO/Desktop/gpv/glb";

function parseGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error("no glTF");
  let json = null;
  let off = 12;
  while (off < buf.length) {
    const len = buf.readUInt32LE(off);
    const type = buf.readUInt32LE(off + 4);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString("utf8"));
    off += 8 + len;
  }
  return json;
}

function quatToMat(q) {
  const [x, y, z, w] = q;
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  return [
    1 - (yy + zz), xy + wz, xz - wy, 0,
    xy - wz, 1 - (xx + zz), yz + wx, 0,
    xz + wy, yz - wx, 1 - (xx + yy), 0,
    0, 0, 0, 1,
  ];
}
function matFromNode(n) {
  if (n.matrix) return [...n.matrix];
  const r = quatToMat(n.rotation || [0, 0, 0, 1]);
  const [tx, ty, tz] = n.translation || [0, 0, 0];
  const [sx, sy, sz] = n.scale || [1, 1, 1];
  const o = new Array(16).fill(0);
  o[0] = r[0] * sx; o[1] = r[1] * sx; o[2] = r[2] * sx;
  o[4] = r[4] * sy; o[5] = r[5] * sy; o[6] = r[6] * sy;
  o[8] = r[8] * sz; o[9] = r[9] * sz; o[10] = r[10] * sz;
  o[12] = tx; o[13] = ty; o[14] = tz; o[15] = 1;
  return o;
}
function mult(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
function tp(m, p) {
  const [x, y, z] = p;
  const w = m[3] * x + m[7] * y + m[11] * z + m[15] || 1;
  return [
    (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
    (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
    (m[2] * x + m[6] * y + m[10] * z + m[14]) / w,
  ];
}

function analyze(file) {
  const g = parseGlb(readFileSync(join(DIR, file)));
  const nodes = g.nodes || [];
  const sceneNodes = (g.scenes && g.scenes[g.scene ?? 0]?.nodes) || [];
  const world = new Map();
  const hasParent = (i) => nodes.some((n) => (n.children || []).includes(i));
  const visit = (i, pm) => {
    const n = nodes[i];
    if (!n) return;
    const wm = pm ? mult(pm, matFromNode(n)) : matFromNode(n);
    world.set(i, wm);
    for (const c of n.children || []) visit(c, wm);
  };
  for (const r of sceneNodes) visit(r, null);
  for (let i = 0; i < nodes.length; i++) if (!world.has(i) && !hasParent(i)) visit(i, null);

  const matCentroid = new Map();
  const matCount = new Map();
  let gmin = [Infinity, Infinity, Infinity];
  let gmax = [-Infinity, -Infinity, -Infinity];
  for (let ni = 0; ni < nodes.length; ni++) {
    const n = nodes[ni];
    if (n.mesh == null) continue;
    const wm = world.get(ni);
    if (!wm) continue;
    const mesh = g.meshes[n.mesh];
    for (const prim of mesh.primitives || []) {
      const acc = g.accessors[prim.attributes?.POSITION];
      const mi = prim.material;
      if (acc?.min && acc?.max) {
        for (const x of [acc.min[0], acc.max[0]])
          for (const y of [acc.min[1], acc.max[1]])
            for (const z of [acc.min[2], acc.max[2]]) {
              const c = tp(wm, [x, y, z]);
              for (let k = 0; k < 3; k++) {
                gmin[k] = Math.min(gmin[k], c[k]);
                gmax[k] = Math.max(gmax[k], c[k]);
              }
            }
        const center = tp(wm, [
          (acc.min[0] + acc.max[0]) / 2,
          (acc.min[1] + acc.max[1]) / 2,
          (acc.min[2] + acc.max[2]) / 2,
        ]);
        if (mi != null) {
          const e = matCentroid.get(mi) || { sum: [0, 0, 0], n: 0 };
          for (let k = 0; k < 3; k++) e.sum[k] += center[k];
          e.n++;
          matCentroid.set(mi, e);
          matCount.set(mi, (matCount.get(mi) || 0) + 1);
        }
      }
    }
  }

  const materials = (g.materials || []).map((m, i) => {
    const cen = matCentroid.get(i);
    return {
      name: m.name || `(sin nombre #${i})`,
      alpha: m.alphaMode || "OPAQUE",
      tex: !!(m.pbrMetallicRoughness?.baseColorTexture || m.normalTexture || m.pbrMetallicRoughness?.metallicRoughnessTexture),
      z: cen ? +(cen.sum[2] / cen.n).toFixed(3) : null,
      y: cen ? +(cen.sum[1] / cen.n).toFixed(3) : null,
    };
  });

  const size = [gmax[0] - gmin[0], gmax[1] - gmin[1], gmax[2] - gmin[2]];
  return {
    file,
    meshCount: (g.meshes || []).length,
    size: size.map((v) => +v.toFixed(3)),
    min: gmin.map((v) => +v.toFixed(3)),
    max: gmax.map((v) => +v.toFixed(3)),
    materials,
  };
}

const files = readdirSync(DIR).filter((f) => f.toLowerCase().endsWith(".glb")).sort();
const out = [];
for (const f of files) {
  try {
    out.push(analyze(f));
  } catch (e) {
    out.push({ file: f, error: e.message });
  }
}
writeFileSync(join("C:/Users/USUARIO/Desktop/GPV/fsg", ".tmp-models-analysis.json"), JSON.stringify(out, null, 2));
for (const r of out) {
  if (r.error) { console.log(`\n== ${r.file} ERROR ${r.error}`); continue; }
  const [x, y, z] = r.size;
  const minAxis = ["X", "Y", "Z"][r.size.indexOf(Math.min(x, y, z))];
  const lens = r.materials.filter((m) => m.alpha === "BLEND").map((m) => `${m.name}(z=${m.z})`);
  console.log(`\n== ${r.file}  size=${r.size} minAxis=${minAxis}`);
  console.log(`   mats: ${r.materials.map((m) => `${m.name}[${m.alpha}${m.tex ? "+tex" : ""} z=${m.z}]`).join(", ")}`);
  console.log(`   blend: ${lens.join("; ") || "—"}`);
}
