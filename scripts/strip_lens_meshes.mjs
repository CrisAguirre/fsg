// Elimina del GLB las primitivas cuyo material está declarado como lente.
// Deja intactos buffers, materiales, nodos y el resto de primitivas. El lente
// visible se genera en la app (GlassesGLB) con los controles de color/opacidad.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const MANIFEST = path.join(ROOT, "public/glasses/manifest.json");
const manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));

function modelFile(entry, id) {
  const rel = String(entry.file || `${id}.glb`).replace(/^\/+/, "");
  return path.join(ROOT, "public/glasses", rel);
}

function chunks(buf) {
  const out = [];
  let offset = 12;
  while (offset < buf.readUInt32LE(8)) {
    const length = buf.readUInt32LE(offset);
    const type = buf.readUInt32LE(offset + 4);
    out.push({ type, data: buf.subarray(offset + 8, offset + 8 + length) });
    offset += 8 + length;
  }
  return out;
}

function writeGlb(file, gltf, bin) {
  const json = Buffer.from(JSON.stringify(gltf), "utf8");
  const pad = (4 - (json.length % 4)) % 4;
  const jsonChunk = Buffer.concat([json, Buffer.alloc(pad, 0x20)]);
  const hasBin = bin && bin.length > 0;
  const total = 12 + 8 + jsonChunk.length + (hasBin ? 8 + bin.length : 0);
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546c67, 0);
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(total, 8);
  const jsonHeader = Buffer.alloc(8);
  jsonHeader.writeUInt32LE(jsonChunk.length, 0);
  jsonHeader.writeUInt32LE(0x4e4f534a, 4);
  const parts = [header, jsonHeader, jsonChunk];
  if (hasBin) {
    const binHeader = Buffer.alloc(8);
    binHeader.writeUInt32LE(bin.length, 0);
    binHeader.writeUInt32LE(0x004e4942, 4);
    parts.push(binHeader, bin);
  }
  fs.writeFileSync(file, Buffer.concat(parts));
}

for (const [id, entry] of Object.entries(manifest.models)) {
  const lensMaterials = new Set(entry.lensMaterials || []);
  if (!lensMaterials.size) {
    console.log(`${id}: sin lentes declarados`);
    continue;
  }
  const file = modelFile(entry, id);
  if (!fs.existsSync(file)) {
    console.log(`${id}: archivo no encontrado (${file})`);
    continue;
  }
  const buf = fs.readFileSync(file);
  const glbChunks = chunks(buf);
  const jsonChunk = glbChunks.find((c) => c.type === 0x4e4f534a);
  const binChunk = glbChunks.find((c) => c.type === 0x004e4942);
  if (!jsonChunk) {
    console.log(`${id}: GLB sin JSON`);
    continue;
  }
  const gltf = JSON.parse(jsonChunk.data.toString("utf8"));
  let removed = 0;
  for (const mesh of gltf.meshes || []) {
    const before = mesh.primitives?.length || 0;
    mesh.primitives = (mesh.primitives || []).filter((primitive) => {
      const name = primitive.material != null
        ? gltf.materials?.[primitive.material]?.name
        : "";
      if (lensMaterials.has(name)) {
        removed += 1;
        return false;
      }
      return true;
    });
    if ((mesh.primitives?.length || 0) !== before) {
      console.log(`  mesh ${mesh.name || "?"}: ${before} → ${mesh.primitives.length} primitivas`);
    }
  }
  if (removed === 0) {
    console.log(`${id}: nada que quitar (posiblemente ya limpio)`);
    continue;
  }
  writeGlb(file, gltf, binChunk?.data);
  console.log(`${id}: ${removed} primitivas de lente eliminadas (${path.relative(ROOT, file)})`);
}
