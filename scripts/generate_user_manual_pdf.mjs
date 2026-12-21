import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fsgRoot = path.resolve(__dirname, "..");
const outPdf = path.join(fsgRoot, "public/manual-grupo-prisma-vision.pdf");

const toDataUri = (filePath, mime) => {
  if (!fs.existsSync(filePath)) return "";
  return `data:${mime};base64,${fs.readFileSync(filePath).toString("base64")}`;
};

const logoUri = toDataUri(path.join(fsgRoot, "src/assets/logoblack.png"), "image/png");

const html = String.raw`<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<title>Manual de Usuario · Grupo Prisma Visión</title>
<style>
  @page {
    size: A4;
    margin: 9mm 12mm 10mm;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #1e293b;
    font-family: "Segoe UI", Arial, sans-serif;
    font-size: 8.3pt;
    line-height: 1.33;
  }
  .letterhead {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 7px;
    margin-bottom: 10px;
    border-bottom: 3px solid #0b2a3d;
  }
  .letterhead-brand {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  .letterhead-brand img {
    height: 46px;
    width: auto;
    object-fit: contain;
  }
  .letterhead-brand h1 {
    margin: 0;
    font-size: 16pt;
    color: #0b2a3d;
    letter-spacing: 0.3px;
    line-height: 1.15;
  }
  .letterhead-brand p {
    margin: 2px 0 0;
    font-size: 8.8pt;
    color: #0f6f9c;
    font-weight: 600;
  }
  .letterhead-meta {
    text-align: right;
    font-size: 8pt;
    color: #475569;
    line-height: 1.45;
  }
  .intro-box {
    background: #f0f9ff;
    border: 1px solid #bae6fd;
    border-left: 4px solid #0f6f9c;
    border-radius: 6px;
    padding: 9px 12px;
    margin-bottom: 12px;
    font-size: 9pt;
  }
  h2 {
    margin: 10px 0 5px;
    font-size: 11.4pt;
    color: #0b2a3d;
    padding-bottom: 3px;
    border-bottom: 1.8px solid #0f6f9c;
    page-break-after: avoid;
  }
  h3 {
    margin: 8px 0 4px;
    font-size: 9.8pt;
    color: #0f4c6e;
    page-break-after: avoid;
  }
  p { margin: 0 0 6px; }
  ul { margin: 0 0 6px; padding-left: 16px; }
  li { margin-bottom: 2px; }
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 4px 0 8px;
    font-size: 8pt;
    page-break-inside: avoid;
  }
  th, td {
    border: 1px solid #cbd5e1;
    padding: 3.8px 6.5px;
    text-align: left;
    vertical-align: top;
  }
  th {
    background: #0b2a3d;
    color: #ffffff;
    font-weight: 600;
  }
  tr:nth-child(even) td { background: #f8fafc; }
  .btn-pill {
    display: inline-block;
    padding: 1px 6px;
    border-radius: 999px;
    background: #e2e8f0;
    color: #0f172a;
    font-weight: 700;
    font-size: 7.9pt;
    white-space: nowrap;
  }
  .btn-pill.primary {
    background: #0b2a3d;
    color: #ffffff;
  }
  .step-card {
    border: 1px solid #cbd5e1;
    border-left: 4px solid #0b2a3d;
    border-radius: 6px;
    padding: 6px 10px;
    margin-bottom: 6px;
    background: #ffffff;
    page-break-inside: avoid;
  }
  .step-head {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 4px;
  }
  .step-num {
    display: inline-grid;
    place-items: center;
    width: 20px;
    height: 20px;
    border-radius: 999px;
    background: #0f6f9c;
    color: #ffffff;
    font-size: 8pt;
    font-weight: 700;
    flex-shrink: 0;
  }
  .step-title {
    font-weight: 700;
    font-size: 9.6pt;
    color: #0b2a3d;
  }
  .two-col {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 4px;
  }
  .mini-card {
    border: 1px solid #cbd5e1;
    border-radius: 6px;
    padding: 7px 10px;
    background: #f8fafc;
    page-break-inside: avoid;
  }
  .mini-card h4 {
    margin: 0 0 4px;
    color: #0b2a3d;
    font-size: 9pt;
  }
  .note-box {
    margin-top: 7px;
    padding: 7px 11px;
    border: 1.5px solid #0b2a3d;
    border-left: 5px solid #15803d;
    border-radius: 6px;
    background: #f0fdf4;
    font-size: 8.3pt;
    page-break-inside: avoid;
  }
  .page-break { page-break-before: always; }
  .running-footer {
    margin-top: 8px;
    padding-top: 5px;
    border-top: 1px solid #cbd5e1;
    font-size: 7.7pt;
    color: #64748b;
    display: flex;
    justify-content: space-between;
  }
</style>
</head>
<body>

<header class="letterhead">
  <div class="letterhead-brand">
    ${logoUri ? `<img src="${logoUri}" alt="Grupo Prisma Visión" />` : ""}
    <div>
      <h1>Óptica Grupo Prisma Visión</h1>
      <p>Manual Oficial de Usuario · Escáner Facial y Probador Virtual 3D</p>
    </div>
  </div>
  <div class="letterhead-meta">
    <strong>Documento:</strong> Manual de Uso v1.1<br/>
    <strong>Fecha:</strong> 21 de diciembre de 2026<br/>
    <strong>Plataforma:</strong> Escáner Facial (Web / Móvil)
  </div>
</header>

<div class="intro-box">
  Bienvenido a la guía oficial de uso de <strong>Glassescanner · Grupo Prisma Visión</strong>. Esta aplicación analiza las proporciones faciales mediante inteligencia artificial, recomienda las monturas más compatibles del inventario comercial real (<strong>1 321 modelos 3D</strong>) y permite probar monturas, colores y tipos de lente en tiempo real sobre fotografía o cámara en vivo.
</div>

<h2>1. Barra Superior de Navegación (Disponible en Toda la App)</h2>
<table>
  <thead>
    <tr>
      <th style="width:24%">Botón / Control</th>
      <th style="width:76%">Función Principal</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><span class="btn-pill">Logo / Título</span></td>
      <td>Regresa en cualquier momento a la pantalla principal del <strong>Escáner Facial</strong> (galería secuencial de 6 pasos).</td>
    </tr>
    <tr>
      <td><span class="btn-pill">Catálogo</span></td>
      <td>Abre las <strong>1 321 monturas comerciales</strong> con filtros por línea, forma, material, color, talla y la pestaña separada <strong>Demo (23)</strong>.</td>
    </tr>
    <tr>
      <td><span class="btn-pill">Información</span></td>
      <td>Muestra la presentación institucional del servicio y cómo funciona la asesoría óptica asistida.</td>
    </tr>
    <tr>
      <td><span class="btn-pill">Acceso / Sesión</span></td>
      <td>Inicio de sesión opcional para personal autorizado de la óptica (el escáner público no exige registro).</td>
    </tr>
    <tr>
      <td><span class="btn-pill primary">Normal</span> / <span class="btn-pill">Light</span></td>
      <td>Selector de rendimiento según velocidad de Internet: <strong>Normal</strong> usa máxima calidad 3D y texturas; <strong>Light</strong> reduce resolución y consumo de datos para conexiones lentas.</td>
    </tr>
    <tr>
      <td><span class="btn-pill">?</span> (Tutorial)</td>
      <td>Activa el <strong>tutorial interactivo tipo spotlight</strong>: oscurece la pantalla y resalta con un aro luminoso cada botón y sección real visible (barra superior, Pasos 1–2, todas las secciones del informe en Paso 3 y todos los controles de Pasos 4, 5 y 6). Navegue con <em>← Anterior</em>, <em>Siguiente →</em>, <em>Finalizar ✓</em> o teclado (<em>← / → / Esc</em>).</td>
    </tr>
    <tr>
      <td><span class="btn-pill"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" style="vertical-align:-1px"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> Manual</span></td>
      <td>Descarga directamente este <strong>Manual Oficial en PDF</strong> membreteado con el logo de Grupo Prisma Visión.</td>
    </tr>
    <tr>
      <td><span class="btn-pill">☀ / ☾</span> (Tema)</td>
      <td>Alterna entre <strong>Vista Diurna</strong> (clara) y <strong>Vista Nocturna</strong> (oscura) según la iluminación del local o preferencia del cliente.</td>
    </tr>
    <tr>
      <td><span class="btn-pill">↺ Reiniciar prueba</span></td>
      <td>Visible en la cabecera derecha de <strong>cada card activa (Pasos 1 a 6)</strong>. Borra la foto temporal de sesión y reinicia el flujo al Paso 1.</td>
    </tr>
  </tbody>
</table>

<h2>2. Guía Paso a Paso del Escáner Facial (6 Cards Secuenciales)</h2>

<div class="step-card">
  <div class="step-head"><span class="step-num">1</span><span class="step-title">Consentimiento Informado (Ley 1581 / 2012)</span></div>
  <ul>
    <li>Marque la casilla de aceptación del tratamiento orientativo de la imagen (ninguna foto se almacena en el servidor).</li>
    <li><span class="btn-pill primary">Acepto y continuar</span> desbloquea el Paso 2 para iniciar el escaneo facial.</li>
    <li><span class="btn-pill">Probar monturas sin escanear</span> lleva directamente al <strong>Probador 3D independiente</strong> (Paso 6) sin análisis facial.</li>
  </ul>
</div>

<div class="step-card">
  <div class="step-head"><span class="step-num">2</span><span class="step-title">Cámara y Foto (Sin Monturas)</span></div>
  <ul>
    <li><span class="btn-pill">Ver instrucciones ▾</span> (junto a <em>Reiniciar prueba</em>) despliega u oculta los 5 consejos de luz, distancia y encuadre.</li>
    <li><span class="btn-pill primary">Activar cámara</span> enciende la cámara frontal; al activarse se deshabilita y aparece <span class="btn-pill primary">Capturar rostro</span> en la misma barra superior.</li>
    <li><span class="btn-pill">Subir foto</span> permite elegir una imagen JPG, PNG o WebP del dispositivo. Al capturar o subir, avanza automáticamente al Paso 3.</li>
  </ul>
</div>

<div class="step-card">
  <div class="step-head"><span class="step-num">3</span><span class="step-title">Informe del Escaneo (Morfometría, Montajes y Compatibilidad)</span></div>
  <ul>
    <li><strong>Encabezado y Registro visual:</strong> membrete oficial con folio único (<code>GPV-…</code>), fecha/hora, fotografía original y <strong>2 montajes 3D automáticos</strong> con color real (o botón <em>Reintentar montajes</em> si falla la red).</li>
    <li><strong>4 KPIs y Secciones 1–2:</strong> tipo de rostro, simetría, mejor forma/ajuste y mejor lente; <em>Análisis morfométrico facial</em> (IPD, ancho temporal, puente nasal, largo/ancho, cejas) con selector <strong>Corregir forma</strong>; y <em>Composición y tipo de rostro</em>.</li>
    <li><strong>Secciones 3–5 y pie:</strong> <em>Monturas mejor valoradas</em> (top 10) o <em>Montura evaluada</em> (prueba física); gráficos de compatibilidad por <strong>forma, material, color y tipo de lente</strong>; <em>Observaciones del análisis</em> (si aplica) y aviso orientativo con firma del asesor.</li>
    <li><span class="btn-pill primary">⬇ Descargar PDF</span> abre impresión para guardar el informe membreteado; <span class="btn-pill primary">Ver monturas →</span> avanza al Paso 4.</li>
  </ul>
</div>

<div class="page-break"></div>

<header class="letterhead">
  <div class="letterhead-brand">
    ${logoUri ? `<img src="${logoUri}" alt="Grupo Prisma Visión" />` : ""}
    <div>
      <h1>Óptica Grupo Prisma Visión</h1>
      <p>Manual Oficial de Usuario · Controles 3D, Catálogo y Recomendaciones</p>
    </div>
  </div>
  <div class="letterhead-meta">
    <strong>Página:</strong> 2 de 2<br/>
    <strong>Documento:</strong> Manual de Uso v1.1<br/>
    <strong>Plataforma:</strong> Escáner Facial
  </div>
</header>

<div class="step-card">
  <div class="step-head"><span class="step-num">4</span><span class="step-title">Monturas Recomendadas y Montaje Virtual 3D</span></div>
  <ul>
    <li><span class="btn-pill primary">Probar con montura</span> fija la referencia elegida y abre el Paso 5 (prueba física); <span class="btn-pill">← Volver</span> regresa al informe del Paso 3.</li>
    <li><span class="btn-pill">⬇ Guardar montaje ▾</span> descarga el montaje actual como <strong>📷 Fotografía (JPG)</strong> en alta resolución o como <strong>📄 PDF directo</strong> membreteado sin ventanas emergentes.</li>
    <li><strong>Visor, tira rápida y ficha:</strong> clic en la imagen para zoom; tira de monturas compatibles (≥ 70 %); ficha técnica (A/B/D) con botones de lentes para probar el tinte; y herramientas <span class="btn-pill">Probador</span>, <span class="btn-pill">◐ Comparar original</span>, <span class="btn-pill">🔍 Detalle</span>, <span class="btn-pill">⬇ Guardar HD</span> y <span class="btn-pill">🧾 Evidencia</span>.</li>
    <li><span class="btn-pill primary">✅ Me la probé · Escanear con montura</span> pasa al Paso 5; debajo, la cuadrícula de recomendaciones permite ver las 12 mejores o toda la lista compatible y registrar en piloto.</li>
  </ul>
</div>

<div class="step-card">
  <div class="step-head"><span class="step-num">5</span><span class="step-title">Prueba Física (Escaneo con Montura Puesta)</span></div>
  <ul>
    <li>En la barra superior compacta puede usar <span class="btn-pill primary">⚡ Escanear con foto actual</span>, <span class="btn-pill">Cambiar montura</span> (vuelve al Paso 4) o <span class="btn-pill">Abrir probador 3D</span> (Paso 6).</li>
    <li>Con la cámara encendida (o subiendo foto) con la montura puesta, se genera el <strong>Informe de Ajuste Biométrico</strong> (centrado pupilar PD/IPD, ajuste global % y razones del motor) con acceso directo <span class="btn-pill primary">Abrir probador 3D →</span>.</li>
  </ul>
</div>

<div class="step-card">
  <div class="step-head"><span class="step-num">6</span><span class="step-title">Probador 3D Independiente (Cámara o Foto)</span></div>
  <ul>
    <li>Barra superior sin scroll: <span class="btn-pill">📷 Cámara en vivo</span>, <span class="btn-pill primary">🎥 Activar cámara</span>, <span class="btn-pill primary">📸 Capturar y probar en foto</span>, <span class="btn-pill">⏹ Detener</span> y <span class="btn-pill">🖼️ Foto o captura</span>.</li>
    <li>Incluye indicador de seguimiento facial, selector de <strong>Montura</strong> del catálogo, selector de <strong>Modelo 3D (GLB)</strong> agrupado por forma, casilla <em>Mostrar montura</em> y ficha técnica con lentes compatibles. En modo foto añade <em>Cambiar foto</em>, <em>Comparar original</em>, <em>Detalle</em>, <em>Guardar HD</em> y <em>Evidencia</em>.</li>
  </ul>
</div>

<h2>3. Controles Flotantes en Tiempo Real (HUD Izquierdo · Pasos 4, 5 y 6)</h2>
<p>En la parte izquierda a altura media del área de montaje o cámara se muestra una barra vertical compacta que despliega paneles sin hacer scroll ni cubrir el rostro:</p>
<table>
  <thead>
    <tr>
      <th style="width:20%">Botón HUD</th>
      <th style="width:80%">Opciones Disponibles y Uso</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><span class="btn-pill">Montura</span></td>
      <td>Separación clara entre <strong>«Colores del catálogo»</strong> (variaciones reales de cada referencia) y paleta libre de tonos adicionales.</td>
    </tr>
    <tr>
      <td><span class="btn-pill">Lente</span></td>
      <td>Permite elegir tipo de lente (<em>Claro, Blue-cut, Fotocromático, Polarizado, Sol</em>), color, intensidad y transparencia en vivo.</td>
    </tr>
    <tr>
      <td><span class="btn-pill">Ajuste</span></td>
      <td>Calibración fina de escala, posición horizontal/vertical, rotación, inclinación y giro lateral, más botón para restablecer valores.</td>
    </tr>
    <tr>
      <td><span class="btn-pill">3D ON / OFF</span></td>
      <td>Disponible en el Paso 5 para ocultar o mostrar temporalmente la superposición 3D sobre la cámara en vivo.</td>
    </tr>
  </tbody>
</table>

<h2>4. Catálogo Digital y Recomendaciones Operativas</h2>
<div class="two-col">
  <div class="mini-card">
    <h4>Exploración en /catalogo</h4>
    <ul>
      <li>Busque por referencia, nombre o colección.</li>
      <li>Filtre por forma (<em>cat-eye, rectangular, cuadrado, redondo, aviador, hexagonal, wayfarer</em>), material, color y talla.</li>
      <li>Abra cualquier tarjeta para girar la montura en <strong>3D interactivo 360°</strong> y probar colores/lentes.</li>
      <li>La pestaña <strong>Demo (23)</strong> mantiene separadas las monturas demostrativas iniciales.</li>
    </ul>
  </div>
  <div class="mini-card">
    <h4>Buenas Prácticas en la Óptica</h4>
    <ul>
      <li>Use iluminación frontal uniforme y fondo despejado para máxima precisión biométrica.</li>
      <li>En iPhone utilice <strong>Safari</strong> sobre conexión HTTPS y autorice el permiso de cámara.</li>
      <li>Si el servidor gratuito en Render estuvo inactivo más de 15 min, espere unos segundos al indicador <em>«Servidor listo»</em> en la esquina inferior derecha.</li>
      <li>En redes móviles o lentas active el botón <strong>Light</strong> en la barra superior.</li>
    </ul>
  </div>
</div>

<div class="note-box">
  <strong>Privacidad y Soporte Post-Entrega:</strong> Todas las fotografías se procesan de forma temporal y <strong>no se almacenan en el servidor</strong> (cumplimiento Ley 1581/2012). Todo error o ajuste reportado sobre modelos 3D o funcionamiento de la aplicación a partir del <strong>lunes 21 de diciembre de 2026</strong> será atendido en un plazo máximo de <strong>24 horas desde el reporte vía WhatsApp</strong>.
</div>

<footer class="running-footer">
  <span>Óptica Grupo Prisma Visión · Manual Oficial de Usuario (v1.1)</span>
  <span>21 de diciembre de 2026</span>
</footer>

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
    margin: { top: "9mm", right: "11mm", bottom: "10mm", left: "11mm" },
  });
  const kb = Math.round(fs.statSync(outPdf).size / 1024);
  console.log(`Manual PDF generado: ${outPdf} (${kb} KB)`);
} finally {
  await browser.close();
}
