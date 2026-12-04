import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const formas = [
  { key: "Rectangular", file: "public/glasses/rectangular.glb" },
  { key: "Cuadrado", file: "public/glasses/cuadrado.glb" },
  { key: "Redondo", file: "public/glasses/redondo.glb" },
  { key: "Aviador", file: "public/glasses/aviador.glb" },
  { key: "Wayfarer", file: "public/glasses/wayfarer.glb" },
  { key: "Cat-eye", file: "public/glasses/cat-eye.glb" },
  { key: "Rimless", file: "public/glasses/rimless.glb" },
];
const GLBS = formas.map((f) => ({ key: f.key, b64: readFileSync(f.file).toString("base64") }));
const json = JSON.stringify(GLBS);

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  body { margin:0; background:#10141c; font-family: Segoe UI, Arial, sans-serif; padding:20px; color:#eef2f8; }
  h1 { font-size:20px; margin:0 0 4px; }
  p.sub { font-size:12px; color:#8b96a6; margin:0 0 16px; }
  .grid { display:grid; grid-template-columns: repeat(3, 1fr); gap:14px; }
  .card { background:#171d29; border:1px solid #263142; border-radius:10px; overflow:hidden; }
  .card canvas { display:block; width:100%; height:300px; background:#dfe6ee; }
  .name { padding:9px 12px; font-size:14px; font-weight:700; }
  .name small { color:#8b96a6; font-weight:400; }
</style></head><body>
<h1>Render real de los GLB nuevos (vista frontal, sin rotación del manifest)</h1>
<p class="sub">Si alguno sale de lado, al revés o de espaldas, dime cuál y corrijo el rot.</p>
<div class="grid" id="grid"></div>
<script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.186.0/build/three.module.js","three/addons/":"https://unpkg.com/three@0.186.0/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const GLBS = JSON.parse(document.getElementById('data').textContent);
const grid = document.getElementById('grid');
window.__done = 0;

function load(b64) {
  return new Promise((resolve) => {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([arr], { type:'model/gltf-binary' }));
    new GLTFLoader().load(url, (gltf) => { URL.revokeObjectURL(url); resolve(gltf.scene); }, undefined, () => resolve(null));
  });
}

for (const g of GLBS) {
  const card = document.createElement('div'); card.className='card';
  const name = document.createElement('div'); name.className='name';
  name.innerHTML = g.key + ' <small id="st-'+g.key+'"></small>';
  card.appendChild(name);
  grid.appendChild(card);
  try {
    const canvas = document.createElement('canvas'); canvas.width=360; canvas.height=300; card.appendChild(canvas);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias:true }); renderer.setClearColor(0xdfe6ee,1); renderer.outputColorSpace=THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.add(new THREE.AmbientLight(0xffffff,0.85));
    const k=new THREE.DirectionalLight(0xffffff,1.6); k.position.set(2,3,4); scene.add(k);
    const f=new THREE.DirectionalLight(0xffffff,0.5); f.position.set(-3,0,2); scene.add(f);
    const cam=new THREE.PerspectiveCamera(35,360/300,0.01,1000);
    const model = await load(g.b64);
    if (!model) { document.getElementById('st-'+g.key).textContent='(error de carga)'; }
    else {
      scene.add(model);
      const box=new THREE.Box3().setFromObject(model);
      const size=box.getSize(new THREE.Vector3()), center=box.getCenter(new THREE.Vector3());
      const dist=Math.max(size.x,size.y,size.z)*1.9;
      cam.position.set(center.x, center.y, center.z+dist); cam.near=dist/100; cam.far=dist*10; cam.updateProjectionMatrix();
      renderer.render(scene,cam);
    }
    renderer.dispose();
  } catch(e) { document.getElementById('st-'+g.key).textContent='('+e.message+')'; }
  window.__done++;
  if (window.__done === GLBS.length) document.body.setAttribute('data-done','1');
}
</script>
<script type="application/json" id="data">${json}</script>
</body></html>`;

const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1.5 });
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
await page.setContent(html, { waitUntil: "load" });
await page.waitForFunction(() => document.body.getAttribute('data-done') === '1', null, { timeout: 180000 });
await page.screenshot({ path: "C:/Users/USUARIO/Desktop/Glassescanner-Render-GLBs.png", fullPage: true });
await browser.close();
console.log("OK -> C:/Users/USUARIO/Desktop/Glassescanner-Render-GLBs.png");
