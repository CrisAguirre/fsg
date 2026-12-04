import { chromium } from "playwright";

const browser = await chromium.launch({ args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
const page = await browser.newPage();
page.on("console", (m) => console.log("[console]", m.type(), m.text()));
page.on("pageerror", (e) => console.log("[pageerror]", e.message));

await page.setContent(`<!doctype html><html><body><canvas id="c" width="64" height="64"></canvas>
<script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.186.0/build/three.module.js","three/addons/":"https://unpkg.com/three@0.186.0/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
window.__threeOk = typeof THREE.WebGLRenderer === 'function' ? 'ok' : 'no-renderer';
try {
  const c = document.getElementById('c');
  const gl = c.getContext('webgl2') || c.getContext('webgl');
  window.__webgl = gl ? gl.constructor.name + '/' + (gl.getParameter(gl.RENDERER) || '?') : 'NO WEBGL';
} catch(e) { window.__webgl = 'ERR ' + e.message; }
const r = new THREE.WebGLRenderer({ canvas: document.getElementById('c') });
window.__renderer = 'ok';
</script></body></html>`, { waitUntil: "load" });

await page.waitForTimeout(4000);
const res = await page.evaluate(() => ({ threeOk: window.__threeOk, webgl: window.__webgl, renderer: window.__renderer }));
console.log("RESULT", JSON.stringify(res));
await browser.close();
