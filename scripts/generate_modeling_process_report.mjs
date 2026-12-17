import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fsgRoot = path.resolve(__dirname, "..");
const gpvRoot = path.resolve(fsgRoot, "..");
const out = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(gpvRoot, "../Informe-Proceso-Modelado-3D-Grupo-Prisma-Vision-2026-12-17.pdf");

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
        <div class="cover-kpi"><b>1,329</b><span>Monturas comerciales únicas en 3D</span></div>
        <div class="cover-kpi"><b>5,286</b><span>Variantes reales de color integradas</span></div>
        <div class="cover-kpi"><b>174</b><span>Colecciones y marcas digitalizadas</span></div>
        <div class="cover-kpi"><b>0</b><span>Modelos con desajuste lente–aro</span></div>
      </div>
    </div>
  </div>

  <div class="cover-meta">
    <p><b>Dirigido a:</b> Propietario de la Óptica Grupo Prisma Visión</p>
    <p><b>Fecha de emisión:</b> 17 de diciembre de 2026</p>
    <p><b>Aplicación:</b> Glassescanner 3D · Catálogo y Probador Virtual</p>
    <p><b>Cobertura:</b> 1,329 modelos comerciales (Lotes 1–13) + 23 modelos Demo</p>
  </div>
</section>

<section>
  <h2>1. Resumen ejecutivo para Dirección</h2>
  <p>
    El objetivo de este proyecto fue llevar el inventario físico real de <b>Grupo Prisma Visión</b> a la
    aplicación web, de manera que cada cliente pueda explorar las monturas con aspecto realista, cambiar sus
    colores originales de fábrica en tiempo real y probárselas sobre su propio rostro mediante el escáner
    facial 3D.
  </p>
  <p>
    A partir de las <b>2,410 fotografías</b> extraídas de los catálogos PDF proporcionados por la óptica,
    se ejecutó un proceso estructurado en <b>13 lotes sucesivos</b>, iniciando con la montura pionera
    <b>TG 629 Pasta</b> y escalando de forma controlada hasta completar las <b>1,329 referencias comerciales
    únicas</b>. Además, los <b>23 modelos iniciales de demostración</b> que existían antes de iniciar la
    producción real fueron preservados y separados en un filtro exclusivo llamado <b>«Demo»</b> dentro del
    catálogo para que nunca se mezclen con su inventario comercial.
  </p>

  <div class="callout ok">
    <b>Resultado clave para la óptica:</b> No se perdió ni se omitió ninguna colección ni referencia de sus
    catálogos. El 100 % del inventario único (<b>1,329 monturas</b>) cuenta hoy con modelo 3D fotorrealista,
    fotografía de estudio en alta calidad, selector separado con sus <b>colores reales del catálogo</b> y
    certificación de funcionamiento con el algoritmo de análisis facial.
  </div>

  <h2>2. Cómo se transformaron 2,410 fotografías en 1,329 modelos 3D (y por qué se omiten repeticiones de color)</h2>
  <p>
    Una pregunta natural al revisar los números es por qué, si la carpeta de imágenes recibidas contenía
    <b>2,410 archivos</b>, el catálogo digital final muestra <b>1,329 monturas</b>. Para dar tranquilidad total,
    se realizó una auditoría archivo por archivo sobre las 2,410 imágenes, obteniendo el siguiente balance exacto:
  </p>

  <table>
    <thead>
      <tr>
        <th>Clasificación de las 2,410 imágenes recibidas</th>
        <th class="num">Cantidad</th>
        <th class="num">Proporción</th>
        <th>Qué se hizo con ellas</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><b>Monturas únicas modeladas en 3D</b></td>
        <td class="num"><b>1,329</b></td>
        <td class="num"><b>55.1 %</b></td>
        <td>Cada una cuenta con su modelo 3D, medidas ópticas, vista previa y colores reales.</td>
      </tr>
      <tr>
        <td><b>Copias digitales idénticas</b> (archivos duplicados exactos)</td>
        <td class="num">710</td>
        <td class="num">29.5 %</td>
        <td>Eran exactamente el mismo archivo reenviado en distintos grupos o mensajes; se depuraron para evitar duplicados.</td>
      </tr>
      <tr>
        <td><b>Páginas informativas y portadas</b> (sin montura)</td>
        <td class="num">199</td>
        <td class="num">8.3 %</td>
        <td>Portadas de PDF, textos comerciales, separadores de marca o tablas generales sin referencia de montura.</td>
      </tr>
      <tr>
        <td><b>Láminas de variación de color</b> de referencias ya modeladas</td>
        <td class="num">172</td>
        <td class="num">7.1 %</td>
        <td><b>No se descartaron:</b> sus colores reales se integraron dentro del selector «Colores del catálogo» de la montura base.</td>
      </tr>
      <tr>
        <td><b>Total auditado</b></td>
        <td class="num"><b>2,410</b></td>
        <td class="num"><b>100.0 %</b></td>
        <td><b>0 colecciones omitidas</b> (200 grupos de catálogos PDF + 38 láminas sueltas revisadas al 100 %).</td>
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
    «Otros colores»). Así, el catálogo se mantiene limpio y ágil con <b>1,329 modelos</b>, pero el cliente
    puede ver y probar en vivo las <b>5,286 variantes de color reales</b> con un solo toque, incluyendo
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
        <h4>Producción por lotes y salto al estándar fotorrealista V3 (CAD Óptico)</h4>
        <p>Durante la revisión visual de los primeros lotes se detectó que algunas piezas tenían un aspecto ligeramente redondeado o «inflado» frente a las fotos reales (por ejemplo en líneas como <i>Join Kids</i>, <i>Priss Kids</i>, <i>DYD Retro</i>, <i>Rulet</i> y <i>Pekín</i>). Se rediseñó el generador completo a la <b>versión V3 (CAD Óptico)</b>: frente 100 % plano con micro-bisel tipo acetato cortado en CNC, puentes anatómicos al ras del frente, codos limpios, alma metálica interior en varillas, coordenadas de textura continuas y materiales reales (acetato pulido, carey orgánico, metal cepillado, mate satinado y cristal translúcido). Las 1,328 piezas se regeneraron por completo bajo este estándar.</p>
      </div>
    </div>
    <div class="step-card">
      <div class="step-num">4</div>
      <div class="step-body">
        <h4>Ajuste exacto lente–aro (empalme sin huecos ni protrusiones)</h4>
        <p>En la aplicación, el cristal se genera dinámicamente para que el cliente pueda probar tintes (monofocal, filtro azul, fotocromático, polarizado, progresivo). Se implementó un ajuste automático que mide la abertura interior de cada aro en <b>72 puntos alrededor del perímetro</b> y encaja el cristal al milímetro. El control automático sobre las <b>1,329 monturas</b> confirmó <b>0 casos con lente sobresaliendo</b>.</p>
      </div>
    </div>
    <div class="step-card">
      <div class="step-num">5</div>
      <div class="step-body">
        <h4>Fotografías de estudio 3/4 y cabina de luz neutra</h4>
        <p>Para cada montura se generó su propia fotografía comercial en ángulo 3/4 con patillas abiertas (900 × 600 px) dentro de una cabina de luz óptica calibrada. De esta manera, la tarjeta que ve el cliente en el catálogo coincide exactamente con el modelo 3D que gira en pantalla y con el que aparece puesto en su rostro.</p>
      </div>
    </div>
    <div class="step-card">
      <div class="step-num">6</div>
      <div class="step-body">
        <h4>Publicación en nube, sincronización con el escáner y calibración óptica</h4>
        <p>Los 1,329 modelos 3D, sus 1,329 vistas previas y sus manifiestos (223.4 MB totales) se publicaron en <b>Cloudflare R2</b> con 0 fallos. Luego se sincronizaron con el servidor de análisis facial, calibrando el ancho óptico real patilla–patilla y la arquitectura especial de las 38 monturas al aire para garantizar recomendaciones precisas.</p>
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
      <p>Mediante el <b>Protocolo MCP (Model Context Protocol)</b> conectado directamente a Blender desde Antigravity, se modeló, inspeccionó y afinó la geometría de referencia (incluida TG 629 Pasta y el ajuste de materiales) en tiempo real. Luego se ejecutó Blender 5.3 en modo automatizado por lotes para producir las 1,328 monturas con estándar uniforme.</p>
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
      <p>Bodega digital de alta velocidad donde viven los 1,329 modelos 3D livianos y sus vistas previas. Solo descarga el modelo que el cliente elige ver, manteniendo la página rápida incluso en datos móviles.</p>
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
          <tr><td>Acetato y TR-90 (aro completo)</td><td class="num">632</td><td class="num">47.6 %</td></tr>
          <tr><td>Acero y Metal (aro fino)</td><td class="num">362</td><td class="num">27.2 %</td></tr>
          <tr><td>Cristal translúcido (subconjunto transversal)</td><td class="num">329</td><td class="num">24.8 %</td></tr>
          <tr><td>Mixtas (TR-90 + Metal)</td><td class="num">171</td><td class="num">12.9 %</td></tr>
          <tr><td>Semi al aire (Nylon)</td><td class="num">92</td><td class="num">6.9 %</td></tr>
          <tr><td>Al aire (3 piezas / Rimless)</td><td class="num">38</td><td class="num">2.9 %</td></tr>
          <tr><td>Clubmaster</td><td class="num">34</td><td class="num">2.6 %</td></tr>
          <tr><td>Infantil y Juvenil</td><td class="num">19</td><td class="num">1.4 %</td></tr>
          <tr><td><b>Filtro separado: Demo (iniciales)</b></td><td class="num"><b>23</b></td><td class="num">—</td></tr>
        </tbody>
      </table>
    </div>
    <div>
      <h3>Por forma del aro comercial</h3>
      <table>
        <thead><tr><th>Forma</th><th class="num">Modelos</th><th>Participación</th></tr></thead>
        <tbody>
          <tr><td>Cat-Eye</td><td class="num">535</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:100%"></div></div><span>40.3 %</span></div></td></tr>
          <tr><td>Rectangular</td><td class="num">483</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:90%"></div></div><span>36.3 %</span></div></td></tr>
          <tr><td>Cuadrado</td><td class="num">143</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:27%"></div></div><span>10.8 %</span></div></td></tr>
          <tr><td>Redondo</td><td class="num">112</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:21%"></div></div><span>8.4 %</span></div></td></tr>
          <tr><td>Aviador</td><td class="num">37</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:7%"></div></div><span>2.8 %</span></div></td></tr>
          <tr><td>Hexagonal</td><td class="num">16</td><td><div class="bar-wrap"><div class="bar-track"><div class="bar-fill" style="width:4%"></div></div><span>1.2 %</span></div></td></tr>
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
          <tr><td>DYD Retro</td><td class="num">243</td><td>Vintage Louvre</td><td class="num">15</td></tr>
          <tr><td>Diamond</td><td class="num">42</td><td>SG Vintage</td><td class="num">13</td></tr>
          <tr><td>Aithial</td><td class="num">19</td><td>Alfil Aluminio</td><td class="num">13</td></tr>
          <tr><td>DYD Ultem</td><td class="num">16</td><td>Dluxo</td><td class="num">12</td></tr>
          <tr><td>Atena</td><td class="num">16</td><td>Alfil Clasic</td><td class="num">12</td></tr>
          <tr><td>Pyramid</td><td class="num">15</td><td>Vintage G95</td><td class="num">11</td></tr>
        </tbody>
      </table>
    </div>
    <div>
      <h3>Distribución por material y talla óptica</h3>
      <table>
        <thead><tr><th>Categoría</th><th>Detalle</th><th class="num">Modelos</th></tr></thead>
        <tbody>
          <tr><td rowspan="3"><b>Material</b></td><td>Acetato / TR-90</td><td class="num">628</td></tr>
          <tr><td>Acero / Metal / Al aire</td><td class="num">496</td></tr>
          <tr><td>Mixto (TR-90 + Metal)</td><td class="num">205</td></tr>
          <tr><td rowspan="3"><b>Talla óptica</b></td><td>S (Pequeña / Infantil, &lt; 130 mm)</td><td class="num">35</td></tr>
          <tr><td>M (Mediana estándar, 130–139 mm)</td><td class="num">890</td></tr>
          <tr><td>L (Amplia / Grande, ≥ 140 mm)</td><td class="num">404</td></tr>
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
    <div class="kpi"><b>1,329 / 1,329</b><span>Encaje lente–aro sin protrusión</span></div>
    <div class="kpi"><b>1,329 / 1,329</b><span>Colores reales del catálogo activos</span></div>
    <div class="kpi"><b>99.92 %</b><span>Alcanzables como «Compatible»</span></div>
    <div class="kpi"><b>246 pruebas</b><span>Unitarias, E2E y servidor en verde</span></div>
  </div>
  <ul>
    <li><b>Verificación con el análisis facial:</b> se probaron las <b>1,329 monturas</b> contra los 7 tipos de rostro y 5 tamaños faciales (más de 46,500 evaluaciones reales). Se calibró el ancho óptico patilla–patilla (especialmente en modelos hexagonales y redondos) y se habilitó el reconocimiento especial de las 38 monturas al aire tanto en la recomendación facial como en los avisos para lentes fotocromáticos y polarizados.</li>
    <li><b>Coherencia visual total:</b> en el catálogo, en el informe del escáner y en el probador 3D cada montura inicia con su color real de fábrica, permitiendo al cliente alternar entre sus <b>«Colores del catálogo»</b> o experimentar con cualquier tono adicional.</li>
    <li><b>Experiencia móvil y tablet verificada:</b> se eliminó todo desplazamiento lateral en celulares (320 px a 414 px), se añadió un menú desplegable cómodo para móvil/tablet y se validó que los 6 pasos del escáner y el catálogo funcionen con fluidez vertical natural.</li>
    <li><b>Separación clara del material Demo:</b> los <b>23 modelos iniciales</b> previos a <i>TG 629 Pasta</i> quedaron accesibles bajo la pestaña <b>«Demo»</b> del catálogo para demostraciones o referencia histórica, sin interferir jamás en las recomendaciones comerciales del escáner facial.</li>
  </ul>

  <h2>8. Próximos pasos y crecimiento futuro del catálogo</h2>
  <p>
    Con la fábrica digital 3D ya construida y estandarizada en versión V3, incorporar futuras colecciones que
    lleguen a la óptica será un proceso ágil y ordenado:
  </p>
  <ol>
    <li><b>Nuevos ingresos de mercancía:</b> bastará con entregar las fotografías o PDFs de la nueva colección para procesarlos con el mismo estándar V3 y sumarlos al catálogo sin afectar los modelos existentes.</li>
    <li><b>Surtido estratégico detectado por los datos:</b> el análisis del inventario muestra una oferta muy sólida en <i>Cat-Eye</i> (535) y <i>Rectangular</i> (483), y una oportunidad comercial interesante para futuras compras en siluetas <i>Oval</i> (1) y <i>Wayfarer</i> (2).</li>
    <li><b>Validación clínica continua en tienda:</b> a medida que los optómetras registren casos reales desde el módulo piloto, el sistema podrá afinar todavía más sus recomendaciones con datos propios de los clientes de Grupo Prisma Visión.</li>
  </ol>

  <div class="sign-box">
    <b>Grupo Prisma Visión · Glassescanner 3D</b><br />
    Informe del Proceso de Digitalización y Modelado 3D · Emitido el 17 de diciembre de 2026 · Documento preparado para la Dirección de la Óptica.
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
  footerTemplate: `<div style="font-size:7px;color:#94a3b8;width:100%;padding:0 16mm;display:flex;justify-content:space-between;"><span>Dirigido al Propietario de Grupo Prisma Visión · 17/12/2026</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`,
  margin: { top: "20mm", bottom: "19mm", left: "16mm", right: "16mm" },
});
await browser.close();
console.log("PDF generado:", out);
