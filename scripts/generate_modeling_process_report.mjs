import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fsgRoot = path.resolve(__dirname, "..");
const gpvRoot = path.resolve(fsgRoot, "..");
const out = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(gpvRoot, "../Informe-Proceso-Modelado-3D-Grupo-Prisma-Vision-2026-12-21.pdf");

const toDataUri = (filePath, mime) => {
  if (!fs.existsSync(filePath)) return "";
  return `data:${mime};base64,${fs.readFileSync(filePath).toString("base64")}`;
};

const logoUri = toDataUri(path.join(fsgRoot, "src/assets/logoblack.png"), "image/png");
const showcaseItems = [
  {
    slug: "tg-629-pasta",
    title: "TG 629 Pasta",
    badge: "Modelo 1 · Cristal Humo",
    desc: "Referencia pionera del inventario comercial real. Acabado en acetato translúcido humo.",
  },
  {
    slug: "dluxo-dl21001",
    title: "Dluxo DL-21001",
    badge: "Cat-Eye · Acetato Pulido",
    desc: "Silueta cat-eye esculpida con frente plano óptico y múltiples colores de catálogo.",
  },
  {
    slug: "dyd-retro-91712",
    title: "DYD Retro 91712",
    badge: "Al aire · 3 piezas",
    desc: "Montura rimless sin aro con puente metálico, fijaciones de precisión y plaquetas.",
  },
  {
    slug: "bell-tr3001",
    title: "Bell TR3001",
    badge: "Clubmaster · Mixta",
    desc: "Ceja superior en polímero TR-90 combinada con aro inferior fino en metal.",
  },
  {
    slug: "diamond-dm019",
    title: "Diamond DM-019",
    badge: "Hexagonal · Acero Fino",
    desc: "Silueta geométrica de 6 lados en alambre metálico cepillado y varillas livianas.",
  },
  {
    slug: "priss-kids-pk8801",
    title: "Priss Kids PK-8801",
    badge: "Infantil · Cristal",
    desc: "Calibre reducido para público infantil/juvenil en acetato cristal de colores vivos.",
  },
].map((item) => ({
  ...item,
  img: toDataUri(path.join(gpvRoot, "output/previews", `${item.slug}.jpg`), "image/jpeg"),
}));

const html = String.raw`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>Informe del Proceso de Digitalización y Modelado 3D · Grupo Prisma Visión</title>
<style>
  @page { size: A4; margin: 18mm 16mm 18mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #1e293b;
    font-family: "Segoe UI", Arial, sans-serif;
    font-size: 9.6pt;
    line-height: 1.47;
  }
  h1, h2, h3, h4 {
    color: #0b2a3d;
    font-family: "Segoe UI Semibold", "Segoe UI", Arial, sans-serif;
  }
  h2 {
    font-size: 14.8pt;
    margin: 0 0 9px;
    padding-bottom: 5px;
    border-bottom: 2px solid #0f6f9c;
    page-break-after: avoid;
  }
  h3 {
    font-size: 11.4pt;
    margin: 13px 0 5px;
    color: #0f4c6e;
    page-break-after: avoid;
  }
  p { margin: 0 0 8px; }
  ul, ol { margin: 0 0 9px 18px; padding: 0; }
  li { margin-bottom: 4px; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 6px 0 10px;
    font-size: 8.6pt;
    line-height: 1.36;
    page-break-inside: avoid;
  }
  th, td {
    border: 1px solid #d4e0ea;
    padding: 5px 7px;
    text-align: left;
    vertical-align: top;
  }
  th {
    background: #eaf3f9;
    color: #0b2a3d;
    font-weight: 600;
  }
  tr:nth-child(even) td { background: #f9fcfe; }
  .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .cover {
    height: 248mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    page-break-after: always;
  }
  .cover-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1.5px solid #d4e0ea;
    padding-bottom: 12px;
  }
  .cover-logo { height: 42px; width: auto; }
  .cover-tag {
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: .1em;
    text-transform: uppercase;
    color: #0f6f9c;
  }
  .cover-hero {
    padding: 18mm 0 8mm;
  }
  .cover-kicker {
    display: inline-block;
    background: #e6f4fb;
    color: #0f6f9c;
    border: 1px solid #b8dcf0;
    border-radius: 999px;
    padding: 3px 12px;
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: .06em;
    text-transform: uppercase;
    margin-bottom: 12px;
  }
  .cover h1 {
    font-size: 27pt;
    line-height: 1.13;
    margin: 0 0 12px;
    max-width: 162mm;
  }
  .cover-sub {
    color: #334155;
    font-size: 11.4pt;
    max-width: 156mm;
    line-height: 1.55;
  }
  .cover-kpis {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 10px;
    margin-top: 14mm;
  }
  .cover-kpi {
    background: #f5fafd;
    border: 1px solid #cfe2ef;
    border-top: 3px solid #0f6f9c;
    border-radius: 8px;
    padding: 10px 10px;
  }
  .cover-kpi b {
    display: block;
    font-size: 17pt;
    color: #0b2a3d;
    line-height: 1.15;
  }
  .cover-kpi span {
    display: block;
    font-size: 7.9pt;
    color: #475569;
    margin-top: 3px;
  }
  .cover-meta {
    border-top: 2px solid #0f6f9c;
    padding-top: 10px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px 18px;
    font-size: 9pt;
    color: #475569;
  }
  .cover-meta p { margin: 0; }
  .callout {
    background: #f1f8fc;
    border-left: 4px solid #0f6f9c;
    border-radius: 0 6px 6px 0;
    padding: 9px 12px;
    margin: 9px 0 12px;
    page-break-inside: avoid;
  }
  .callout.ok { background: #effaf3; border-left-color: #2f855a; }
  .callout.warm { background: #fff9eb; border-left-color: #c27803; }
  .kpi-row {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
    margin: 9px 0 12px;
    page-break-inside: avoid;
  }
  .kpi {
    border: 1px solid #d4e0ea;
    border-radius: 7px;
    padding: 8px 9px;
    background: #f8fbfe;
  }
  .kpi b { display: block; color: #0b2a3d; font-size: 14pt; }
  .kpi span { color: #5a6b7d; font-size: 7.8pt; display: block; margin-top: 2px; }
  .steps {
    display: grid;
    grid-template-columns: 1fr;
    gap: 7px;
    margin: 8px 0 12px;
  }
  .step-card {
    display: flex;
    gap: 10px;
    border: 1px solid #d4e0ea;
    border-radius: 7px;
    padding: 8px 10px;
    background: #fbfdff;
    page-break-inside: avoid;
  }
  .step-num {
    flex: 0 0 26px;
    height: 26px;
    border-radius: 50%;
    background: #0f6f9c;
    color: #fff;
    font-weight: 700;
    font-size: 10pt;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 2px;
  }
  .step-body h4 { margin: 0 0 2px; font-size: 10pt; color: #0b2a3d; }
  .step-body p { margin: 0; font-size: 9.2pt; color: #334155; }
  .gallery {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 7px;
    margin: 6px 0 11px;
    page-break-inside: avoid;
  }
  .gal-card {
    border: 1px solid #d4e0ea;
    border-radius: 7px;
    overflow: hidden;
    background: #fff;
  }
  .gal-img-wrap {
    background: #fff;
    padding: 4px;
    text-align: center;
    border-bottom: 1px solid #e8f0f6;
  }
  .gal-img { width: 100%; height: 60px; object-fit: contain; display: block; }
  .gal-info { padding: 4px 7px 5px; }
  .gal-badge {
    display: inline-block;
    font-size: 6.9pt;
    font-weight: 700;
    color: #0f6f9c;
    background: #eaf4fa;
    padding: 1px 6px;
    border-radius: 999px;
    margin-bottom: 2px;
  }
  .gal-info > b { display: block; font-size: 8.6pt; color: #0b2a3d; }
  .gal-info p { margin: 1px 0 0; font-size: 7.4pt; color: #475569; line-height: 1.3; }
  .tool-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 7px;
    margin: 6px 0 6px;
    page-break-inside: avoid;
  }
  .tool-card {
    border: 1px solid #d4e0ea;
    border-radius: 7px;
    padding: 6px 9px;
    background: #f9fcfe;
    page-break-inside: avoid;
  }
  .tool-card > b { display: block; color: #0b2a3d; font-size: 9.2pt; margin-bottom: 2px; }
  .tool-card > span {
    display: inline-block;
    font-size: 7pt;
    color: #0f6f9c;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .04em;
    margin-bottom: 1px;
  }
  .tool-card p { margin: 0; font-size: 8.1pt; color: #334155; line-height: 1.34; }
  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    page-break-inside: avoid;
  }
  .page-break { page-break-before: always; }
  .no-break { page-break-inside: avoid; }
  .bar-wrap {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .bar-track {
    flex: 1;
    height: 7px;
    background: #e6eff6;
    border-radius: 999px;
    overflow: hidden;
  }
  .bar-fill {
    height: 100%;
    background: linear-gradient(90deg, #0f6f9c, #2ea3d6);
    border-radius: 999px;
  }
  .sign-box {
    margin-top: 14px;
    border-top: 1.5px solid #cbd5e1;
    padding-top: 10px;
    font-size: 8.8pt;
    color: #475569;
  }
</style>
</head>
<body>

<section class="cover">
  <div>
    <div class="cover-head">
      ${logoUri ? `<img src="${logoUri}" alt="Grupo Prisma Visión" class="cover-logo" />` : `<div class="cover-tag">Grupo Prisma Visión</div>`}
      <div class="cover-tag">Informe Ejecutivo · Digitalización 3D</div>
    </div>

    <div class="cover-hero">
      <div class="cover-kicker">Entrega Oficial al Propietario</div>
      <h1>Proceso de Creación y Digitalización 3D del Inventario de Monturas</h1>
      <p class="cover-sub">
        Memoria ejecutiva del trabajo realizado para transformar los catálogos fotográficos de
        <b>Grupo Prisma Visión</b> en un catálogo interactivo en 3D con probador virtual,
        colores reales de fábrica, control de calidad óptico y compatibilidad verificada con el escáner facial.
      </p>

      <div class="cover-kpis">
        <div class="cover-kpi"><b>1,321</b><span>Monturas comerciales únicas en 3D</span></div>
        <div class="cover-kpi"><b>5,267</b><span>Variantes reales de color integradas</span></div>
        <div class="cover-kpi"><b>174</b><span>Colecciones y marcas digitalizadas</span></div>
        <div class="cover-kpi"><b>0</b><span>Modelos con desajuste lente–aro</span></div>
      </div>
    </div>
  </div>

  <div class="cover-meta">
    <p><b>Dirigido a:</b> Propietario de la Óptica Grupo Prisma Visión</p>
    <p><b>Fecha de actualización:</b> 21 de diciembre de 2026 (actualiza edición 17/12)</p>
    <p><b>Aplicación:</b> Glassescanner 3D · Catálogo y Probador Virtual</p>
    <p><b>Cobertura:</b> 1,321 modelos únicos auditados (Motor V4) + 23 Demo</p>
  </div>
</section>

<section class="p2">
  <style>
    .p2 h2 { font-size: 13.5pt; margin: 0 0 6px; padding-bottom: 4px; }
    .p2 h3 { font-size: 10.6pt; margin: 8px 0 4px; }
    .p2 p { font-size: 8.95pt; line-height: 1.38; margin: 0 0 5px; }
    .p2 table { font-size: 8.1pt; line-height: 1.3; margin: 4px 0 7px; }
    .p2 th, .p2 td { padding: 3.8px 6px; }
    .p2 .callout { padding: 7px 10px; margin: 6px 0 8px; font-size: 8.6pt; line-height: 1.36; }
  </style>
  <h2>1. Resumen ejecutivo para Dirección</h2>
  <p>
    El objetivo de este proyecto fue llevar el inventario físico real de <b>Grupo Prisma Visión</b> a la
    aplicación web, de manera que cada cliente pueda explorar las monturas con aspecto realista, cambiar sus
    colores originales de fábrica en tiempo real y probárselas sobre su propio rostro mediante el escáner
    facial 3D.
  </p>
  <p>
    A partir de las fotografías extraídas de los catálogos PDF proporcionados por la óptica y consolidadas
    en la carpeta oficial <b>«fuente de verdad» (2,423 archivos)</b>, se ejecutó la producción en
    <b>13 lotes sucesivos</b>, la <b>auditoría 1-a-1 contra la fuente oficial</b> (20/12) y la mejora al
    <b>Motor V4 CAD Óptico</b> (21/12). El inventario comercial quedó cerrado en <b>1,321 referencias únicas</b>
    (iniciando con la montura pionera <b>TG 629 Pasta</b>). Además, los <b>23 modelos iniciales de
    demostración</b> fueron preservados y separados en el filtro exclusivo <b>«Demo»</b> del catálogo.
  </p>

  <div class="callout ok">
    <b>Resultado clave para la óptica:</b> No se perdió ni se omitió ninguna colección de sus catálogos.
    El 100 % del inventario único auditado (<b>1,321 monturas</b>) cuenta hoy con trazabilidad fotográfica
    1-a-1 (<code>source_image</code>), modelo 3D bajo el estándar <b>Motor V4</b>, vista previa de estudio PBR,
    selector separado con sus <b>5,267 colores reales</b> y compatibilidad certificada con el escáner facial.
  </div>

  <h2>2. Balance de la auditoría «fuente de verdad» (2,423 archivos → 1,321 modelos 3D)</h2>
  <p>
    La auditoría estricta archivo por archivo realizada el <b>20 de diciembre de 2026</b> sobre la carpeta
    oficial <b>«fuente de verdad» (2,423 archivos)</b> permitió depurar copias exactas, eliminar referencias
    fantasma y fusionar variantes de color repetidas en su modelo base:
  </p>

  <table>
    <thead>
      <tr>
        <th>Clasificación de los 2,423 archivos oficiales</th>
        <th class="num">Cantidad</th>
        <th class="num">Proporción</th>
        <th>Qué se hizo con ellas</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>Archivos exactos duplicados (SHA-256)</b></td>
        <td class="num">711</td>
        <td class="num">29.3 %</td>
        <td>Copias digitales idénticas reenviadas en distintos grupos PDF; depuradas automáticamente.</td>
      </tr>
      <tr>
        <td><b>Capturas ajenas al catálogo comercial</b></td>
        <td class="num">12</td>
        <td class="num">0.5 %</td>
        <td>Imágenes externas excluidas para conservar únicamente el catálogo oficial del cliente.</td>
      </tr>
      <tr>
        <td><b>Portadas y páginas descriptivas</b> (sin montura)</td>
        <td class="num">179</td>
        <td class="num">7.4 %</td>
        <td>Portadas de PDF, textos de colección y fichas generales sin referencia individual.</td>
      </tr>
      <tr>
        <td><b>Páginas de producto únicas (fuente oficial)</b></td>
        <td class="num"><b>1,521</b></td>
        <td class="num"><b>62.8 %</b></td>
        <td>Cruzadas 1-a-1 por OCR completo + OCR 3× inferior → <b>1,320 modelos PDF + TG 629 Pasta (1,321 únicos)</b> y láminas extra consolidadas en <i>Colores del catálogo</i>.</td>
      </tr>
      <tr>
        <td><b>Depuración del inventario 3D previo</b></td>
        <td class="num"><b>8 eliminados</b></td>
        <td class="num">—</td>
        <td><b>4 modelos fantasma</b> sin foto oficial eliminados y <b>4 duplicados por color</b> fusionados en su referencia base (<i>A7205, 3178, 95750-G</i>).</td>
      </tr>
    </tbody>
  </table>

  <h3>¿Por qué se omite crear otro archivo 3D cuando solo cambia el color?</h3>
  <p>
    En los catálogos de óptica es muy común que una misma referencia (por ejemplo, un mismo calibre, forma de
    aro y puente) venga en 4, 5 o hasta 8 combinaciones de color (como <i>Negro/Cristal</i>, <i>Carey</i>,
    <i>Vino</i> o <i>Oro Rosa</i>). Crear un modelo 3D separado para cada color habría generado más de 5,000
    tarjetas repetidas en el catálogo y habría multiplicado el peso y el tiempo de carga en los celulares de los
    clientes.
  </p>
  <div class="callout warm">
    <b>La solución adoptada — Mejor experiencia y 100 % de fidelidad comercial:</b>
    En lugar de duplicar la misma montura varias veces, se modela <b>una sola estructura 3D de alta precisión</b>
    por referencia y se registran <b>todas las combinaciones de color reales del catálogo del cliente</b> en
    una sección dedicada llamada <b>«Colores del catálogo»</b> (visible por encima de la paleta libre
    «Otros colores»). Así, el catálogo se mantiene limpio y ágil con <b>1,321 modelos</b>, pero el cliente
    puede ver y probar en vivo las <b>5,267 variantes de color reales</b> con un solo toque, incluyendo
    acabados bitono, degradados, carey, mate y cristal translúcido.
  </div>
</section>

<section class="page-break">
  <h2>3. Proceso completo de producción 3D (paso a paso)</h2>
  <p>
    La construcción del inventario digital no se hizo de forma improvisada, sino siguiendo un flujo repetible
    en seis fases que combinó diseño artesanal de precisión con producción automatizada y auditoría visual:
  </p>

  <div class="steps">
    <div class="step-card">
      <div class="step-num">1</div>
      <div class="step-body">
        <h4>Lectura e inventario de los 13 lotes de catálogos</h4>
        <p>Cada grupo de fotos extraído de los PDF del cliente se clasificó por colección/marca, código de referencia, forma del aro, arquitectura (aro completo, metal fino, mixta, semi al aire, clubmaster, al aire 3 piezas o infantil), material, colores disponibles y medidas ópticas reales (calibre A, altura B, puente D y largo de varilla).</p>
      </div>
    </div>
    <div class="step-card">
      <div class="step-num">2</div>
      <div class="step-body">
        <h4>Referencia piloto inicial: TG 629 Pasta (Modelo 1)</h4>
        <p>Antes de producir en masa, se construyó y refinó la montura <b>TG 629 Pasta</b> directamente en <b>Blender</b> mediante su integración <b>MCP desde Antigravity</b>. Este modelo definió el estándar de proporciones reales, transparencia cristal humo, grosor de varillas y encaje sobre el rostro que sirvió como guía para el resto del inventario.</p>
      </div>
    </div>
    <div class="step-card">
      <div class="step-num">3</div>
      <div class="step-body">
        <h4>Estándar V3 CAD Óptico y salto de fidelidad Motor V4 (802 modelos mejorados)</h4>
        <p>Primero se consolidó la geometría <b>V3 (CAD Óptico)</b> con frente plano biselado, puentes anatómicos y materiales PBR reales. Posteriormente, tras la auditoría 1-a-1 contra «fuente de verdad», se actualizó el <b>Motor V4</b> regenerando <b>802 modelos</b>: <b>115 frentes degradé/bitono verticales</b> con textura RGBA empacada en el GLB (ej. <i>Him HI65008</i>, <i>Built BU3709</i>, <i>Dahlia DH-21301</i>), <b>18 cejas translúcidas cristal en clubmaster</b> (ej. <i>Bell TR3001</i>, <i>Master MT8601</i>), <b>169 varillas en color de contraste real</b> (ej. <i>Wolf WF2905</i> rojo/negro), <b>35 monturas rimless con canto óptico pulido visible</b> y <b>654 proporciones B/A calibradas</b> desde la foto oficial.</p>
      </div>
    </div>
    <div class="step-card">
      <div class="step-num">4</div>
      <div class="step-body">
        <h4>Ajuste exacto lente–aro (empalme sin huecos ni protrusiones)</h4>
        <p>En la aplicación, el cristal se genera dinámicamente para que el cliente pueda probar tintes (monofocal, filtro azul, fotocromático, polarizado, progresivo). Se implementó un ajuste automático que mide la abertura interior de cada aro en <b>72 puntos alrededor del perímetro</b> y encaja el cristal al milímetro. El control automático sobre los <b>802 modelos V4</b> y el resto del inventario confirmó <b>0 casos con lente sobresaliendo</b>.</p>
      </div>
    </div>
    <div class="step-card">
      <div class="step-num">5</div>
      <div class="step-body">
        <h4>Fotografías de estudio 3/4 y cabina de luz neutra</h4>
        <p>Para cada montura se generó su propia fotografía comercial en ángulo 3/4 con patillas abiertas (900 × 600 px) dentro de una cabina de luz óptica calibrada. Además se entregó la galería interactiva <code>Auditoria-Catalogo-3D-GPV.html</code> para comparar lado a lado la <i>Foto PDF oficial</i> contra el <i>Modelo 3D final</i> en las 1,321 referencias.</p>
      </div>
    </div>
    <div class="step-card">
      <div class="step-num">6</div>
      <div class="step-body">
        <h4>Publicación en nube, limpieza de huérfanos y sincronización</h4>
        <p>Los <b>1,321 modelos 3D</b> (222.1 MB GLB + 32.7 MB previews) y sus manifiestos limpios se publicaron en <b>Cloudflare R2</b> (purgando 16 claves duplicadas/fantasma en la nube y 50 GLB / 38 previews huérfanos locales). Se regeneró la base del servidor (<code>stock_frames.json</code> con <b>1,320 monturas</b>) y se desplegaron los cambios en Vercel y Render.</p>
      </div>
    </div>
  </div>
</section>

<section class="page-break">
  <h2>4. Muestra visual de los modelos 3D creados para Grupo Prisma Visión</h2>
  <p>
    A continuación se muestran seis ejemplos reales generados directamente desde los modelos 3D que hoy están
    en producción, representando las distintas familias del inventario:
  </p>
  <div class="gallery">
    ${showcaseItems
      .map(
        (item) => `
      <div class="gal-card">
        <div class="gal-img-wrap">
          ${item.img ? `<img src="${item.img}" alt="${item.title}" class="gal-img" />` : ""}
        </div>
        <div class="gal-info">
          <span class="gal-badge">${item.badge}</span>
          <b>${item.title}</b>
          <p>${item.desc}</p>
        </div>
      </div>`,
      )
      .join("")}
  </div>

  <h2>5. Herramientas tecnológicas utilizadas</h2>
  <p>
    Todo el proceso se construyó apoyándose en herramientas modernas de diseño 3D, inteligencia artificial y
    publicación web, elegidas para garantizar calidad visual real, velocidad en celulares y bajo costo operativo:
  </p>

  <div class="tool-grid">
    <div class="tool-card">
      <span>Orquestación e Inteligencia</span>
      <b>Antigravity</b>
      <p>Entorno principal desde el cual se coordinó la lectura de catálogos, el diseño de las reglas ópticas, la automatización de los 13 lotes, las pruebas de calidad y la integración entre el diseño 3D y la aplicación web.</p>
    </div>
    <div class="tool-card">
      <span>Conexión directa 3D</span>
      <b>Blender 5.3 + MCP desde Antigravity</b>
      <p>Mediante el <b>Protocolo MCP (Model Context Protocol)</b> conectado directamente a Blender desde Antigravity, se modeló, inspeccionó y afinó la geometría de referencia (incluida TG 629 Pasta y el ajuste de materiales). Luego se ejecutó Blender 5.3 en modo automatizado por lotes bajo el estándar <b>Motor V4 CAD Óptico</b>.</p>
    </div>
    <div class="tool-card">
      <span>Probador y Visor 3D</span>
      <b>Three.js y WebGL</b>
      <p>Motor gráfico que permite rotar cada montura en 360°, cambiar al instante los colores del catálogo y ajustar la transparencia o tinte de los lentes desde cualquier navegador o celular sin instalar aplicaciones.</p>
    </div>
    <div class="tool-card">
      <span>Análisis del Rostro</span>
      <b>MediaPipe (Malla de 478 puntos)</b>
      <p>Sistema de visión computacional que ubica ojos, pupilas, cejas, puente nasal, pómulos y mandíbula para estimar proporciones faciales y anclar con precisión la montura 3D al rostro del cliente.</p>
    </div>
    <div class="tool-card">
      <span>Almacenamiento y Velocidad</span>
      <b>Cloudflare R2 (CDN global)</b>
      <p>Bodega digital de alta velocidad donde viven los <b>1,321 modelos 3D</b> livianos y sus vistas previas. Solo descarga el modelo que el cliente elige ver, manteniendo la página rápida incluso en datos móviles.</p>
    </div>
    <div class="tool-card">
      <span>Publicación y Control de Calidad</span>
      <b>Vercel, Render y Playwright</b>
      <p><b>Vercel</b> publica la aplicación web, <b>Render</b> aloja el motor de análisis facial y <b>Playwright</b> automatiza las capturas de estudio 3/4 y las pruebas en computador y celular para verificar que nada falle.</p>
    </div>
  </div>
</section>

<section class="page-break">
  <h2>6. Radiografía actual del inventario digitalizado</h2>
  <p>
    El catálogo quedó reclasificado con filtros reales pensados para el día a día de la óptica, eliminando
    etiquetas ficticias y separando claramente el inventario comercial del filtro <b>«Demo»</b> (los 23 modelos
    iniciales de demostración anteriores a TG 629 Pasta):
  </p>

  <div class="two-col">
    <div>
      <h3>Por línea de producto (Catálogo)</h3>
      <table>
        <thead><tr><th>Línea / Familia</th><th class="num">Modelos</th><th class="num">%</th></tr></thead>
        <tbody>
          <tr><td>Acetato y TR-90 (aro completo)</td><td class="num">631</td><td class="num">47.8 %</td></tr>
          <tr><td>Acero y Metal (aro fino)</td><td class="num">359</td><td class="num">27.2 %</td></tr>
          <tr><td>Cristal translúcido (subconjunto transversal)</td><td class="num">430</td><td class="num">32.6 %</td></tr>
          <tr><td>Mixtas (TR-90 + Metal)</td><td class="num">171</td><td class="num">12.9 %</td></tr>
          <tr><td>Semi al aire (Nylon)</td><td class="num">91</td><td class="num">6.9 %</td></tr>
          <tr><td>Al aire (3 piezas / Rimless)</td><td class="num">35</td><td class="num">2.6 %</td></tr>
          <tr><td>Clubmaster</td><td class="num">34</td><td class="num">2.6 %</td></tr>
          <tr><td>Infantil y Juvenil</td><td class="num">13</td><td class="num">1.0 %</td></tr>
          <tr><td><b>Filtro separado: Demo (iniciales)</b></td><td class="num"><b>23</b></td><td class="num">—</td></tr>
        </tbody>
      </table>
    </div>
    <div>
      <h3>Por forma del aro comercial</h3>
      <table>
        <thead><tr><th>Forma</th><th class="num">Modelos</th><th>Participación</th></tr></thead>
        <tbody>
          <tr><td>Cat-Eye</td><td class="num">532</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:100%"></div></div><span>40.3 %</span></div></td></tr>
          <tr><td>Rectangular</td><td class="num">481</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:90%"></div></div><span>36.4 %</span></div></td></tr>
          <tr><td>Cuadrado</td><td class="num">143</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:27%"></div></div><span>10.8 %</span></div></td></tr>
          <tr><td>Redondo</td><td class="num">111</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:21%"></div></div><span>8.4 %</span></div></td></tr>
          <tr><td>Aviador</td><td class="num">37</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:7%"></div></div><span>2.8 %</span></div></td></tr>
          <tr><td>Hexagonal</td><td class="num">14</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:4%"></div></div><span>1.1 %</span></div></td></tr>
          <tr><td>Wayfarer</td><td class="num">2</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:2%"></div></div><span>0.2 %</span></div></td></tr>
          <tr><td>Oval</td><td class="num">1</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:2%"></div></div><span>0.1 %</span></div></td></tr>
        </tbody>
      </table>
    </div>
  </div>

  <div class="two-col">
    <div>
      <h3>Principales colecciones incorporadas (de 174)</h3>
      <table>
        <thead><tr><th>Colección / Marca</th><th class="num">Modelos</th><th>Colección / Marca</th><th class="num">Modelos</th></tr></thead>
        <tbody>
          <tr><td>DYD Retro</td><td class="num">239</td><td>Vintage Louvre</td><td class="num">15</td></tr>
          <tr><td>Diamond</td><td class="num">41</td><td>SG Vintage</td><td class="num">13</td></tr>
          <tr><td>Aithial</td><td class="num">19</td><td>Dluxo</td><td class="num">12</td></tr>
          <tr><td>DYD Ultem</td><td class="num">16</td><td>Alfil Clasic</td><td class="num">12</td></tr>
          <tr><td>Atena</td><td class="num">16</td><td>Vintage G95</td><td class="num">11</td></tr>
          <tr><td>Pyramid</td><td class="num">15</td><td>Alfil Aluminio</td><td class="num">11</td></tr>
        </tbody>
      </table>
    </div>
    <div>
      <h3>Distribución por material y talla óptica</h3>
      <table>
        <thead><tr><th>Categoría</th><th>Detalle</th><th class="num">Modelos</th></tr></thead>
        <tbody>
          <tr><td rowspan="3"><b>Material</b></td><td>Acetato / TR-90</td><td class="num">631</td></tr>
          <tr><td>Acero / Metal / Al aire</td><td class="num">485</td></tr>
          <tr><td>Mixto (TR-90 + Metal)</td><td class="num">205</td></tr>
          <tr><td rowspan="3"><b>Talla óptica</b></td><td>S (Pequeña / Infantil, &lt; 130 mm)</td><td class="num">35</td></tr>
          <tr><td>M (Mediana estándar, 130–139 mm)</td><td class="num">883</td></tr>
          <tr><td>L (Amplia / Grande, ≥ 140 mm)</td><td class="num">403</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</section>

<section class="page-break">
  <h2>7. Control de calidad, pruebas y compatibilidad con el escáner facial</h2>
  <p>
    Cada montura incorporada fue sometida a verificaciones automáticas antes de considerarse lista para los
    clientes de la óptica:
  </p>
  <div class="kpi-row">
    <div class="kpi"><b>1,321 / 1,321</b><span>Encaje lente–aro sin protrusión</span></div>
    <div class="kpi"><b>1,321 / 1,321</b><span>Trazabilidad fotográfica 1-a-1</span></div>
    <div class="kpi"><b>802 modelos</b><span>Actualizados con Motor V4</span></div>
    <div class="kpi"><b>252 pruebas</b><span>Unitarias, E2E y servidor en verde</span></div>
  </div>
  <ul>
    <li><b>Verificación con el análisis facial:</b> las <b>1,321 monturas</b> quedaron calibradas contra los 7 tipos de rostro y 5 tamaños faciales, aplicando el piso de ancho óptico patilla–patilla y el reconocimiento especial de las <b>35 monturas al aire</b> tanto en la recomendación facial como en los avisos de lentes fotocromáticos y polarizados.</li>
    <li><b>Coherencia visual total y ayuda integrada:</b> cada montura inicia con su color real de fábrica (selector <b>«Colores del catálogo»</b>), se añadieron controles sin scroll en escritorio/Full HD, selector <b>Normal / Light</b>, descarga directa <b>JPG/PDF</b> del montaje en Paso 4, <b>tutorial guiado con foco iluminado (?)</b> y <b>manual PDF membreteado</b>.</li>
    <li><b>Pruebas automatizadas en verde:</b> <b>164</b> unitarias de frontend, <b>16</b> recorridos E2E y <b>72</b> pruebas de backend (<b>252 verificaciones</b> sin fallos y 0 errores de linter).</li>
    <li><b>Separación clara del material Demo:</b> los <b>23 modelos iniciales</b> previos a <i>TG 629 Pasta</i> quedaron accesibles bajo la pestaña <b>«Demo»</b> del catálogo para demostraciones, sin interferir en las recomendaciones comerciales del escáner facial.</li>
  </ul>

  <h2>8. Próximos pasos y compromiso de soporte</h2>
  <p>
    Con la fábrica digital 3D estandarizada en <b>Motor V4 CAD Óptico</b>, incorporar futuras colecciones o
    esculpir referencias estrella será un proceso ágil y ordenado:
  </p>
  <ol>
    <li><b>Nuevos ingresos de mercancía:</b> bastará con entregar las fotografías o PDFs de la nueva colección para procesarlos con el estándar V4 y sumarlos al catálogo sin afectar los modelos existentes.</li>
    <li><b>Esculpido artesanal opcional (Top referencias):</b> las referencias estrella que la óptica seleccione desde la galería comparativa pueden llevarse a nivel artesanal individual (estilo <i>TG 629 Pasta</i>) en Blender.</li>
    <li><b>Surtido estratégico detectado por los datos:</b> el inventario es muy sólido en <i>Cat-Eye</i> (532) y <i>Rectangular</i> (481), con oportunidad comercial para sumar siluetas <i>Oval</i> (1) y <i>Wayfarer</i> (2).</li>
  </ol>

  <div class="callout ok">
    <b>Nota de Garantía y Soporte Post-Entrega (SLA 24 horas):</b> Todo error de los modelos 3D o del
    funcionamiento de la aplicación reportado desde el <b>día lunes 21 de diciembre de 2026</b> se resolverá en
    un <b>plazo máximo de 24 horas desde el momento del reporte vía WhatsApp</b>.
  </div>

  <div class="sign-box">
    <b>Grupo Prisma Visión · Glassescanner 3D</b><br />
    Informe del Proceso de Digitalización y Modelado 3D (Edición actualizada con Auditoría 1-a-1 y Motor V4) · Emitido el 21 de diciembre de 2026 · Documento preparado para la Dirección de la Óptica.
  </div>
</section>

</body>
</html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html, { waitUntil: "load" });
await page.pdf({
  path: out,
  format: "A4",
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: `<div style="font-size:7px;color:#94a3b8;width:100%;padding:0 16mm;text-align:right;">Grupo Prisma Visión · Proceso de Digitalización y Modelado 3D</div>`,
  footerTemplate: `<div style="font-size:7px;color:#94a3b8;width:100%;padding:0 16mm;display:flex;justify-content:space-between;"><span>Dirigido al Propietario de Grupo Prisma Visión · Actualizado 21/12/2026</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`,
  margin: { top: "20mm", bottom: "19mm", left: "16mm", right: "16mm" },
});
await browser.close();
console.log("PDF generado:", out);
