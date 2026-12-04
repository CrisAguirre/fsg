#!/usr/bin/env node
// Escanea los GLB del manifest y reporta mallas auxiliares (sin material o
// desproporcionadas) que rompen el encuadre del probador.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = "C:/Users/USUARIO/Desktop/GPV/fsg";
const manifest = JSON.parse(readFileSync(join(ROOT, "public/glasses/manifest.json"), "utf8"));

function parseGlb(path) {
  const buf = readFileSync(path);
  let off = 12, json = null;
  while (off < buf.length) {
    const len = buf.readUInt32LE(off), type = buf.readUInt32LE(off + 4);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString("utf8"));
    off += 8 + len;
  }
  return json;
}
const mul = (a, b) => {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s;
  }
  return o;
};
const ident = () => [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
const trs = (t=[0,0,0], r=[0,0,0,1], s=[1,1,1]) => {
  const [x,y,z,w]=r, x2=x+x,y2=y+y,z2=z+z, xx=x*x2,xy=x*y2,xz=x*z2,yy=y*y2,yz=y*z2,zz=z*z2,wx=w*x2,wy=w*y2,wz=w*z2;
  return [(1-(yy+zz))*s[0],(xy+wz)*s[0],(xz-wy)*s[0],0,(xy-wz)*s[1],(1-(xx+zz))*s[1],(yz+wx)*s[1],0,(xz+wy)*s[2],(yz-wx)*s[2],(1-(xx+yy))*s[2],0,t[0],t[1],t[2],1];
};
const apply = (m,p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const box = () => ({ min:[Infinity,Infinity,Infinity], max:[-Infinity,-Infinity,-Infinity] });
const expand = (b,p) => { for (let i=0;i<3;i++){ if(p[i]<b.min[i])b.min[i]=p[i]; if(p[i]>b.max[i])b.max[i]=p[i]; } };
const size = (b) => b.min.map((v,i)=>b.max[i]-v);
const round = (v) => Math.round(v*1000)/1000;

const report = [];
for (const [id, entry] of Object.entries(manifest.models)) {
  const json = parseGlb(join(ROOT, "public/glasses", entry.file));
  const nodes = json.nodes || [], meshes = json.meshes || [], mats = json.materials || [];
  const prims = [];
  const walk = (index, parent) => {
    const node = nodes[index];
    const world = mul(parent, node.matrix || trs(node.translation, node.rotation, node.scale));
    if (node.mesh != null) {
      for (const prim of meshes[node.mesh]?.primitives || []) {
        const acc = json.accessors[prim.attributes?.POSITION];
        if (!acc?.min || !acc?.max) continue;
        const b = box();
        for (const xi of [0,1]) for (const yi of [0,1]) for (const zi of [0,1]) {
          expand(b, apply(world, [xi?acc.max[0]:acc.min[0], yi?acc.max[1]:acc.min[1], zi?acc.max[2]:acc.min[2]]));
        }
        prims.push({ mat: prim.material == null ? null : (mats[prim.material]?.name ?? `material_${prim.material}`), size: size(b) });
      }
    }
    for (const c of node.children || []) walk(c, world);
  };
  for (const n of json.scenes?.[json.scene ?? 0]?.nodes || []) walk(n, ident());
  const dims = prims.map((p) => Math.max(...p.size));
  const sorted = [...dims].sort((a,b)=>a-b);
  const median = sorted.length ? sorted[Math.floor(sorted.length/2)] : 0;
  const suspicious = prims.filter((p, i) => p.mat == null || dims[i] > median * 3);
  if (suspicious.length) {
    report.push({ id, median: round(median), prims: suspicious.map((p) => ({ mat: p.mat, size: p.size.map(round) })) });
  }
}
console.log(JSON.stringify(report, null, 2));
