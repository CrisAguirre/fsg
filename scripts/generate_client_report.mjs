import { chromium } from "@playwright/test";
import { fileURLToPath } from "node:url";
import path from "node:path";

const out = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../Informe-Fuentes-Datos-Glassescanner-2026-12-08.pdf",
);

const html = String.raw`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>Informe de fuentes, cálculos y datos · Glassescanner 3D</title>
<style>
  @page { size: A4; margin: 18mm 16mm 18mm; }
  * { box-sizing: border-box; }
  body { margin: 0; color: #1f2937; font-family: "Segoe UI", Arial, sans-serif; font-size: 10.2pt; line-height: 1.5; }
  h1, h2, h3, h4 { color: #0b2a3d; font-family: "Segoe UI Semibold", "Segoe UI", Arial, sans-serif; }
  h1 { font-size: 24pt; margin: 0 0 8px; }
  h2 { font-size: 15.5pt; margin: 0 0 8px; padding-bottom: 5px; border-bottom: 2px solid #0f6f9c; page-break-after: avoid; }
  h3 { font-size: 12pt; margin: 11px 0 5px; page-break-after: avoid; }
  h4 { font-size: 10.5pt; margin: 10px 0 4px; }
  p { margin: 0 0 8px; }
  ul, ol { margin: 0 0 8px 18px; padding: 0; }
  li { margin-bottom: 3px; }
  small { color: #5a6b7d; }
  table { width: 100%; border-collapse: collapse; margin: 7px 0 12px; font-size: 8.8pt; line-height: 1.38; page-break-inside: avoid; }
  th, td { border: 1px solid #d6dee8; padding: 5px 6px; text-align: left; vertical-align: top; }
  th { background: #eef4f8; color: #0b2a3d; font-weight: 600; }
  tr:nth-child(even) td { background: #fbfdff; }
  code { font-family: Consolas, "Courier New", monospace; font-size: 8.8pt; background: #f2f6fa; padding: 1px 3px; border-radius: 3px; }
  .formula { font-family: Consolas, "Courier New", monospace; font-size: 9.2pt; background: #f5f8fb; border-left: 3px solid #0f6f9c; padding: 7px 9px; margin: 6px 0 10px; white-space: pre-wrap; }
  .callout { background: #f1f7fb; border-left: 4px solid #0f6f9c; padding: 8px 10px; margin: 8px 0 12px; page-break-inside: avoid; }
  .warn { background: #fff8e8; border-left-color: #b7791f; }
  .ok { background: #effaf3; border-left-color: #2f855a; }
  .cover { height: 245mm; display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; }
  .cover-top { padding-top: 22mm; }
  .brand { color: #0f6f9c; font-weight: 700; letter-spacing: .12em; font-size: 9pt; text-transform: uppercase; }
  .cover h1 { font-size: 30pt; line-height: 1.1; max-width: 150mm; margin-top: 10px; }
  .cover-sub { color: #33475b; font-size: 12pt; max-width: 145mm; margin-top: 12px; }
  .cover-meta { border-top: 2px solid #0f6f9c; padding-top: 8px; font-size: 9.2pt; color: #5a6b7d; }
  .toc { columns: 2; column-gap: 14mm; font-size: 9.5pt; }
  .toc p { margin: 0 0 4px; }
  table.compact { font-size: 8.2pt; }
  table.compact td, table.compact th { padding: 4px 6px; }
  .kpi-row { display: flex; gap: 8px; margin: 8px 0 12px; }
  .kpi { flex: 1; border: 1px solid #d6dee8; border-radius: 6px; padding: 7px 8px; background: #f8fbfe; }
  .kpi b { display: block; color: #0b2a3d; font-size: 14pt; }
  .kpi span { color: #5a6b7d; font-size: 8pt; text-transform: uppercase; letter-spacing: .04em; }
  .page-break { page-break-before: always; }
  section + section > h2 { margin-top: 16px; }
  .page-break > h2 { margin-top: 0; }
  .no-break { page-break-inside: avoid; }
  .muted { color: #5a6b7d; }
  .tag { display: inline-block; padding: 1px 6px; border-radius: 999px; background: #e8f2f8; color: #0b2a3d; font-size: 8pt; font-weight: 600; }
</style>
</head>
<body>

<section class="cover">
  <div class="cover-top">
    <div class="brand">Grupo Prisma Visión · Glassescanner 3D</div>
    <h1>Informe técnico de fuentes, cálculos y datos del escáner facial</h1>
    <p class="cover-sub">Documento de trazabilidad para el cliente: origen de la información, fórmulas de análisis, criterios de recomendación y contenido exacto del informe que recibe el usuario final.</p>
  </div>
  <div class="cover-meta">
    <p><b>Preparado para:</b> Dirección de Grupo Prisma Visión</p>
    <p><b>Producto:</b> Glassescanner 3D · análisis facial y probador virtual de monturas</p>
    <p><b>Versión del documento:</b> 1.0 · 8 de diciembre de 2026</p>
    <p><b>Alcance:</b> frontend PWA, API FastAPI, modelos 3D GLB, catálogo canónico de 22 monturas y generación local del informe.</p>
  </div>
</section>

<section>
  <h2>Contenido</h2>
  <div class="toc">
    <p>1. Resumen ejecutivo</p>
    <p>2. Arquitectura y flujo del dato</p>
    <p>3. Fuentes de información</p>
    <p>4. Análisis facial y morfometría</p>
    <p>5. Clasificación de la forma facial</p>
    <p>6. Motor de recomendación</p>
    <p>7. Compatibilidad de lentes</p>
    <p>8. Contenido y cálculos del informe</p>
    <p>9. Catálogo, GLB y previews</p>
    <p>10. Privacidad y Ley 1581</p>
    <p>11. Versiones, licencias y auditoría</p>
    <p>12. Limitaciones y recomendaciones</p>
    <p>Anexo A. Endpoints y contratos</p>
    <p>Anexo B. Glosario</p>
  </div>

  <h3 style="margin-top:18px">Ficha del documento</h3>
  <table class="compact">
    <tr><th>Campo</th><th>Detalle</th></tr>
    <tr><td>Cliente</td><td>Grupo Prisma Visión</td></tr>
    <tr><td>Producto</td><td>Glassescanner 3D · escáner facial y probador virtual de monturas</td></tr>
    <tr><td>Versión</td><td>1.0 · 8 de diciembre de 2026</td></tr>
    <tr><td>Fuentes auditadas</td><td><code>geometry.py</code>, <code>rules.py</code>, <code>catalog.py</code>, <code>frames_seed.json</code>, <code>compatibility.js</code>, <code>lensCompatibility.js</code>, <code>frameRanking.js</code>, <code>ScanReport.jsx</code>, <code>manifest.json</code></td></tr>
    <tr><td>Alcance</td><td>22 monturas canónicas con GLB; lentes generados por la app; catálogo restringido</td></tr>
    <tr><td>Uso</td><td>Trazabilidad técnica y entrega al cliente; operación en tienda</td></tr>
  </table>

  <h3>Cómo leer este documento</h3>
  <ul>
    <li>Las secciones 3 a 7 describen <b>de dónde sale cada dato</b> y con qué fórmula se calcula.</li>
    <li>La sección 8 detalla <b>qué contiene exactamente el informe</b> que descarga el usuario final.</li>
    <li>Las secciones 10 a 12 cubren privacidad, estado de auditoría y límites conocidos.</li>
    <li>Los anexos recogen contratos HTTP y glosario para el equipo técnico.</li>
  </ul>

  <div class="callout ok" style="margin-top:12px">
    <b>Lectura rápida.</b> La app no “adivina” la forma del rostro ni la montura: calcula distancias entre puntos faciales reales, las convierte a milímetros estimados, aplica reglas antropométricas y un scoring ponderado de 100 puntos. El informe final se genera en el navegador y no persiste la foto.
  </div>
</section>

<section class="page-break">
  <h2>1. Resumen ejecutivo</h2>
  <p>Glassescanner 3D es una aplicación web que analiza una fotografía o una captura de cámara del rostro, estima medidas y proporciones faciales, clasifica la forma del rostro y recomienda monturas del catálogo. El usuario puede probarse las monturas en 3D, ajustar color de marco y lente, y descargar un informe en PDF o JSON.</p>
  <p>El sistema se apoya en cuatro fuentes principales:</p>
  <ol>
    <li><b>La imagen del usuario</b>, capturada en el navegador o subida desde el dispositivo. Se envía al backend para el análisis y no se almacena en el servidor.</li>
    <li><b>MediaPipe FaceMesh / FaceLandmarker</b>, que entrega una malla facial de 468 puntos (478 con iris) sobre la que se calculan las métricas.</li>
    <li><b>El catálogo de monturas</b> del backend y el <b>manifest de 22 modelos GLB</b>, con medidas A/B/D, ancho total, material, color, tipo de lente y atribución.</li>
    <li><b>El motor experto</b>, que combina proporción, contraste de forma, centrado óptico, puente nasal y zona de cejas para producir un score y un veredicto.</li>
  </ol>
  <div class="kpi-row">
    <div class="kpi"><b>100</b><span>puntos máximos del score</span></div>
    <div class="kpi"><b>7</b><span>formas faciales</span></div>
    <div class="kpi"><b>22</b><span>monturas canónicas con GLB</span></div>
    <div class="kpi"><b>0</b><span>fotos almacenadas en servidor</span></div>
  </div>
  <div class="callout warn">
    <b>Uso en tienda.</b> El análisis se calcula a partir de una imagen 2D y el personal de la óptica puede corregir la forma del rostro; al cambiarla, el sistema recalcula las recomendaciones. La aplicación está pensada para operar dentro de la óptica.
  </div>
</section>

<section>
  <h2>2. Arquitectura y flujo del dato</h2>
  <h3>2.1 Componentes</h3>
  <table>
    <tr><th>Componente</th><th>Responsabilidad</th><th>Tecnología</th></tr>
    <tr><td>Frontend PWA</td><td>Captura, consentimiento, flujo por pasos, probador 3D, informe imprimible</td><td>Vite, React 19, React Router, Three.js, MediaPipe Tasks-Vision</td></tr>
    <tr><td>API</td><td>Análisis facial, recomendación, catálogo, feedback, login opcional</td><td>FastAPI, MediaPipe Python, scikit-learn, MongoDB Motor</td></tr>
    <tr><td>Assets 3D</td><td>22 modelos GLB de monturas, manifest, previews 3/4 y licencias</td><td>glTF 2.0 / GLB, Three.js GLTFLoader</td></tr>
    <tr><td>Informe</td><td>Composición local del documento y de los montajes</td><td>React + Canvas + WebGL + impresión del navegador</td></tr>
  </table>

  <h3>2.2 Flujo completo</h3>
  <ol>
    <li>El usuario acepta el consentimiento Ley 1581 y captura o sube una foto.</li>
    <li>La imagen se normaliza en el navegador (tamaño máximo y JPEG) y se envía a <code>POST /analyze</code>.</li>
    <li>El backend detecta el rostro y calcula la malla facial. Si no hay MediaPipe disponible, usa OpenCV Haar como respaldo y devuelve métricas gruesas con advertencia.</li>
    <li>Con las métricas, el frontend llama a <code>POST /recommend</code>. El backend puntúa cada montura del catálogo y devuelve score, veredicto y motivos.</li>
    <li>El frontend filtra al catálogo canónico de 22 monturas con GLB, calcula porcentajes agregados, elige las mejores monturas y compone el informe.</li>
    <li>El informe se genera en el cliente. Las dos fotos de montaje se renderizan con el GLB real y la pose facial; el PDF se obtiene con la impresión del navegador.</li>
  </ol>
  <div class="callout">
    <b>Trazabilidad.</b> La foto original no se guarda en el servidor (<code>STORE_PHOTOS=false</code>). El registro y el informe son locales; el endpoint <code>DELETE /analyze/photo</code> elimina cualquier copia temporal asociada a la sesión.
  </div>
</section>

<section>
  <h2>3. Fuentes de información</h2>
  <table>
    <tr><th>Fuente</th><th>Qué aporta</th><th>Dónde se usa</th><th>Naturaleza / límite</th></tr>
    <tr><td>Foto o cámara del usuario</td><td>Rostro real, iluminación, pose y expresión</td><td>Análisis facial, montajes del informe</td><td>Dato personal sensible; se procesa y no se almacena</td></tr>
    <tr><td>MediaPipe FaceMesh (468 puntos) / FaceLandmarker (478 con iris)</td><td>Coordenadas normalizadas de ojos, cejas, nariz, pómulos, mandíbula, mentón y sienes</td><td>Cálculo de simetría, ratios, IPD, ancho temporal, puente y cejas</td><td>Modelo de visión; sensible a oclusión, luz y pose extrema</td></tr>
    <tr><td>OpenCV Haar</td><td>Caja del rostro cuando MediaPipe no está disponible</td><td>Fallback de desarrollo</td><td>Métricas gruesas; se marca con advertencia</td></tr>
    <tr><td>Reglas antropométricas <code>classify_face()</code></td><td>Clasificación en 7 formas</td><td>Análisis inicial</td><td>Provisional; corregible por el óptico</td></tr>
    <tr><td>Catálogo del backend (<code>frames_seed.json</code>)</td><td>64 referencias históricas: nombre, forma, material, color, A/B/D, ancho total, lentes, precio, género, estilo, talla</td><td>Fuente de datos de producto</td><td>El frontend muestra solo 22 monturas canónicas con GLB</td></tr>
    <tr><td>Manifest de modelos (<code>public/glasses/manifest.json</code>)</td><td>22 GLB, rotación, escala, materiales de marco/lente, contornos de lente, autoría y licencia</td><td>Probador 3D, previews, informe</td><td>Los GLB son solo marco; el lente lo genera la app</td></tr>
    <tr><td>Fotos de producto y previews 3/4</td><td>Imagen comercial de cada montura</td><td>Catálogo, paso 4, tarjetas del informe</td><td>Las previews se generan desde el GLB real</td></tr>
    <tr><td>Feedback del piloto</td><td>Valoración 1–5, forma real, marco probado, si compraría</td><td>Calibración futura; no entra en el cálculo actual</td><td>Opcional y separado del informe</td></tr>
  </table>
  <div class="callout warn">
    <b>Catálogo canónico.</b> Aunque el backend conserva 64 referencias históricas, la aplicación solo muestra y recomienda 22 monturas: una por cada GLB de la carpeta de modelos. Cualquier montura sin modelo 3D se descarta del catálogo, el escáner y el informe.
  </div>
</section>

<section>
  <h2>4. Análisis facial y morfometría</h2>
  <h3>4.1 Puntos faciales utilizados</h3>
  <table class="compact">
    <tr><th>Medida</th><th>Puntos MediaPipe</th><th>Interpretación</th></tr>
    <tr><td>Altura facial</td><td>10 (frente/trichion) → 152 (mentón)</td><td>Largo del rostro</td></tr>
    <tr><td>Ancho temporal</td><td>234 → 454</td><td>Sien a sien; base del ratio largo/ancho</td></tr>
    <tr><td>Frente</td><td>103 → 332</td><td>Anchura a nivel de cejas/frente</td></tr>
    <tr><td>Pómulos</td><td>123 → 352</td><td>Anchura bizigomática</td></tr>
    <tr><td>Mandíbula</td><td>172 → 397</td><td>Anchura gonial</td></tr>
    <tr><td>Ojos / iris</td><td>33/263, 133/362, 468/473</td><td>Simetría, IPD y ejes oculares</td></tr>
    <tr><td>Nariz / puente</td><td>168, 133 → 362</td><td>Línea media y puente nasal</td></tr>
    <tr><td>Cejas</td><td>105, 334</td><td>Altura de ceja respecto al ojo</td></tr>
  </table>

  <h3>4.2 Conversión de landmarks a píxeles</h3>
  <p>MediaPipe entrega coordenadas normalizadas (<code>x/ancho</code>, <code>y/alto</code>). El backend las convierte a píxeles antes de medir, para que una foto vertical no parezca “cuadrada” ni una horizontal “oblonga”:</p>
  <div class="formula">P(i) = (x_i · ancho_imagen, y_i · alto_imagen)</div>

  <h3>4.3 Índice de simetría</h3>
  <p>Se comparan cuatro pares espejados respecto a la línea media nasal (ojos, párpados, pómulos y comisuras). Para cada par se calcula la diferencia de distancia a la línea media y la diferencia vertical, normalizadas por el ancho temporal:</p>
  <div class="formula">error_par = |d_izq − d_der| / ancho_temporal + 0.5 · |y_izq − y_der| / ancho_temporal
simetría = max(0, 100 − media(error_par) · 220)</div>
  <p>El resultado se redondea a un decimal y se muestra como porcentaje. Es una medida geométrica de la foto.</p>

  <h3>4.4 Medidas estimadas</h3>
  <table class="compact">
    <tr><th>Dato</th><th>Cálculo</th><th>Límites aplicados</th></tr>
    <tr><td>IPD (distancia interpupilar)</td><td>Distancia entre iris 468 y 473; si no hay iris, mitad de la distancia entre esquinas oculares 33–263</td><td>58–72 mm</td></tr>
    <tr><td>Escala px→mm</td><td><code>63 / ipd_px</code>; si la IPD es muy pequeña, <code>142 / ancho_temporal_px</code></td><td>Evita divisiones por cero</td></tr>
    <tr><td>Ancho temporal</td><td><code>ancho_temporal_px · px2mm</code></td><td>122–156 mm</td></tr>
    <tr><td>Puente nasal</td><td><code>distancia_cantos_internos_px · px2mm · 0.52</code></td><td>15–22 mm</td></tr>
    <tr><td>Zona de cejas</td><td>Distancia vertical ceja–ojo en mm</td><td>Dentro de zona si 8–26 mm</td></tr>
  </table>

  <h3>4.5 Respaldo sin MediaPipe</h3>
  <p>Si MediaPipe no está disponible, OpenCV Haar detecta la caja del rostro y se devuelven métricas gruesas: simetría 82 %, ratios fijos, ancho temporal 138 mm, IPD 63 mm y puente 18 mm. El resultado incluye una advertencia visible y no debe interpretarse como una medición fina.</p>
</section>

<section>
  <h2>5. Clasificación de la forma facial</h2>
  <p>La clasificación primaria es determinista y usa tres ratios calculados sobre píxeles:</p>
  <div class="formula">ratio_largo_ancho = largo / ancho_temporal
ratio_frente_pómulo = frente / pómulo
ratio_mandíbula_frente = mandíbula / frente
ratio_mandíbula_pómulo = mandíbula / pómulo</div>
  <table>
    <tr><th>Condición (en orden)</th><th>Forma resultante</th></tr>
    <tr><td><code>largo/ancho &gt; 1.45</code></td><td>Oblongo</td></tr>
    <tr><td><code>largo/ancho &lt; 1.18</code> y mandíbula/pómulo &gt; 0.90 o mandíbula/frente &gt; 0.95</td><td>Cuadrado</td></tr>
    <tr><td><code>largo/ancho &lt; 1.18</code> y no cumple lo anterior</td><td>Redondo</td></tr>
    <tr><td><code>mandíbula/frente &gt; 1.15</code></td><td>Triangular</td></tr>
    <tr><td><code>mandíbula/frente &lt; 0.91</code> y <code>frente/pómulo ≥ 0.88</code></td><td>Corazón</td></tr>
    <tr><td><code>frente/pómulo &lt; 0.80</code> y <code>mandíbula/pómulo &lt; 0.80</code></td><td>Diamante</td></tr>
    <tr><td>Ninguna de las anteriores</td><td>Oval</td></tr>
  </table>
  <div class="callout warn">
    <b>Clasificación provisional.</b> Los ratios 2D no separan con fiabilidad absoluta las 7 clases. Por eso el informe permite corregir la forma; al cambiarla se vuelve a llamar a <code>/recommend</code> y se recalculan las recomendaciones. La corrección se registra para calibración futura.
  </div>
  <h3>5.1 Modelo ML (opcional, apagado)</h3>
  <p>Existe un clasificador <code>face_classifier.joblib</code> con 26 casos proxy. Su validación leave-one-out fue 13–23 %, por debajo del baseline, y fallaba los 7 arquetipos de referencia. Por eso:</p>
  <ul>
    <li>No se usa por defecto (<code>FACE_SHAPE_ML=1</code> lo activa explícitamente).</li>
    <li>Aun activado, exige probabilidad ≥ 0.60 y una etiqueta dentro de las 7 formas.</li>
    <li>Si no cumple, se descarta y se usa la regla antropométrica.</li>
    <li>La fuente primaria y desplegada es siempre <code>classify_face()</code>.</li>
  </ul>
</section>

<section>
  <h2>6. Motor de recomendación</h2>
  <p>Cada montura recibe un score de 0 a 100 con cinco componentes. Los pesos suman 100 puntos:</p>
  <table>
    <tr><th>Componente</th><th>Peso</th><th>Cálculo</th></tr>
    <tr><td>Proporción de ancho</td><td>35</td><td>Diferencia relativa entre ancho total de la montura y ancho temporal del rostro</td></tr>
    <tr><td>Contraste de forma</td><td>25</td><td>Forma de montura recomendada, neutra o a evitar para la forma del rostro</td></tr>
    <tr><td>Centrado óptico (PD)</td><td>20</td><td>Comparación entre <code>A + D</code> de la montura e IPD estimada</td></tr>
    <tr><td>Puente nasal</td><td>10</td><td>Comparación entre <code>D</code> de la montura y puente nasal estimado</td></tr>
    <tr><td>Zona de cejas</td><td>10</td><td>Ceja dentro o fuera de la zona del marco</td></tr>
  </table>

  <div class="no-break">
  <h3>6.1 Proporción de ancho (35 puntos)</h3>
  <div class="formula">diferencia_relativa = |ancho_total_montura − ancho_temporal_rostro| / ancho_temporal_rostro</div>
  <table>
    <tr><th>Diferencia relativa</th><th>Puntos</th><th>Lectura</th></tr>
    <tr><td>≤ 2 %</td><td>35</td><td>Proporción ideal</td></tr>
    <tr><td>≤ 4 %</td><td>28</td><td>Ajuste adecuado</td></tr>
    <tr><td>≤ 7 %</td><td>18</td><td>Algo amplio o estrecho</td></tr>
    <tr><td>≤ 10 %</td><td>8</td><td>Probar otra talla</td></tr>
    <tr><td>&gt; 10 %</td><td>0</td><td>Desproporcionado</td></tr>
  </table>
  </div>

  <h3>6.2 Contraste de forma (25 puntos)</h3>
  <p>Se usa una matriz experta rostro × montura. Si la forma está en el conjunto recomendado: 25 puntos; si es neutra: 12; si repite la geometría del rostro y conviene evitarla: 0.</p>
  <table>
    <tr><th>Rostro</th><th>Formas recomendadas</th><th>Formas a evitar</th></tr>
    <tr><td>Redondo</td><td>Rectangular, cuadrado, wayfarer</td><td>Redondo</td></tr>
    <tr><td>Cuadrado</td><td>Redondo, oval, aviador, cat-eye</td><td>Cuadrado, rectangular</td></tr>
    <tr><td>Corazón</td><td>Oval, rimless, redondo, aviador</td><td>Cat-eye</td></tr>
    <tr><td>Diamante</td><td>Oval, cat-eye, rimless, redondo</td><td>Cuadrado, rectangular</td></tr>
    <tr><td>Oblongo</td><td>Cuadrado, wayfarer, redondo, aviador</td><td>Rectangular</td></tr>
    <tr><td>Triangular</td><td>Cat-eye, aviador, rectangular, wayfarer</td><td>Redondo</td></tr>
    <tr><td>Oval</td><td>Todas las formas</td><td>—</td></tr>
  </table>

  <h3>6.3 Centrado óptico y puente (20 + 10 puntos)</h3>
  <div class="formula">PD_montura = A_mm + D_mm
diferencia_PD = |PD_montura − IPD_estimada|
diferencia_puente = |D_mm − puente_nasal_estimado|</div>
  <table>
    <tr><th>Diferencia PD</th><th>Puntos</th><th>Diferencia puente</th><th>Puntos</th></tr>
    <tr><td>≤ 4 mm</td><td>20</td><td>≤ 1 mm</td><td>10</td></tr>
    <tr><td>≤ 7 mm</td><td>15</td><td>≤ 2 mm</td><td>7</td></tr>
    <tr><td>≤ 10 mm</td><td>8</td><td>≤ 3 mm</td><td>4</td></tr>
    <tr><td>&gt; 10 mm</td><td>0</td><td>&gt; 3 mm</td><td>0</td></tr>
  </table>

  <div class="no-break">
  <h3>6.4 Veredicto y desempate</h3>
  <div class="formula">score = proporción + contraste + PD + puente + cejas
compatible si score ≥ 80
parcial si 60 ≤ score &lt; 80
incompatible si score &lt; 60</div>
  <p>Si el veredicto sería “compatible” pero la diferencia de puente supera 3 mm o la de PD supera 10 mm, se degrada a “parcial”. Los empates se ordenan por menor desviación geométrica acumulada:</p>
  <div class="formula">desempate = |ancho_montura − ancho_rostro| + |PD_montura − IPD| + |D − puente_nasal|</div>
  <p>Finalmente, el frontend limita el catálogo a las 22 monturas canónicas con GLB y, en la vista previa, solo ofrece las que alcanzan 70 % o más.</p>
  </div>
</section>

<section>
  <h2>7. Compatibilidad de lentes</h2>
  <p>No es una lista genérica: cada tipo de lente se evalúa contra la geometría de la montura y el score del rostro. Solo se muestran los tipos que la montura declara ofrecer.</p>
  <table>
    <tr><th>Tipo</th><th>Regla</th><th>Efecto</th></tr>
    <tr><td>Monofocal</td><td>Se adapta a cualquier geometría</td><td>Compatible</td></tr>
    <tr><td>Blue-cut</td><td>Sin exigencia geométrica</td><td>Compatible</td></tr>
    <tr><td>Progresivo</td><td>Requiere altura B ≥ 28 mm; ideal ≥ 30 mm</td><td>B &lt; 28 incompatible (−45); 28–29.9 parcial (−12)</td></tr>
    <tr><td>Bifocal</td><td>Requiere B ≥ 26 mm</td><td>B &lt; 26 incompatible (−40)</td></tr>
    <tr><td>Fotocromático en rimless</td><td>Exige perforado especial</td><td>Parcial (−12)</td></tr>
    <tr><td>Polarizado en rimless</td><td>Fijación delicada</td><td>Parcial (−10)</td></tr>
    <tr><td>Polarizado</td><td>Uso solar/conducción</td><td>Compatible</td></tr>
  </table>
  <div class="formula">probabilidad_lente = max(5, min(99, score_rostro − penalización))</div>
  <p>El informe agrega estas probabilidades por tipo de lente y muestra la media de las monturas recomendadas.</p>
</section>

<section>
  <h2>8. Contenido y cálculos del informe</h2>
  <h3>8.1 Secciones del documento</h3>
  <table class="compact">
    <tr><th>Sección</th><th>Contenido</th><th>Origen del dato</th></tr>
    <tr><td>Portada y membrete</td><td>Logo, folio, fecha, título y resumen</td><td>Generado en cliente</td></tr>
    <tr><td>Registro visual</td><td>Foto original y dos montajes 3D de las mejores monturas</td><td>Foto del usuario + GLB + pose facial</td></tr>
    <tr><td>1. Análisis morfométrico</td><td>Forma detectada/confirmada, simetría, IPD, ancho temporal, puente, largo/ancho, cejas y corrección</td><td>MediaPipe + reglas + corrección del óptico</td></tr>
    <tr><td>2. Composición y tipo de rostro</td><td>Lectura de los tres ratios y su implicación estética</td><td><code>ratioInsights()</code></td></tr>
    <tr><td>3. Monturas mejor valoradas</td><td>Top 10 con foto, forma, material, color, score y veredicto</td><td><code>/recommend</code> + catálogo canónico</td></tr>
    <tr><td>4. Compatibilidad por tipo</td><td>Barras de forma, material, color y lente</td><td>Media de scores/probabilidades</td></tr>
    <tr><td>5. Observaciones</td><td>Advertencias y aviso legal</td><td>Métricas + texto fijo</td></tr>
    <tr><td>Informe de ajuste</td><td>Montura evaluada, score, veredicto, centrado PD/IPD y motivos</td><td>Segundo escaneo + <code>fitAssessment()</code></td></tr>
  </table>

  <div class="no-break">
  <h3>8.2 Cálculo de los porcentajes por atributo</h3>
  <p>Para cada atributo (forma, material, color) se agrupan las recomendaciones que comparten el valor y se calcula la media de sus scores:</p>
  <div class="formula">porcentaje_atributo = round( Σ score_monturas_del_atributo / n_monturas )</div>
  <p>No es una probabilidad estadística: es un <b>índice medio de compatibilidad</b> del atributo; para lentes se usa la media de probabilidades.</p>
  </div>

  <h3>8.3 Selección de monturas del informe</h3>
  <ol>
    <li>Se ordenan las recomendaciones por score descendente.</li>
    <li>Se descartan las que no están en el catálogo canónico o no tienen GLB.</li>
    <li>Se eliminan ids repetidos.</li>
    <li>Las dos fotos de montaje priorizan <b>formas distintas</b>; si no hay suficientes, se completa por score.</li>
    <li>La galería de producto muestra las 10 mejores con su foto real.</li>
  </ol>

  <h3>8.4 Montajes 3D del informe</h3>
  <p>Los montajes se generan en el cliente con el GLB real, la malla facial y la matriz de la foto. Se conserva el pitch/roll, se anula el yaw para que los lentes miren al frente y se recortan las patillas sobre las mejillas. Si el GLB no carga, la montura no se incluye: no se dibuja un sustituto.</p>

  <h3>8.5 Informe de ajuste</h3>
  <div class="formula">centrado = |(A + D) − IPD|
centrado: ≤ 4 mm · aceptable: ≤ 8 mm · descentrado: &gt; 8 mm
ajuste_global = score − 8 si descentrado; − 3 si aceptable; − 0 si centrado</div>
  <p>El informe de ajuste mide la montura que el cliente se probó; usa las métricas del segundo escaneo y el frame del paso 4, no se compara con el primer escaneo.</p>
</section>

<section>
  <h2>9. Catálogo, GLB y previews</h2>
  <p>El catálogo canónico contiene <b>22 monturas, una por cada GLB</b>. El backend conserva 64 referencias históricas, pero el frontend filtra y descarta cualquier montura sin modelo 3D.</p>
  <table class="compact">
    <tr><th>Dato</th><th>Origen</th><th>Uso</th></tr>
    <tr><td>Nombre, forma, material, color, A/B/D, ancho total, lentes</td><td><code>frames_seed.json</code> / MongoDB</td><td>Ficha y scoring</td></tr>
    <tr><td>Modelo 3D</td><td><code>public/glasses/models/*.glb</code></td><td>Probador, informe, previews</td></tr>
    <tr><td>Rotación, escala, materiales, contornos de lente</td><td><code>manifest.json</code></td><td>Normalización y encaje</td></tr>
    <tr><td>Preview 3/4</td><td>Render del GLB real</td><td>Catálogo, paso 4 e informe</td></tr>
    <tr><td>Atribución y licencia</td><td><code>LICENSES.md</code> y manifest</td><td>Página <code>/creditos-3d</code></td></tr>
  </table>
  <p>Los GLB se han limpiado para que aporten solo el marco. El lente se genera en la app con dos mallas y se controla con color, intensidad y opacidad. Los contornos de lente se extrajeron de la abertura real de 19 modelos; los 3 restantes usan una silueta de respaldo.</p>
  <div class="callout warn">
    <b>Licencias.</b> Hay 22 modelos integrados; 16 siguen con atribución pendiente. Antes de uso comercial masivo debe completarse autor, fuente y licencia en el manifest y en <code>LICENSES.md</code>.
  </div>
</section>

<section>
  <h2>10. Privacidad y Ley 1581</h2>
  <ul>
    <li><b>Consentimiento explícito</b> antes de procesar la imagen, con finalidad y naturaleza del dato sensible.</li>
    <li><b>No almacenamiento:</b> <code>STORE_PHOTOS=false</code>; la foto se procesa para el análisis y no se conserva en el servidor.</li>
    <li><b>Borrado:</b> el endpoint <code>DELETE /analyze/photo</code> elimina la copia temporal; el botón de reinicio borra las fotos y el estado local.</li>
    <li><b>Registro local:</b> el JSON de evidencia se genera en el navegador y solo se descarga si el usuario lo pide.</li>
    <li><b>Sin telemetría de MediaPipe:</b> el cliente bloquea el envío a <code>odml.pa.googleapis.com</code>.</li>
    <li><b>Datos mínimos:</b> no se piden datos identificativos para el análisis; el login es opcional y separado.</li>
  </ul>

  <h3>10.1 Acceso y sesión</h3>
  <ul>
    <li><b>Uso en tienda:</b> la app está pensada para operar en la óptica; el propietario decide si comparte el enlace o exige login para su uso.</li>
    <li><b>Emisión del token:</b> <code>POST /auth/login</code> valida usuario y contraseña (PBKDF2-SHA256 en Mongo) y devuelve un token opaco de 32 bytes con caducidad de 12 h (<code>AUTH_TOKEN_TTL_HOURS</code>).</li>
    <li><b>Persistencia:</b> el backend guarda solo el hash SHA-256 del token en la colección <code>sessions</code>; si Mongo no responde, usa un almacén en memoria.</li>
    <li><b>Cliente:</b> el frontend conserva el token en <code>sessionStorage</code> y lo envía como <code>Bearer</code>; <code>/auth/me</code> valida la sesión y <code>/auth/logout</code> la revoca. Hoy el login no bloquea el escáner.</li>
  </ul>
</section>

<section>
  <h2>11. Versiones, licencias y auditoría</h2>
  <table class="compact">
    <tr><th>Elemento</th><th>Versión / estado</th></tr>
    <tr><td>Frontend</td><td>Vite 8, React 19, React Router 7.18.7, Three.js 0.186</td></tr>
    <tr><td>MediaPipe Tasks-Vision (frontend)</td><td>1.0.1</td></tr>
    <tr><td>Backend</td><td>FastAPI 0.162, MediaPipe 0.10.21, scikit-learn 1.9.1, MongoDB Motor 3.7.1</td></tr>
    <tr><td>Protobuf</td><td>4.25.9 · riesgo aceptado <code>PYSEC-2026-1805</code> por requisito de MediaPipe &lt;5</td></tr>
    <tr><td>Catálogo</td><td>22 monturas canónicas / 7 formas / 22 GLB</td></tr>
    <tr><td>Tests frontend</td><td>137 unitarios, 14 E2E, build, pose, alignment, GLB y PWA OK</td></tr>
    <tr><td>Tests backend</td><td>65/65, Ruff 0, mypy 0, bandit 0</td></tr>
  </table>
  <div class="callout warn">
    <b>Hallazgo corregido.</b> El pin anterior <code>mediapipe==0.10.14</code> ya no existe en PyPI y rompía el build de Docker. Se actualizó a 0.10.21, verificado en un entorno limpio de Python 3.11 con los 65 tests. La migración a la API de Tasks permitirá subir protobuf a 5.29.6 y cerrar el riesgo residual.
  </div>
</section>

<section>
  <h2>12. Limitaciones y recomendaciones</h2>
  <h3>Limitaciones</h3>
  <ul>
    <li>Las medidas son estimaciones 2D; la IPD y el ancho temporal dependen de la escala y la pose.</li>
    <li>La clasificación de forma facial es provisional y debe validarse con ground truth de ópticos.</li>
    <li>El modelo ML no está desplegado: su validación no supera el baseline.</li>
    <li>La calidad del montaje 3D depende de la iluminación, la oclusión y el ángulo del rostro.</li>
    <li>16 GLB tienen atribución pendiente antes de un uso comercial masivo.</li>
  </ul>
  <div class="no-break">
  <h3>Recomendaciones</h3>
  <ol>
    <li>Recolectar al menos 60 casos reales con forma validada por optómetra.</li>
    <li>Recalibrar el scoring con feedback real (n ≥ 30) y revisar umbrales.</li>
    <li>Migrar el backend a MediaPipe Tasks API y actualizar protobuf.</li>
    <li>Completar licencias y atribuciones de los 22 GLB.</li>
    <li>Validar cámara en vivo y escala en iOS Safari y Android reales.</li>
    <li>Definir con la óptica si el enlace es público o si el login pasa a ser obligatorio.</li>
  </ol>
  </div>
</section>

<section>
  <h2>Anexo A. Endpoints y contratos</h2>
  <table>
    <tr><th>Endpoint</th><th>Función</th><th>Datos</th></tr>
    <tr><td><code>GET /health</code></td><td>Estado del servicio</td><td>status, version, db</td></tr>
    <tr><td><code>POST /analyze</code></td><td>Análisis facial</td><td>multipart photo → métricas</td></tr>
    <tr><td><code>POST /recommend</code></td><td>Recomendación</td><td>métricas + frame_ids → score/veredicto/motivos</td></tr>
    <tr><td><code>GET /frames</code></td><td>Catálogo</td><td>lista de monturas</td></tr>
    <tr><td><code>POST /feedback</code></td><td>Feedback del piloto</td><td>valoración, forma real, marco</td></tr>
    <tr><td><code>DELETE /analyze/photo</code></td><td>Borrado de foto temporal</td><td>—</td></tr>
    <tr><td><code>POST /auth/login</code></td><td>Login opcional</td><td>usuario/contraseña → token de 12 h</td></tr>
    <tr><td><code>GET /auth/me</code></td><td>Validar sesión</td><td><code>Bearer</code> → usuario y rol</td></tr>
    <tr><td><code>POST /auth/logout</code></td><td>Cerrar sesión</td><td><code>Bearer</code> → revoca el token</td></tr>
  </table>
  <p>Los contratos HTTP de análisis, recomendación, catálogo y feedback están congelados. Cualquier cambio exige versionado.</p>

  <h2>Anexo B. Glosario</h2>
  <table>
    <tr><th>Término</th><th>Significado</th></tr>
    <tr><td>IPD / PD</td><td>Distancia interpupilar; base para escalar la montura y el centrado óptico.</td></tr>
    <tr><td>A / B / D</td><td>Ancho de lente, altura de lente y puente de la montura (mm).</td></tr>
    <tr><td>Score</td><td>Índice de compatibilidad de 0 a 100 del motor experto.</td></tr>
    <tr><td>Veredicto</td><td>Compatible (≥80), parcial (60–79) o incompatible (&lt;60).</td></tr>
    <tr><td>Contraste</td><td>Relación estética entre la forma del rostro y la forma de la montura.</td></tr>
    <tr><td>Morfometría</td><td>Medición de proporciones y distancias faciales.</td></tr>
    <tr><td>GLB</td><td>Formato binario de glTF con geometría, materiales y jerarquía 3D.</td></tr>
  </table>
  <h2 style="margin-top:22px">Control del documento</h2>
  <table class="compact">
    <tr><th>Campo</th><th>Detalle</th></tr>
    <tr><td>Versión</td><td>1.0</td></tr>
    <tr><td>Fecha de emisión</td><td>8 de diciembre de 2026</td></tr>
    <tr><td>Elaboración</td><td>Equipo técnico Glassescanner 3D</td></tr>
    <tr><td>Revisión</td><td>Dirección de Grupo Prisma Visión</td></tr>
    <tr><td>Distribución</td><td>Cliente y equipo de producto; uso interno</td></tr>
    <tr><td>Próxima revisión</td><td>Al cambiar el motor de análisis, el scoring o el catálogo de monturas</td></tr>
    <tr><td>Base documental</td><td>Código y configuración del producto al 8 de diciembre de 2026; las cifras y fórmulas corresponden a la versión desplegada en esa fecha</td></tr>
  </table>
  <p class="muted">Fin del documento · Informe técnico de fuentes, cálculos y datos del escáner facial · Glassescanner 3D</p>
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
  footerTemplate: `<div style="font-size:7px;color:#94a3b8;width:100%;padding:0 16mm;display:flex;justify-content:space-between;"><span>Informe técnico de fuentes, cálculos y datos · 2026-12-08</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
  margin: { top: "22mm", bottom: "20mm", left: "16mm", right: "16mm" },
});
await browser.close();
console.log("PDF generado");
