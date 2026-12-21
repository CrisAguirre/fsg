import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fsgRoot = path.resolve(__dirname, "..");
const gpvRoot = path.resolve(fsgRoot, "..");
const out = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(gpvRoot, "../Informe-Fuentes-Datos-Glassescanner-2026-12-21.pdf");

const logoPath = path.join(fsgRoot, "src/assets/logoblack.png");
const logoUri = fs.existsSync(logoPath)
  ? `data:image/png;base64,${fs.readFileSync(logoPath).toString("base64")}`
  : "";

const html = String.raw`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>Guía Ejecutiva de Funcionamiento, Fuentes y Criterios · Glassescanner 3D</title>
<style>
  @page { size: A4; margin: 18mm 16mm 18mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #1e293b;
    font-family: "Segoe UI", Arial, sans-serif;
    font-size: 9.7pt;
    line-height: 1.48;
  }
  h1, h2, h3, h4 {
    color: #0b2a3d;
    font-family: "Segoe UI Semibold", "Segoe UI", Arial, sans-serif;
  }
  h2 {
    font-size: 15pt;
    margin: 0 0 9px;
    padding-bottom: 5px;
    border-bottom: 2px solid #0f6f9c;
    page-break-after: avoid;
  }
  h3 {
    font-size: 11.6pt;
    margin: 12px 0 5px;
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
    line-height: 1.38;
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
  .cover-top { padding-top: 16mm; }
  .cover-pill {
    display: inline-block;
    background: #e6f4fb;
    color: #0f6f9c;
    border: 1px solid #b8dcf0;
    border-radius: 999px;
    padding: 3px 12px;
    font-size: 8.5pt;
    font-weight: 700;
    letter-spacing: .05em;
    text-transform: uppercase;
    margin-bottom: 12px;
  }
  .cover h1 {
    font-size: 27pt;
    line-height: 1.13;
    max-width: 162mm;
    margin: 0 0 12px;
  }
  .cover-sub {
    color: #334155;
    font-size: 11.4pt;
    max-width: 154mm;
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
    padding: 10px;
  }
  .cover-kpi b { display: block; font-size: 16.5pt; color: #0b2a3d; }
  .cover-kpi span { display: block; font-size: 7.9pt; color: #475569; margin-top: 3px; }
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
  .callout.warn { background: #fff9eb; border-left-color: #c27803; }
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 8px 0 12px;
    page-break-inside: avoid;
  }
  .card {
    border: 1px solid #d4e0ea;
    border-radius: 8px;
    padding: 10px 11px;
    background: #fbfdff;
  }
  .card > b { display: block; color: #0b2a3d; font-size: 10pt; margin-bottom: 4px; }
  .card p { margin: 0; font-size: 8.9pt; color: #334155; }
  .score-bar {
    display: flex;
    height: 16px;
    border-radius: 999px;
    overflow: hidden;
    margin: 10px 0 6px;
    border: 1px solid #cbd5e1;
  }
  .sb-1 { width: 35%; background: #0f6f9c; }
  .sb-2 { width: 25%; background: #2691c4; }
  .sb-3 { width: 20%; background: #4eb2df; }
  .sb-4 { width: 10%; background: #7fc9eb; }
  .sb-5 { width: 10%; background: #b4dff4; }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    font-size: 8.3pt;
    color: #334155;
    margin-bottom: 10px;
  }
  .dot {
    display: inline-block;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    margin-right: 4px;
    vertical-align: middle;
  }
  .flow-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 8px;
    margin: 9px 0 12px;
    page-break-inside: avoid;
  }
  .flow-step {
    border: 1px solid #d4e0ea;
    border-radius: 8px;
    padding: 8px 10px;
    background: #f9fcfe;
  }
  .flow-step > span {
    display: inline-block;
    font-size: 7.5pt;
    font-weight: 700;
    color: #fff;
    background: #0f6f9c;
    border-radius: 999px;
    padding: 1px 7px;
    margin-bottom: 4px;
  }
  .flow-step > b { display: block; font-size: 9.4pt; color: #0b2a3d; margin-bottom: 3px; }
  .flow-step p { margin: 0; font-size: 8.5pt; color: #475569; line-height: 1.38; }
  .page-break { page-break-before: always; }
  .no-break { page-break-inside: avoid; }
  .muted { color: #5a6b7d; font-size: 8.6pt; }
</style>
</head>
<body>

<section class="cover">
  <div>
    <div class="cover-head">
      ${logoUri ? `<img src="${logoUri}" alt="Grupo Prisma Visión" class="cover-logo" />` : `<div class="cover-tag">Grupo Prisma Visión</div>`}
      <div class="cover-tag">Guía para la Dirección de la Óptica</div>
    </div>

    <div class="cover-top">
      <div class="cover-pill">Edición 3.0 · Auditoría 1-a-1 y Motor V4</div>
      <h1>Cómo funciona el Escáner Facial y el Probador 3D de Grupo Prisma Visión</h1>
      <p class="cover-sub">
        Guía clara y práctica para la dirección y el equipo de tienda: de dónde salen los datos, cómo se
        analiza cada rostro, por qué la aplicación recomienda una montura y un lente, resultados de la
        auditoría 1-a-1 contra «fuente de verdad», qué protege la privacidad del cliente y qué incluye hoy
        el inventario digital real.
      </p>

      <div class="cover-kpis">
        <div class="cover-kpi"><b>1,321</b><span>Monturas comerciales únicas en 3D</span></div>
        <div class="cover-kpi"><b>5,267</b><span>Colores reales del catálogo</span></div>
        <div class="cover-kpi"><b>100 pts</b><span>Calificación clara por montura</span></div>
        <div class="cover-kpi"><b>0</b><span>Fotos guardadas en servidores</span></div>
      </div>
    </div>
  </div>

  <div class="cover-meta">
    <p><b>Preparado para:</b> Propietario de la Óptica Grupo Prisma Visión</p>
    <p><b>Versión actualizada:</b> 3.0 · 21 de diciembre de 2026 (actualiza ediciones 2026-12-08 y 2026-12-17)</p>
    <p><b>Producto:</b> Glassescanner 3D · Análisis Facial, Catálogo y Probador Virtual</p>
    <p><b>Inventario activo:</b> 1,321 monturas comerciales auditadas + 23 modelos en filtro Demo</p>
  </div>
</section>

<section>
  <h2>1. ¿Qué hace hoy la aplicación en términos sencillos?</h2>
  <p>
    <b>Glassescanner 3D</b> es el asistente digital de asesoría óptica de <b>Grupo Prisma Visión</b>. A partir
    de una foto tomada en tienda o desde el celular del cliente, la aplicación identifica las proporciones del
    rostro, evalúa en menos de un segundo todas las <b>1,321 monturas reales</b> de su inventario auditado y
    le muestra cuáles le favorecen mejor tanto por estética como por comodidad óptica.
  </p>
  <p>
    Además, permite que el cliente se pruebe las monturas en 3D sobre su propio rostro, alterne entre los
    <b>colores reales del catálogo</b> de cada referencia, simule distintos tipos de lente (filtro azul,
    fotocromático, polarizado, progresivo) y descargue un informe membreteado con su diagnóstico.
  </p>

  <div class="callout ok">
    <b>Lo más importante para usted como propietario:</b> La aplicación <b>no adivina ni recomienda al azar</b>.
    Evalúa cada montura con reglas claras de optometría y visagismo (ancho, forma, centrado pupilar, puente
    nasal y cejas), trabaja con las referencias reales de sus catálogos y nunca almacena las fotografías de sus
    clientes.
  </div>

  <h2>2. El recorrido del cliente en 6 pasos</h2>
  <p>
    Toda la experiencia está organizada como una galería guiada de seis pasos que funciona cómodamente en
    computador, tablet y celular (sin desplazamientos incómodos hacia los lados):
  </p>
  <div class="flow-grid">
    <div class="flow-step">
      <span>Paso 1</span>
      <b>Consentimiento (Ley 1581)</b>
      <p>El cliente autoriza el uso puntual de su imagen. Se deja claro que la foto no se guarda en ningún servidor.</p>
    </div>
    <div class="flow-step">
      <span>Paso 2</span>
      <b>Captura o subida de foto</b>
      <p>Cámara en vivo o subida frontal sin gafas. Instrucciones desplegables y botones «Activar / Capturar» en la barra superior sin scroll.</p>
    </div>
    <div class="flow-step">
      <span>Paso 3</span>
      <b>Informe inmediato</b>
      <p>Muestra el tipo de rostro, medidas estimadas, porcentajes de compatibilidad, dos montajes 3D y descarga directa en PDF.</p>
    </div>
    <div class="flow-step">
      <span>Paso 4</span>
      <b>Monturas y Probador 3D</b>
      <p>Muestra las compatibles (≥ 70 pts), HUD izquierdo flotante (colores, lente y ajuste), «Guardar montaje» (JPG/PDF directo) y «Probar con montura».</p>
    </div>
    <div class="flow-step">
      <span>Paso 5</span>
      <b>Prueba física con montura</b>
      <p>Barra compacta en una sola fila: escaneo con la montura real puesta en tienda para verificar ajuste y centrado pupilar.</p>
    </div>
    <div class="flow-step">
      <span>Paso 6</span>
      <b>Probador libre y Catálogo</b>
      <p>Controles de cámara en la barra superior para probar cualquiera de las 1,321 monturas comerciales o los 23 modelos del filtro «Demo».</p>
    </div>
  </div>
</section>

<section class="page-break">
  <h2>3. ¿De dónde salen los datos que utiliza el sistema?</h2>
  <table>
    <thead>
      <tr><th>Fuente de información</th><th>Qué aporta al resultado</th><th>Respaldo y control</th></tr>
    </thead>
    <tbody>
      <tr>
        <td><b>Fotografía del cliente</b></td>
        <td>Permite leer la forma del rostro, la simetría y las distancias entre ojos, nariz, cejas y sienes.</td>
        <td>Se procesa solo en el momento y se descarta al instante (Ley 1581).</td>
      </tr>
      <tr>
        <td><b>Lector facial inteligente (MediaPipe)</b></td>
        <td>Ubica 478 puntos precisos sobre el rostro (incluidos los iris) para calcular proporciones sin deformar la foto.</td>
        <td>Compensa selfies tomados muy de cerca en celular para evitar distorsiones.</td>
      </tr>
      <tr>
        <td><b>Inventario comercial real (1,321 monturas)</b></td>
        <td>Aporta el calibre (A), altura (B), puente (D), ancho total, material, forma, arquitectura y <b>5,267 colores reales</b>.</td>
        <td>Auditado 1-a-1 contra «fuente de verdad» (2,423 → 1,700 páginas únicas); cada referencia guarda su foto oficial de respaldo.</td>
      </tr>
      <tr>
        <td><b>Modelos 3D y vistas previas en la nube</b></td>
        <td>Permite ver cada montura girando en 360° y colocarla a escala real sobre la fotografía o video del cliente.</td>
        <td>Alojados en Cloudflare R2; el lente se genera aparte para probar tintes reales.</td>
      </tr>
      <tr>
        <td><b>Criterio del asesor u optómetra</b></td>
        <td>Si el profesional considera otra forma facial, puede ajustarla con un clic y toda la lista se recalcula al instante.</td>
        <td>La aplicación apoya y acelera la venta; la decisión clínica siempre es humana.</td>
      </tr>
    </tbody>
  </table>

  <h2>4. ¿Cómo mide el rostro y determina su forma?</h2>
  <p>
    Al recibir la foto, el sistema trabaja de forma muy similar a como un asesor experto observa a un paciente
    frente al espejo, pero midiendo distancias exactas sobre la imagen:
  </p>
  <div class="grid-2">
    <div class="card">
      <b>Proporciones que observa</b>
      <p>Compara el <b>largo total del rostro</b> (frente a mentón) frente al <b>ancho de las sienes</b>, y contrasta el ancho de la <b>frente</b>, los <b>pómulos</b> y la <b>mandíbula</b>. Así clasifica el rostro en una de 7 formas: <i>Ovalado, Redondo, Cuadrado, Corazón, Diamante, Oblongo o Triangular</i>.</p>
    </div>
    <div class="card">
      <b>Medidas ópticas estimadas</b>
      <p>Estima en milímetros el <b>ancho del rostro</b> (para elegir talla S, M o L), la <b>distancia entre pupilas</b> (IPD, para el centrado del lente), el <b>puente nasal</b> (para evitar deslizamiento o presión) y la <b>altura de las cejas</b> respecto a la montura.</p>
    </div>
  </div>
  <div class="callout warn">
    <b>Transparencia importante sobre la medición por foto:</b> Una fotografía 2D permite hacer una excelente
    estimación comparativa para guiar la elección de monturas, pero <b>no reemplaza la medición presencial con
    pupilómetro</b> para tallar una fórmula médica. Además, el módulo de aprendizaje automático permanece
    apagado por diseño hasta que la óptica reúna suficientes casos validados por sus optómetras, de modo que
    hoy el sistema funciona siempre con reglas estables y predecibles.
  </div>
</section>

<section class="page-break">
  <h2>5. ¿Cómo elige las mejores monturas? (Calificación de 100 puntos)</h2>
  <p>
    Cada una de las 1,321 monturas comerciales recibe una puntuación de <b>0 a 100 puntos</b> repartida en
    cinco criterios claros de comodidad óptica y armonía estética:
  </p>

  <div class="score-bar">
    <div class="sb-1"></div>
    <div class="sb-2"></div>
    <div class="sb-3"></div>
    <div class="sb-4"></div>
    <div class="sb-5"></div>
  </div>
  <div class="legend">
    <span><i class="dot" style="background:#0f6f9c"></i><b>35 pts</b> Ancho del rostro vs. montura</span>
    <span><i class="dot" style="background:#2691c4"></i><b>25 pts</b> Armonía de forma (contraste)</span>
    <span><i class="dot" style="background:#4eb2df"></i><b>20 pts</b> Centrado pupilar</span>
    <span><i class="dot" style="background:#7fc9eb"></i><b>10 pts</b> Puente nasal</span>
    <span><i class="dot" style="background:#b4dff4"></i><b>10 pts</b> Altura de cejas</span>
  </div>

  <table>
    <thead>
      <tr><th>Criterio</th><th>Peso</th><th>Qué evalúa en la práctica</th></tr>
    </thead>
    <tbody>
      <tr>
        <td><b>1. Proporción de ancho</b></td>
        <td>35 pts</td>
        <td>Verifica que la montura no le quede apretada ni excesivamente ancha respecto a sus sienes.</td>
      </tr>
      <tr>
        <td><b>2. Contraste de forma</b></td>
        <td>25 pts</td>
        <td>Aplica visagismo óptico: por ejemplo, suaviza rostros cuadrados con aros redondos, ovales o cat-eye, y equilibra rostros redondos con formas rectangulares, cuadradas o hexagonales. Las monturas <b>al aire (3 piezas)</b> se reconocen automáticamente por su ligereza visual en rostros corazón y diamante.</td>
      </tr>
      <tr>
        <td><b>3. Centrado de pupila</b></td>
        <td>20 pts</td>
        <td>Compara el centro óptico de la montura frente a la distancia entre ojos del cliente para favorecer comodidad visual.</td>
      </tr>
      <tr>
        <td><b>4. Apoyo en el puente nasal</b></td>
        <td>10 pts</td>
        <td>Revisa que el puente de la montura coincida con el puente nasal estimado para que no marque ni se resbale.</td>
      </tr>
      <tr>
        <td><b>5. Zona de las cejas</b></td>
        <td>10 pts</td>
        <td>Comprueba que el borde superior acompañe las cejas de forma natural.</td>
      </tr>
    </tbody>
  </table>

  <div class="callout">
    <b>Regla de seguridad óptica:</b> Una montura se marca como <b>Compatible</b> a partir de <b>80 puntos</b>,
    <b>Parcial</b> entre <b>60 y 79</b> e <b>Incompatible</b> por debajo de <b>60</b>. Como protección adicional,
    aunque una montura sea muy bonita, si el puente o el centrado pupilar están demasiado desajustados la app
    nunca la etiqueta como «Compatible», protegiendo el confort del paciente. En el probador del Paso 4 solo se
    sugieren opciones a partir de <b>70 puntos</b>.
  </div>
</section>

<section class="page-break">
  <h2>6. Recomendación real de lentes (no es una lista genérica)</h2>
  <p>
    La aplicación también orienta al cliente sobre qué tipos de lente funcionan bien en la montura seleccionada,
    respetando la geometría física de cada aro:
  </p>
  <table>
    <thead><tr><th>Tipo de lente</th><th>Qué revisa la aplicación</th><th>Orientación que recibe el cliente</th></tr></thead>
    <tbody>
      <tr><td><b>Monofocal y Filtro azul</b></td><td>Aptos para prácticamente cualquier montura.</td><td>Se muestran como compatibles sin restricción de altura.</td></tr>
      <tr><td><b>Progresivo</b></td><td>Verifica que el aro tenga al menos <b>28 mm</b> de altura (ideal ≥ 30 mm) para alojar el corredor visual.</td><td>Si el aro es muy bajo, advierte incompatibilidad; si es justo (28–29 mm), marca ajuste parcial.</td></tr>
      <tr><td><b>Bifocal</b></td><td>Requiere una altura mínima de <b>26 mm</b> para el segmento de lectura.</td><td>Avisa automáticamente si el marco resulta demasiado estrecho verticalmente.</td></tr>
      <tr><td><b>Fotocromático y Polarizado en monturas al aire</b></td><td>Identifica las <b>35 monturas al aire (3 piezas)</b> aunque su silueta sea cat-eye, rectangular o hexagonal.</td><td>Muestra aviso de ajuste parcial porque requieren perforado y fijación especial.</td></tr>
    </tbody>
  </table>

  <h2>7. ¿Qué contiene el informe que se lleva el cliente?</h2>
  <p>
    Desde el Paso 3 (y tras la prueba física del Paso 5), el cliente o el asesor puede imprimir o guardar en PDF
    un informe limpio y membreteado con el logotipo de <b>Grupo Prisma Visión</b>, que incluye:
  </p>
  <ul>
    <li><b>Portada y folio único:</b> fecha, hora y resumen en lenguaje claro del tipo de rostro y la mejor familia de montura y lente.</li>
    <li><b>Dos montajes fotográficos 3D:</b> la foto original del cliente junto a dos monturas recomendadas de formas diferentes, colocadas a escala real y mostrando su <b>color nativo real del catálogo</b>.</li>
    <li><b>Lectura del rostro y medidas estimadas:</b> forma detectada (con opción de corrección por el asesor), porcentaje de simetría, ancho facial, distancia pupilar y puente estimado.</li>
    <li><b>Gráficas de afinidad y Top 10 de monturas:</b> barras visuales por forma, material, color y tipo de lente, más las 10 referencias mejor calificadas con su foto comercial.</li>
    <li><b>Informe de ajuste físico (Paso 5):</b> al repetir la foto con la montura real puesta en la óptica, reporta el ajuste global y el nivel de centrado óptico.</li>
  </ul>

  <h2>8. Privacidad, confianza y control de acceso (Ley 1581)</h2>
  <div class="grid-2">
    <div class="card">
      <b>Protección de datos del paciente</b>
      <p>Cumple con la <b>Ley 1581 de 2012</b>: exige consentimiento expreso antes de activar la cámara o subir fotos, procesa la imagen solo en memoria sin guardarla en el servidor, no envía telemetría externa y permite borrar todo con un toque («Reiniciar prueba»).</p>
    </div>
    <div class="card">
      <b>Operación segura en la óptica</b>
      <p>Cuenta con acceso administrativo opcional (usuario y contraseña cifrada con sesiones de 12 horas) pensado para el personal de la óptica. La dirección puede mantener la herramienta abierta al público o restringirla según su estrategia comercial.</p>
    </div>
  </div>
</section>

  <section class="page-break">
  <style>
    .p6 table { font-size: 7.95pt; line-height: 1.28; margin: 4px 0 8px; }
    .p6 th, .p6 td { padding: 3.5px 6px; }
    .p6 h2 { font-size: 13.5pt; margin: 0 0 6px; padding-bottom: 4px; }
    .p6 h3 { font-size: 10.2pt; margin: 8px 0 4px; }
    .p6 p { margin: 0 0 5px; font-size: 8.9pt; line-height: 1.38; }
    .p6 ol { margin: 0 0 6px 18px; font-size: 8.7pt; line-height: 1.34; }
    .p6 li { margin-bottom: 2.5px; }
    .p6 .callout { padding: 7px 10px; margin: 6px 0 8px; font-size: 8.6pt; line-height: 1.36; }
  </style>
  <div class="p6">
  <h2>9. Resultados de la auditoría 1-a-1 y estado actual (21/12/2026)</h2>
  <p>
    Frente a la primera edición de este informe (8 de diciembre de 2026, con 22 monturas de prueba), el sistema
    pasó por la digitalización comercial completa, la <b>auditoría 1-a-1 contra «fuente de verdad»</b> (20/12)
    y la actualización ergonómica sin scroll con tutorial y manual PDF integrado (21/12):
  </p>
  <table>
    <thead><tr><th>Aspecto del sistema</th><th>Versión inicial (Dic. 8)</th><th>Estado actual verificado (Dic. 21)</th></tr></thead>
    <tbody>
      <tr><td><b>Inventario comercial en 3D</b></td><td>22 monturas de demostración</td><td><b>1,321 monturas únicas auditadas</b> (174 colecciones) + <b>23 modelos en filtro «Demo»</b>; 4 fantasmas eliminados y 4 duplicados por color fusionados</td></tr>
      <tr><td><b>Trazabilidad fotográfica</b></td><td>Sin vínculo a foto PDF</td><td><b>100 % vinculadas 1-a-1</b> (<code>source_image</code>) desde 2,423 archivos depurados a 1,700 páginas únicas + galería comparativa HTML</td></tr>
      <tr><td><b>Colores reales del catálogo</b></td><td>Paleta genérica única</td><td>Sección exclusiva <b>«Colores del catálogo»</b> con <b>5,267 variantes reales</b> + paleta libre</td></tr>
      <tr><td><b>Calidad visual 3D (V4)</b></td><td>Modelos básicos mixtos</td><td><b>Motor V4 CAD Óptico</b>: 802 modelos mejorados (115 degradés, 18 clubmaster cristal, 169 varillas bitono, 35 rimless con canto visible) y <b>0 desajustes lente–aro</b></td></tr>
      <tr><td><b>Formas y arquitecturas</b></td><td>7 formas básicas</td><td><b>8 formas comerciales</b> (incluye <b>Hexagonal</b>) y <b>7 arquitecturas</b> (incluye 35 monturas <b>Al aire 3 piezas</b>)</td></tr>
      <tr><td><b>Ergonomía y ayuda integrada</b></td><td>Menú fijo y descargas JSON</td><td>Diseño sin scroll en Desktop/Full HD, selector <b>Normal / Light</b>, <b>Reiniciar prueba</b> en cada card, descarga JPG/PDF directa en Paso 4, <b>tutorial interactivo (?)</b> y <b>manual PDF membreteado</b></td></tr>
      <tr><td><b>Pruebas de calidad en verde</b></td><td>137 front · 65 back</td><td><b>164 pruebas front · 16 recorridos E2E · 72 pruebas back</b> (100 % aprobadas, 0 errores de linter)</td></tr>
    </tbody>
  </table>

  <h2>10. Recomendaciones prácticas y compromiso de soporte</h2>
  <ol>
    <li><b>Uso en mostrador con buena iluminación frontal:</b> pedir al cliente mirar de frente, sin gafas y con luz pareja mejora notablemente la precisión de las proporciones y el realismo del probador 3D.</li>
    <li><b>Cambiar la contraseña administrativa inicial:</b> definir una clave propia en el panel de administración del servidor antes de compartir accesos con asesores.</li>
    <li><b>Aprovechar el tutorial y manual integrados:</b> el personal nuevo puede guiarse con el botón <b>?</b> (recorrido interactivo de 7 pantallas) o descargar el <b>Manual PDF membreteado</b> desde el menú superior.</li>
    <li><b>Usar los datos del inventario para futuras compras:</b> el catálogo actual es especialmente fuerte en estilos <i>Cat-Eye</i> y <i>Rectangular</i>; sumar progresivamente más variedad en <i>Oval</i> y <i>Wayfarer</i> equilibrará aún más la oferta.</li>
  </ol>

  <div class="callout ok">
    <b>Compromiso de soporte post-entrega (SLA 24 horas):</b> Todo error, ajuste o novedad reportada en los
    modelos 3D o en el funcionamiento general de la aplicación a partir del <b>lunes 21 de diciembre de 2026</b>
    será atendido y resuelto en un plazo máximo de <b>24 horas contadas desde el momento del reporte vía WhatsApp</b>.
  </div>

  <div class="no-break">
    <h3>Referencia rápida de términos (Glosario sencillo)</h3>
    <table>
      <thead><tr><th>Término</th><th>Explicación sencilla</th></tr></thead>
      <tbody>
        <tr><td><b>Calibre A / Altura B / Puente D</b></td><td>Las tres medidas impresas en la varilla de toda gafa: ancho del lente (A), alto del lente (B) y distancia sobre la nariz (D), en milímetros.</td></tr>
        <tr><td><b>IPD (Distancia interpupilar)</b></td><td>Separación entre el centro de un ojo y el otro. Sirve para que la montura se vea a tamaño real y el lente quede bien centrado.</td></tr>
        <tr><td><b>Modelo 3D (GLB)</b></td><td>Archivo liviano que contiene la forma y materiales de la montura para girarla en pantalla y colocarla sobre el rostro.</td></tr>
        <tr><td><b>Filtro «Demo»</b></td><td>Sección aparte dentro del catálogo que conserva los 23 modelos iniciales de prueba sin mezclarlos con el inventario real de la óptica.</td></tr>
      </tbody>
    </table>
  </div>

  <p class="muted" style="margin-top:6px;font-size:8pt">
    Grupo Prisma Visión · Glassescanner 3D · Guía Ejecutiva de Funcionamiento, Auditoría y Criterios (Versión 3.0 · 21 de diciembre de 2026).
  </p>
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
  headerTemplate: `<div style="font-size:7px;color:#94a3b8;width:100%;padding:0 16mm;text-align:right;">Grupo Prisma Visión · Glassescanner 3D</div>`,
  footerTemplate: `<div style="font-size:7px;color:#94a3b8;width:100%;padding:0 16mm;display:flex;justify-content:space-between;"><span>Guía Ejecutiva de Funcionamiento, Auditoría y Criterios · Actualizada 21/12/2026</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`,
  margin: { top: "20mm", bottom: "19mm", left: "16mm", right: "16mm" },
});
await browser.close();
console.log("PDF generado:", out);
