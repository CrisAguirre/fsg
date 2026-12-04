import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const b64 = readFileSync("public/glasses/cat-eye.glb").toString("base64");

const html = `<!doctype html><html><body style="margin:0"><canvas id="c" width="600" height="500"></canvas>
<script>window.__B64 = "${b64}";</script>
<script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.186.0/build/three.module.js","three/addons/":"https://unpkg.com/three@0.186.0/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
window.__log = [];
window.__log.push('module loaded');
const bin = atob(window.__B64);
window.__log.push('atob ok len=' + bin.length);
const arr = new Uint8Array(bin.length);
for (let i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
const url = URL.createObjectURL(new Blob([arr], { type: 'model/gltf-binary' }));
window.__log.push('blob url=' + url.slice(0,40));
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias:true });
renderer.setClearColor(0xdfe6ee, 1);
const scene = new THREE.Scene();
scene.add(new THREE.AmbientLight(0xffffff, 0.85));
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(2,3,4); scene.add(key);
const cam = new THREE.PerspectiveCamera(35, 600/500, 0.01, 1000);
new GLTFLoader().load(url, (gltf) => {
  window.__log.push('gltf loaded');
  const box = new THREE.Box3().setFromObject(gltf.scene);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  window.__log.push('bbox size=' + size.x.toFixed(2)+','+size.y.toFixed(2)+','+size.z.toFixed(2));
  scene.add(gltf.scene);
  const dist = Math.max(size.x,size.y,size.z) * 1.9;
  cam.position.set(center.x, center.y, center.z + dist);
  cam.near = dist/100; cam.far = dist*10; cam.updateProjectionMatrix();
  renderer.render(scene, cam);
  window.__log.push('rendered');
  document.body.setAttribute('data-done','1');
}, (p) => { window.__log.push('progress ' + (p.loaded)); }, (e) => { window.__log.push('LOAD ERROR ' + (e && e.message ? e.message : e)); document.body.setAttribute('data-done','err'); });
</script></body></html>`;

const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
const page = await browser.newPage();
page.on("console", (m) => console.log("[console]", m.type(), m.text()));
page.on("pageerror", (e) => console.log("[pageerror]", e.message));
await page.setContent(html, { waitUntil: "load" });
await page.waitForFunction(() => document.body.getAttribute('data-done'), null, { timeout: 60000 });
const log = await page.evaluate(() => window.__log);
console.log("LOG:", JSON.stringify(log, null, 2));
await page.screenshot({ path: "C:/Users/USUARIO/Desktop/_test_cateye.png" });
await browser.close();
console.log("OK");
