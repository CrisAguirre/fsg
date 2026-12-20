import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fsgRoot = path.resolve(__dirname, "..");
const gpvRoot = path.resolve(fsgRoot, "..");
const outPdf = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(gpvRoot, "output/Informe-Auditoria-Fuente-de-Verdad-Grupo-Prisma-Vision-2026-12-20.pdf");

const toDataUri = (filePath, mime) => {
  if (!fs.existsSync(filePath)) return "";
  return `data:${mime};base64,${fs.readFileSync(filePath).toString("base64")}`;
};

const logoUri = toDataUri(path.join(fsgRoot, "src/assets/logoblack.png"), "image/png");
const verifySheetUri = toDataUri(
  "C:/Users/USUARIO/.gemini/antigravity/brain/86578614-c56d-486d-ae7a-a78b118f8ff1/scratch/sheet_p4_verified_2x.jpg",
  "image/jpeg",
);

const html = String.raw`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>Informe de Auditoría 1-a-1 Fuente de Verdad · Grupo Prisma Visión</title>
<style>
  @page { size: A4; margin: 16mm 15mm 16mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #1e293b;
    font-family: "Segoe UI", Arial, sans-serif;
    font-size: 9.4pt;
    line-height: 1.45;
  }
  h1, h2, h3, h4 {
    color: #0b2a3d;
    font-family: "Segoe UI Semibold", "Segoe UI", Arial, sans-serif;
    margin-top: 0;
  }
  h2 {
    font-size: 13.5pt;
    margin: 14px 0 8px;
    padding-bottom: 4px;
    border-bottom: 2px solid #0f6f9c;
    page-break-after: avoid;
  }
  h3 {
    font-size: 10.6pt;
    margin: 10px 0 4px;
    color: #0f4c6e;
    page-break-after: avoid;
  }
  p { margin: 0 0 7px; }
  ul { margin: 0 0 8px; padding-left: 18px; }
  li { margin-bottom: 3px; }
  .header-banner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 3px solid #0b2a3d;
    padding-bottom: 12px;
    margin-bottom: 14px;
  }
  .header-banner img { height: 46px; object-fit: contain; display: block; margin: 0 0 4px auto; }
  .header-meta { text-align: right; font-size: 8.5pt; color: #475569; }
  .title-block h1 { font-size: 17.5pt; margin: 0 0 4px; color: #0b2a3d; }
  .title-block .subtitle { font-size: 10pt; color: #0f6f9c; font-weight: 600; margin: 0; }
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin: 12px 0 14px;
  }
  .kpi {
    background: #f8fafc;
    border: 1px solid #cbd5e1;
    border-top: 3px solid #0f6f9c;
    border-radius: 6px;
    padding: 8px 10px;
    text-align: center;
  }
  .kpi.ok { border-top-color: #15803d; background: #f0fdf4; }
  .kpi .val { font-size: 15.5pt; font-weight: 700; color: #0b2a3d; line-height: 1.15; }
  .kpi .lbl { font-size: 7.8pt; color: #475569; margin-top: 3px; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 8px 0 12px;
    font-size: 8.6pt;
  }
  th, td {
    border: 1px solid #cbd5e1;
    padding: 5.5px 7px;
    text-align: left;
    vertical-align: top;
  }
  th {
    background: #0b2a3d;
    color: #ffffff;
    font-weight: 600;
  }
  tr:nth-child(even) td { background: #f8fafc; }
  .stage-card {
    border: 1px solid #cbd5e1;
    border-left: 4px solid #0f6f9c;
    border-radius: 5px;
    padding: 8px 11px;
    margin-bottom: 8px;
    background: #ffffff;
    page-break-inside: avoid;
  }
  .stage-title {
    font-weight: 700;
    color: #0b2a3d;
    font-size: 9.8pt;
    margin-bottom: 3px;
  }
  .badge {
    display: inline-block;
    font-size: 7.5pt;
    font-weight: 700;
    padding: 1px 6px;
    border-radius: 999px;
    background: #dcfce7;
    color: #166534;
    border: 1px solid #86efac;
    vertical-align: middle;
    margin-left: 6px;
  }
  .evidence-box {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 8px;
    background: #f8fafc;
    margin: 8px 0 12px;
    page-break-inside: avoid;
  }
  .evidence-box img {
    width: 100%;
    max-height: 112mm;
    object-fit: contain;
    margin: 0 auto;
    border-radius: 4px;
    border: 1px solid #e2e8f0;
    display: block;
  }
  .evidence-cap {
    font-size: 8pt;
    color: #475569;
    margin-top: 5px;
    text-align: center;
  }
  .sla-box {
    margin-top: 14px;
    padding: 13px 15px;
    border: 2px solid #0b2a3d;
    border-left: 7px solid #15803d;
    border-radius: 8px;
    background: #f0fdf4;
    page-break-inside: avoid;
  }
  .sla-box h3 {
    margin: 0 0 6px;
    color: #14532d;
    font-size: 11.2pt;
    text-transform: uppercase;
    letter-spacing: 0.3px;
  }
  .sla-box p {
    margin: 0;
    font-size: 9.6pt;
    color: #0f172a;
    line-height: 1.5;
  }
  .page-break { page-break-before: always; }
  .footer-note {
    margin-top: 12px;
    padding-top: 8px;
    border-top: 1px solid #cbd5e1;
    font-size: 8pt;
    color: #64748b;
    display: flex;
    justify-content: space-between;
  }
</style>
</head>
<body>

<div class="header-banner">
  <div class="title-block">
    <h1>Informe de Auditoría 1-a-1 del Catálogo 3D</h1>
    <p class="subtitle">Verificación contra Fuente Única de Verdad · Óptica Grupo Prisma Visión</p>
  </div>
  <div>
    ${logoUri ? `<img src="${logoUri}" alt="Grupo Prisma Visión" />` : ""}
    <div class="header-meta">
      <strong>Fecha:</strong> 20 de diciembre de 2026<br/>
      <strong>Plataforma:</strong> Glassescanner · Catálogo y Probador 3D<br/>
      <strong>Estado:</strong> Desplegado (R2 + Git Front/Back)
    </div>
  </div>
</div>

<p>
  El presente informe documenta los resultados de la auditoría integral ejecutada el <strong>20 de diciembre de 2026</strong>
  para corroborar la correspondencia exacta 1-a-1 entre el inventario de monturas modeladas en 3D y la carpeta oficial
  <strong>«fuente de verdad»</strong> consolidada con las fotografías exportadas directamente desde los catálogos PDF del cliente.
  El objetivo fue eliminar referencias duplicadas o sin respaldo fotográfico, consolidar las variantes de color sobre su modelo base
  y corregir cualquier desfase visual en forma, arquitectura o color antes del uso operativo en la óptica.
</p>

<div class="kpi-grid">
  <div class="kpi">
    <div class="val">2 423 → 1 700</div>
    <div class="lbl">Imágenes fuente depuradas a páginas únicas del cliente</div>
  </div>
  <div class="kpi ok">
    <div class="val">1 321</div>
    <div class="lbl">Modelos 3D únicos con trazabilidad 1-a-1 verificada</div>
  </div>
  <div class="kpi">
    <div class="val">8 / 104</div>
    <div class="lbl">Duplicados/fantasmas purgados · Modelos 3D corregidos</div>
  </div>
  <div class="kpi ok">
    <div class="val">0 Protrusiones</div>
    <div class="lbl">104/104 encajes lente–aro · 234/234 tests en verde</div>
  </div>
</div>

<h2>1. Etapas Ejecutadas en la Auditoría</h2>

<div class="stage-card">
  <div class="stage-title">Etapa 1 · Inventario, Deduplicación y Lectura OCR de «fuente de verdad» <span class="badge">COMPLETADA</span></div>
  <p>
    Se inventariaron los <strong>2 423 archivos</strong> originales de la carpeta oficial (2 400 PNG y 23 JPG en 325 grupos de PDF).
    Mediante huella criptográfica <strong>SHA-256</strong> y huella visual perceptual <strong>dHash</strong> se descartaron
    <strong>711 copias exactas</strong> enviadas repetidamente y <strong>12 capturas ajenas</strong> al catálogo comercial,
    obteniendo <strong>1 700 páginas únicas</strong> (179 portadas/fichas descriptivas y 1 521 páginas de monturas).
    Sobre todas ellas se ejecutó reconocimiento óptico de texto (OCR) completo más una segunda pasada ampliada 3× sobre la franja inferior
    de referencias con tipografía pequeña.
  </p>
</div>

<div class="stage-card">
  <div class="stage-title">Etapa 2 · Cruce 1-a-1, Trazabilidad y Depuración de Duplicados <span class="badge">COMPLETADA</span></div>
  <p>
    Cada modelo publicado fue cruzado estrictamente contra su fotografía oficial, incorporando los campos de trazabilidad
    <code>source_image</code> y <code>source_images</code> en el catálogo maestro. Se detectaron y eliminaron
    <strong>4 modelos fantasma</strong> sin fotografía en la fuente oficial y se fusionaron <strong>4 modelos duplicados por variante de color</strong>
    dentro de su referencia base, conservando todos sus tonos reales en el selector «Colores del catálogo» (<code>colores_preset</code>)
    sin duplicar geometría 3D. El inventario quedó cerrado en <strong>1 321 modelos únicos</strong> (1 320 del catálogo PDF + <code>TG 629 Pasta</code>).
  </p>
</div>

<div class="stage-card">
  <div class="stage-title">Etapa 3 · Auditoría Visual de las 173 Colecciones y Corrección de Motor de Color <span class="badge">COMPLETADA</span></div>
  <p>
    Se aplicó análisis por visión artificial (OpenCV) sobre las fotos frontales y se inspeccionaron visualmente hojas comparativas
    (<em>Foto PDF oficial vs. Preview 3D</em>) cubriendo el <strong>100 % de las 173 colecciones</strong>. Se corrigieron
    <strong>2 fallos sistemáticos</strong> en el generador 3D (<code>build_stock_v3.py</code>):
  </p>
  <ul>
    <li><strong>Regla «&lt;Color&gt;/Cristal»:</strong> combinaciones como <em>Negro/Cristal</em> (frente negro con terminales translúcidos) estaban aplicando transparencia cristal a toda la montura frontal. Se corrigió para evaluar únicamente el tono frontal.</li>
    <li><strong>Regla «&lt;Color&gt; Carey»:</strong> tonos compuestos como <em>Azul Carey</em> priorizaban carey naranja sobre el color principal. Se ajustó la precedencia para respetar el tono real de la fotografía.</li>
    <li><strong>Correcciones puntuales verificadas a zoom 2×:</strong> ajuste de arquitectura, forma y color frontal en referencias específicas (<em>Alfil Aluminio A7205 rimless, DYD Retro 3165/95750g, Dahlia DH-21301 Carey, Built BU3709, Him HI65008, Infinity IN94007</em> y 38 modelos afectados por las dos reglas de color anteriores).</li>
  </ul>
</div>

<div class="stage-card">
  <div class="stage-title">Etapa 4 · Regeneración en Blender 5.3, Previews PBR y Limpieza de Nube/Backend <span class="badge">COMPLETADA</span></div>
  <p>
    Los <strong>104 modelos corregidos</strong> se regeneraron en Blender 5.3 headless (geometría CAD óptica V3) y sus vistas previas
    de estudio PBR (900×600) se renderizaron con verificación geométrica automática de encaje lente–aro (<strong>104/104 sin protrusiones ni huecos</strong>).
    Se eliminaron <strong>50 archivos GLB huérfanos</strong> y <strong>38 vistas previas obsoletas</strong> en local, se purgaron
    <strong>16 claves duplicadas/fantasma</strong> en Cloudflare R2 (<code>gpv26</code>), se publicaron los 208 archivos actualizados
    junto con los manifiestos limpios y se regeneró la base del backend (<code>stock_frames.json</code> con <strong>1 320 monturas</strong>).
  </p>
</div>

<div class="stage-card">
  <div class="stage-title">Etapa 5 · Galería Comparativa 1-a-1, Despliegue Git y Certificación de Calidad <span class="badge">COMPLETADA</span></div>
  <p>
    Se entregó la galería interactiva local <code>Auditoria-Catalogo-3D-GPV.html</code> con comparación lado a lado de los
    <strong>1 321 modelos</strong> (buscador por referencia/colección y filtro de los 104 corregidos), se ejecutó el gate completo
    de pruebas automatizadas en frontend y backend y se subieron los cambios a los repositorios Git para su despliegue productivo
    en Vercel y Render.
  </p>
</div>

<h2>2. Detalle de Depuración y Consolidación de Variantes</h2>
<table>
  <thead>
    <tr>
      <th style="width:16%">Tipo de Hallazgo</th>
      <th style="width:30%">Referencias Afectadas</th>
      <th style="width:54%">Acción Aplicada y Resultado</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Duplicados por color (2)</strong></td>
      <td><code>alfil-aluminio-a7205d</code><br/><code>alfil-aluminio-a7205p</code></td>
      <td>Eliminados como modelos independientes y fusionados en <strong><code>alfil-aluminio-a7205</code></strong> (arquitectura corregida a <em>rimless / al aire</em>; colores <em>Plateado, Dorado, Gunmetal, Negro</em> en selector).</td>
    </tr>
    <tr>
      <td><strong>Duplicado por color (1)</strong></td>
      <td><code>diamond-3178d</code></td>
      <td>Eliminado y fusionado en <strong><code>vintage-diamond-3178</code></strong> (conservando forma <em>redonda / metal_full_wire</em> con variantes <em>Negro/Dorado, Dorado, Oro Rosa, Plateado</em> consolidadas).</td>
    </tr>
    <tr>
      <td><strong>Duplicado por color (1)</strong></td>
      <td><code>dyd-retro-95750t</code></td>
      <td>Eliminado y fusionado en <strong><code>dyd-retro-95750g</code></strong> (corregido a <em>rectangular / rimless</em> con variantes <em>Plateado, Gunmetal, Oro Rosa, Carey/Dorado</em>).</td>
    </tr>
    <tr>
      <td><strong>Modelos fantasma (4)</strong></td>
      <td><code>retro-dyd-81567</code>, <code>dyd-retro-81103</code>, <code>dyd-retro-96015</code>, <code>alfil-premium-al2401</code></td>
      <td>Sin respaldo fotográfico en <em>fuente de verdad</em> (originados por lecturas OCR en lotes previos). Eliminados de <code>stock_catalog.json</code>, <code>stock_manifest.json</code>, Cloudflare R2 y backend.</td>
    </tr>
    <tr>
      <td><strong>Huérfanos históricos</strong></td>
      <td>50 GLB + 38 previews locales + 16 claves R2</td>
      <td>Limpieza completa de archivos residuales de pruebas y versiones anteriores para garantizar paridad exacta <strong>1 321 GLB = 1 321 previews = 1 321 fichas</strong>.</td>
    </tr>
  </tbody>
</table>

<h2>3. Evidencia Visual de Modelos Corregidos (Foto PDF vs. Modelo 3D Final)</h2>
<div class="evidence-box">
  ${verifySheetUri ? `<img src="${verifySheetUri}" alt="Comparativa visual de 18 modelos corregidos" />` : "<p>Hoja comparativa adjunta en galería HTML.</p>"}
  <div class="evidence-cap">
    Muestra verificada a zoom frontal 2× de 15 modelos publicados en R2: a la izquierda la fotografía oficial de «fuente de verdad» y a la derecha el render 3D final (<em>Alfil A7205 rimless, Diamond 3178, DYD Retro 3165/95750-G, Ocean OC-23001/23003, Bell TR3001, Master MT8601, Wolf WF2905, Parma PR-20403, Built BU3709, Dahlia DH-21301, Him HI65008, Infinity IN94007 y Dluxo DL-21001</em>).
  </div>
</div>

<h2>4. Resultados de Certificación Técnica (Gate Completo)</h2>
<table>
  <thead>
    <tr>
      <th style="width:24%">Componente</th>
      <th style="width:52%">Verificaciones Ejecutadas</th>
      <th style="width:24%">Resultado</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Cloudflare R2 (<code>gpv26</code>)</strong></td>
      <td>208 assets actualizados (104 GLB + 104 previews), manifiestos <code>stock_manifest.json</code> y <code>stock_catalog.json</code> (1 321 modelos), 16 claves purgadas.</td>
      <td><strong>Publicado · 100 % OK</strong></td>
    </tr>
    <tr>
      <td><strong>Backend (Render / Python)</strong></td>
      <td><code>stock_frames.json</code> regenerado (1 320 monturas), <code>pytest</code> (motor experto, análisis facial y API) y linter <code>ruff</code>.</td>
      <td><strong>72/72 tests · 0 errores</strong></td>
    </tr>
    <tr>
      <td><strong>Frontend (Vercel / React)</strong></td>
      <td><code>oxlint</code>, <code>eslint</code>, <code>stylelint</code>, <code>tsc --checkJs</code>, <code>vitest</code>, <code>vite build</code>, <code>validate:pwa</code>, <code>test:pose</code> (16/16) y <code>test:alignment</code> (19/19).</td>
      <td><strong>162/162 tests · 0 errores</strong></td>
    </tr>
    <tr>
      <td><strong>Encaje Lente–Aro 3D</strong></td>
      <td>Verificación geométrica automática por 72 sectores (<code>--verify-fit</code>) sobre los 104 modelos regenerados.</td>
      <td><strong>0 protrusiones / 0 huecos</strong></td>
    </tr>
  </tbody>
</table>

<div class="sla-box">
  <h3>Nota de Garantía y Compromiso de Soporte Post-Entrega (SLA 24 Horas)</h3>
  <p>
    Se deja constancia formal de que <strong>todo error, ajuste o novedad reportada en los modelos 3D o en el funcionamiento general de la aplicación a partir del día lunes 21 de diciembre de 2026 será atendido y resuelto en un plazo máximo de 24 horas contadas desde el momento del reporte vía WhatsApp</strong>.
  </p>
</div>

<div class="footer-note">
  <span>Óptica Grupo Prisma Visión · Auditoría 1-a-1 Fuente de Verdad</span>
  <span>Generado el 20 de diciembre de 2026</span>
</div>

</body>
</html>
`;

const browser = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.pdf({
    path: outPdf,
    format: "A4",
    printBackground: true,
    margin: { top: "14mm", right: "14mm", bottom: "14mm", left: "14mm" },
  });
  const kb = Math.round(fs.statSync(outPdf).size / 1024);
  console.log(`PDF generado: ${outPdf} (${kb} KB)`);
} finally {
  await browser.close();
}
