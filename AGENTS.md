# AGENTS.md — GPV / Glassescanner

> Este archivo define **cómo se trabaja** y **qué es el producto**: límites,
> proceso de refactor, verificación, estado, deuda, riesgos, contexto funcional
> (§8) y el handoff de modelado 3D (§7). La auditoría por fases está en
> [`../AUDITORIA.md`](../AUDITORIA.md).

## 1. Repositorios y límites

| Ruta | Rol | Stack |
|---|---|---|
| `.` (este repo) | Frontend / PWA | Vite 8, React 19, React Router, MediaPipe Tasks-Vision, Three.js |
| `../Glassescanner-backend/` | API | FastAPI, MediaPipe Python, scikit-learn (RF+SVM), MongoDB Motor |
| `../piloto-rostros/` | Ground truth y lotes | CSV, HTML anotador, JSON de métricas |
| `../scripts/` | Herramientas de datos | Python stdlib + joblib |

Reglas de frontera:

- El front no importa código del backend ni viceversa; solo comparten contratos HTTP.
- Los contratos de `POST /analyze`, `POST /recommend`, `GET /frames`,
  `POST /feedback` y CRUD de marcos están congelados. Cambiarlos exige versionar.
- Las fotos no se almacenan (`STORE_PHOTOS=false`). Cualquier cambio debe conservar
  consentimiento Ley 1581 y borrado (`DELETE /analyze/photo`).
- El registro del escaneo es local (pantalla; los botones de descarga JSON se retiraron el 2026-12-21). No añadir
  endpoint ni persistencia de métricas sin consentimiento y contrato nuevo.

## 2. Proceso de refactorización

### 2.1 Principios

1. **Un cambio, una responsabilidad.** No mezclar refactor estructural con cambios
   de comportamiento o de copy.
2. **Extraer por capas, no por tamaño:**
   - lógica pura y testeable → `src/lib/`
   - estado/efectos de navegador (cámara, MediaPipe, WebGL, descargas) → `src/hooks/`
   - UI presentacional → `src/components/scanner/`
   - `Scanner.jsx` queda como orquestador (estado de flujo y composición).
3. **Sin duplicar constantes visuales.** Colores de armazón y familias de tinte
   viven en `src/components/tryon/frameStyle.js`; la paleta, los presets y la
   mezcla del lente viven en `src/components/tryon/lensStyle.js`.
4. **Carga diferida obligatoria** de todo lo pesado: `Three.js`/`Frame3D` se
   importa con `src/components/tryon/arLoader.js`; nunca estático desde `Scanner`.
5. **Los assets 3D no se tocan sin licencia.** Todo GLB nuevo exige entrada en
   `public/glasses/manifest.json`, atribución en `LICENSES.md` y página
   `/creditos-3d`.
6. **El flujo principal manda:** foto/cámara → análisis de simetría y rasgos →
   recomendación del motor experto → montura seleccionable en la misma vista del
   probador. Cualquier cambio de UI debe conservar ese recorrido sin pasos
   manuales extra.

### 2.2 Mapa de módulos del front

```text
src/
├── pages/Scanner.jsx              # home funcional: captura + asistente de 3 pasos + probador (4.ª card)
├── pages/Landing.jsx              # landing informativa en /informacion (enlazada desde el navbar)
├── hooks/
│   ├── useLiveCameraTryOn.js      # getUserMedia + MediaPipe VIDEO + try-on 3D GLB en vivo
│   ├── usePhotoTryOn.js           # MediaPipe IMAGE + GLB 3D en foto + descarga HD
│   ├── useReportTryOn.js          # montajes del informe (carga/error, respuestas obsoletas)
│   └── useConnectionQuality.js    # red lenta + preferencia manual + data-connection
├── lib/
│   ├── api.js                     # cliente HTTP (timeouts, reintentos GET, caché de catálogo, wakeBackend)
│   ├── compatibility.js           # % por forma/material/color/lente + centrado + ajuste
│   ├── connection.js              # detección pura de red lenta/ahorro de datos + override manual
│   ├── faceLabels.js              # formas y etiquetas faciales (fuente única)
│   ├── faceLandmarker.js          # landmarker IMAGE compartido (GPU → CPU)
│   ├── frameAdjust.js             # límites + conversión del ajuste manual de la montura
│   ├── frameRanking.js            # ranking + diversidad por forma del informe
│   ├── imageUtils.js              # brillo y normalización de fotos
│   ├── lensCompatibility.js       # reglas lente ↔ montura ↔ rostro
│   ├── lightweightPreference.js   # preferencia manual de modo ligero (localStorage + memoria)
│   ├── mediapipeConfig.js         # versión/WASM/modelo de MediaPipe (fuente única)
│   ├── mediapipeTelemetry.js      # corta la telemetría de MediaPipe (403)
│   ├── pwa.js                     # registro del service worker (solo producción)
│   └── tryOnSnapshot.js           # top-2 monturas + montajes JPEG del informe
├── components/layout/HomeBoot.jsx # overlay con logo + wakeBackend + precarga del escáner
├── components/ui/AppPreloader.jsx # preloader reutilizable con logo
├── components/ui/ErrorBoundary.jsx # red de seguridad con logo + recarga
├── components/ui/UpdatePrompt.jsx  # aviso de versión nueva del PWA (SW en espera)
├── components/scanner/
│   ├── FrameAdjust.jsx            # ajuste fino: Tamaño/Altura/Lados/Girar/Inclinación/Orientación
│   ├── FrameStrip.jsx             # tira de monturas recomendadas sobre la foto
│   ├── LenteDot.jsx               # muestra de tinte
│   ├── LensControls.jsx           # panel flotante: color, intensidad y opacidad del lente
│   ├── ScanCapture.jsx            # cámara/foto reutilizable en ambos escaneos
│   ├── ScanRecord.jsx             # registro visible + descarga JSON del escaneo
│   ├── ScanReport.jsx             # informe imprimible (PDF) + JSON + galería top-10
│   ├── StepGallery.jsx            # galería acordeón de 6 pasos del home
│   ├── TryOnStudio.jsx            # probador autónomo: cámara en vivo o foto, solo GLB
│   ├── TryOnDetail.jsx            # montura probada + lentes compatibles
│   └── RecommendationCard.jsx     # tarjeta de recomendación
└── components/tryon/
    ├── frameStyle.js              # color de armazón + familia de tinte (fuente única)
    ├── surfaceTextures.js         # micro-texturas PBR procedurales por acabado
    ├── studioEnvironment.js       # IBL PMREM + ACES + luces de estudio compartidas
    ├── lensStyle.js               # paleta, presets y mezcla color/intensidad/opacidad del lente
    ├── arLoader.js                # import() único de Frame3D/Three.js
    ├── Frame3D.js                 # GlassesAR: pose + GLB real (sin procedural)
    ├── GlassesGLB.js              # carga, normalización y tintado de GLB
    ├── landmarks.js               # anclas oculares compartidas (iris 478 → esquinas)
    └── GlassesOverlay.js          # anclas y métricas 2D para el anclaje del GLB (sin dibujo)
```

> Los GLB nuevos ya no se modelan desde OpenCode: el proceso de **imagen →
> marco GLB** lo dirige Antigravity con el MCP de Blender. Ver **§7**.

### 2.3 Pasos para un refactor

1. Leer este archivo (§4 estado, §5 deuda, §7 handoff 3D, §8 contexto funcional).
2. Identificar el límite: ¿lógica pura, efecto de navegador o UI?
3. Extraer sin cambiar comportamiento; mantener exports/props estables.
4. Ejecutar el **gate de verificación** (sección 3).
5. Actualizar este archivo (§4, §5 u §8) si cambió estructura, estado o roadmap.
6. Dejar los cambios listos y reportar archivos; **el commit y el deploy los hace
   el usuario** (no commitear desde el agente).

### 2.4 Flujo funcional del escáner

1. **Inicio:** el home (`/`) muestra `StepGallery`, una galería acordeón de 6
   pasos. La landing informativa vive en `/informacion`.
2. **Paso 1 · Consentimiento** Ley 1581 inline; «Acepto y continuar» desbloquea
   el paso 2.
3. **Paso 2 · Cámara/foto:** escaneo sin monturas; «Capturar rostro» solo se
   habilita con la cámara encendida.
4. `POST /analyze` → forma, simetría, proporciones, IPD, ancho temporal y puente;
   `POST /recommend` → monturas ordenadas. El **paso 3 · Informe** se muestra
   directamente (inline), con análisis morfométrico y corrección de forma, y un
   botón «Ver monturas».
5. **Paso 4 · Monturas:** probador y recomendaciones; «Probar con montura real»
   abre el paso 5.
6. **Paso 5 · Prueba física:** captura o subida con la montura puesta; tras el
   reanálisis muestra el informe de ajuste inline con los valores actualizados y
   el frame elegido en el paso 4.
7. **Paso 6 · Probador 3D:** cámara o foto con montura 3D. Informe descargable
   (PDF/JSON) con foto original, montajes, tipo de rostro, composición y %.
8. Feedback del piloto. Ninguna foto se almacena; ambos escaneos son locales.

## 3. Gate de verificación

```powershell
# Frontend (raíz de este repo)
npm run lint          # 0 warnings
npm run lint:eslint   # accesibilidad + hooks (0)
npm run lint:css      # stylelint (0)
npm run typecheck     # tsc --checkJs (0)
npm test              # vitest (164)
npm run test:e2e      # playwright (16/16; `npx playwright install chromium` la primera vez)
npm run build         # 0 errores y ningún chunk > 500 kB
npm run test:pose     # 16/16 verificaciones numéricas
npm run test:alignment # 19/19 anclas 2D/3D (iris + fallback)
npm run validate:glb  # 8/8 formas + 24 modelos del manifest (no valida los 1 321 de ../output)
npm run validate:pwa  # manifest, iconos y service worker
npm run test:pwa      # build + SW registrado + shell offline (vite preview)

# Backend
cd ..\Glassescanner-backend
.\.venv\Scripts\python.exe -m pytest -q   # 72/72 (si .venv no trae pytest/ruff, usar uv run --offline --with-requirements requirements.txt --with-requirements requirements-dev.txt)
```

Auditoría ampliada (Fase 4 cerrada; ejecutarla al tocar backend):

```powershell
# Frontend
npm audit --omit=dev

# Backend
.\.venv\Scripts\python.exe -m ruff check app tests
.\.venv\Scripts\python.exe -m mypy app
.\.venv\Scripts\python.exe -m bandit -r app -q
.\.venv\Scripts\python.exe -m pip_audit --local
.\.venv\Scripts\python.exe -m pytest --cov=app
```

Definición de terminado:

- [ ] `lint`, `lint:eslint`, `lint:css` y `typecheck` sin hallazgos.
- [ ] `npm test` en verde.
- [ ] `npm run test:e2e` en verde (flujo foto → análisis → montura).
- [ ] `build` sin warnings de tamaño (Three.js queda en chunks diferidos).
- [ ] `test:pose`, `test:alignment`, `validate:glb` y `validate:pwa` en verde.
- [ ] `npm run test:pwa` en verde si se tocó el service worker o el manifiesto.
- [ ] `pytest` en verde si se tocó backend (72/72, cobertura ≥90 %).
- [ ] Documentación actualizada.
- [ ] Sin fotos ni claves reales en el diff.

## 4. Estado verificado (2026-12-21)

- **Tutorial interactivo tipo spotlight ampliado a los Pasos 3, 4, 5 y 6 + manual PDF v1.1 y organización de `../pdf/` (2026-12-21):**
  - **Spotlight real (`src/components/layout/TutorialModal.jsx`, `TutorialModal.css`):** reemplazado el modal centrado por una **máscara SVG `<mask>` (`z-index: 9500`)** con recorte luminoso pulsante sobre cada botón y sección real visible en pantalla, navegación `←/→/Esc`, puntos de progreso y posicionamiento automático sin salirse del viewport. Incluye protección `scroll-margin-top: 84px` y recorte superior limitado bajo `.navbar` para que las secciones altas nunca descubran la barra fija al desplazarse.
  - **Cobertura completa de Pasos 3, 4, 5 y 6 (`ScanReport.jsx`, `Scanner.jsx`, `TryOnDetail.jsx`, `TryOnStudio.jsx`):** añadidos marcadores `data-tour` semánticos que explican **todas las secciones del informe en Paso 3** (barra PDF/Ver monturas, membrete/folio, registro visual con 2 montajes automáticos, 4 KPIs, sección 1 morfométrica + selector *Corregir forma*, sección 2 composición, sección 3 *Monturas mejor valoradas* o *Montura evaluada*, sección 4 barras de compatibilidad, sección 5 observaciones y pie con firma), **todos los controles de Paso 4** (*Probar con montura*, *Guardar montaje JPG/PDF*, *Volver*, visor 3D, HUD izquierdo, tira rápida, ficha y lentes, herramientas comparar/detalle/HD/evidencia, *Me la probé*, cabecera, cuadrícula y ver más), **Paso 5** (`.scanner__fitbar`, controles superiores, cámara en vivo, HUD con `3D ON/OFF` y botón *Abrir probador 3D →*) y **Paso 6** (encabezado, barra de modos, cámara 3D, estado de seguimiento, selector de montura, modelo GLB, mostrar/ocultar, ficha y lentes, HUD y modo foto). Eliminado el botón redundante *«Probar en vivo»* del Paso 4.
  - **Manual PDF v1.1 y orden de informes (`scripts/generate_user_manual_pdf.mjs`, `public/manual-grupo-prisma-vision.pdf`, `../pdf/`):** regenerado el manual oficial membreteado (`2` páginas A4, `989 KB`, incluye tutorial spotlight, todas las secciones del informe y controles actualizados de Pasos 4–6) con copia en el Escritorio (`C:\Users\USUARIO\Desktop\manual-grupo-prisma-vision.pdf`). Los `3` PDFs que estaban en la raíz `../` se movieron a **`../pdf/`** (`Informe-Fuentes-Datos-Glassescanner-2026-12-21.pdf`, `Informe-Proceso-Modelado-3D-Grupo-Prisma-Vision-2026-12-17.pdf` y `Informe-Proceso-Modelado-3D-Grupo-Prisma-Vision-2026-12-21.pdf`), dejando `0` PDFs sueltos en la raíz.
  - **Verificación:** Playwright visual sobre los 5 escenarios (`step3_report` **18/18**, `step4_catalog` **18/18**, `step5_fit` **11/11**, `step6_tryon_cam` **16/16**, `step6_tryon_foto` **10/10**; **0 fallos** de recorte/tooltip), inspección visual del manual (`2` páginas A4 sin desbordes), `oxlint` / `eslint` / `stylelint` / `tsc --checkJs` **0**, `vitest` **164/164**, `vite build` OK (`707 ms`), `e2e/scanner.spec.js` **9/9**.

- **Ergonomía sin scroll en escritorio/Full HD, selector Normal/Light y exportación PDF directa en Paso 4 (2026-12-21):**
  - **Barra superior y tarjetas secuenciales (`src/components/scanner/StepGallery.jsx`, `StepGallery.css`, `src/pages/Scanner.jsx`, `Scanner.css`):** eliminada `.scanner__topbar` y reducido el `padding-top` de `.scanner` a `calc(var(--navbar-height) + 0.65rem)` (`+0.5rem` en móvil); el botón **«↺ Reiniciar prueba»** vive ahora en `headerAction`, siempre visible en la cabecera de la card activa de los 6 pasos.
  - **Selector de rendimiento (`src/components/layout/Navbar.jsx`, `Navbar.css`):** simplificado de 3 opciones (`Auto`/`Light`/`Máx`) a **2 opciones**: **Normal** (calidad 3D y texturas 100 %) y **Light** (conexiones lentas), con deslizador animado de 2 columnas.
  - **Paso 2 sin scroll (`src/components/scanner/PhotoTips.jsx`, `ScanCapture.jsx`, `Scanner.css`, `e2e/scanner.spec.js`):** «Antes de la foto» inicia plegado con botón accesible **`Ver instrucciones ▾`** / **`Ocultar instrucciones ▴`**. **«Activar cámara»** y **«Capturar rostro»** subieron a la barra superior junto a **«Subir foto»** (con cámara apagada se oculta *Cámara en vivo* y se habilita *Activar cámara*; al encenderla queda deshabilitado y aparece *Capturar rostro*). Verificado sin scroll en `1366×768` (`697 px`) y `1920×1080` (`711 px`).
  - **Paso 3 (`src/components/scanner/ScanReport.jsx`, `ScanRecord.jsx`):** retirados los botones y funciones de descarga **«⬇ JSON»** en el informe y en el registro del escaneo.
  - **Paso 4 (`src/pages/Scanner.jsx`, `Scanner.css`, `src/hooks/usePhotoTryOn.js`, `src/lib/montagePdf.js`, `src/lib/montagePdf.test.js`):** botón renombrado a **«Probar con montura»** y añadido a su lado **«⬇ Guardar montaje ▾»** con **📷 Guardar como fotografía (JPG)** y **📄 Guardar como PDF**. La descarga PDF se migró de `window.open(..., "noopener,noreferrer")` (bloqueado/nulo por estándar) a un **generador PDF 1.4 puro sin dependencias** (`buildMontagePdfBlob`) que embebe el montaje JPEG en página A4 con marca, fecha y medidas y descarga `montaje-3d-<id>.pdf` directamente sin popups.
  - **Paso 6 (`src/components/scanner/TryOnStudio.jsx`):** **«Activar cámara»**, **«Capturar y probar en foto»** y **«Detener»** movidos a la barra superior de modos para reducir scroll y facilitar la operación.
  - **Gate en verde:** `oxlint`, `eslint`, `stylelint`, `tsc --checkJs` **0**; `vitest` **164/164** (+2 tests en `montagePdf.test.js`); `vite build` OK (`593 ms`); descarga PDF real verificada en Chromium (`25 293 bytes`) y render A4 inspeccionado visualmente; `e2e/scanner.spec.js` **9/9** (nota: correr `test:e2e` completo al cerrar la siguiente entrega).

- **Motor V4 de fidelidad visual (`802` modelos) e informe ejecutivo con SLA 24 h (2026-12-20 / 2026-12-21):**
  - **Extracción óptica masiva y mejoras en `../stock_publish/build_stock_v3.py` y `src/components/tryon/GlassesGLB.js`:** regenerados **`802` modelos** (`115` frentes degradé/bitono verticales con textura RGBA empacada en GLB, `18` cejas translúcidas cristal en clubmaster, `169` varillas de contraste real con material `Frame_Temple`, `35` monturas `rimless` con canto óptico pulido visible en `GlassesGLB.js` y `654` proporciones `B/A` calibradas desde las fotografías oficiales). Verificación geométrica: `FIT_SUMMARY total=802 con_protrusion=0`.
  - **Publicación y entregables:** **`1 604/1 604` assets V4** (`802` GLB + `802` previews PBR) + manifiestos publicados en Cloudflare R2 (`gpv26`); `../Glassescanner-backend/app/data/stock_frames.json` actualizado (`1 320` monturas, `pytest` **72/72**, `ruff` **0**); galería HTML regenerada (`../output/Auditoria-Catalogo-3D-GPV.html`) e informe ejecutivo v3-V4 generado en Escritorio (`Informe-Auditoria-Fuente-de-Verdad-Grupo-Prisma-Vision-2026-12-20-v3-V4.pdf`) con constancia de soporte SLA 24 h vía WhatsApp desde el lunes 21 de diciembre de 2026.

- **Auditoría 1-a-1 de correspondencia fotográfica contra `fuente de verdad`, depuración de duplicados y corrección masiva de fidelidad 3D (2026-12-20):**
  - **Reconciliación exhaustiva de la fuente única de verdad (`C:\Users\USUARIO\Desktop\fuente de verdad`):** deduplicación SHA-256 + dHash (`2 423` archivos → `1 700` páginas únicas del catálogo del cliente tras excluir 12 capturas ajenas), OCR completo WinRT + OCR ampliado 3× de la franja inferior y trazabilidad 1-a-1 (`source_image` / `source_images`) añadida a cada entrada de `../output/stock_catalog.json`.
  - **Depuración de fantasmas, duplicados y consolidación de variantes de color (`1 329 → 1 321` modelos únicos):**
    - Eliminados **4 modelos fantasma** sin fotografía oficial (`retro-dyd-81567`, `dyd-retro-81103`, `dyd-retro-96015`, `alfil-premium-al2401`).
    - Fusionados **4 modelos duplicados por variante de color** en su referencia base preservando todos sus colores en `colores_preset`: `alfil-aluminio-a7205d` + `a7205p` → `alfil-aluminio-a7205` (`arch: rimless`), `diamond-3178d` → `vintage-diamond-3178` (`forma: hexagonal`) y `dyd-retro-95750t` → `dyd-retro-95750g` (`rectangular / rimless`).
    - Eliminados `50` GLB y `38` previews huérfanos en `../output/` y purgadas `16` claves huérfanas/duplicadas en Cloudflare R2 (`gpv26`).
  - **Auditoría visual de las `173` colecciones + correcciones en `../stock_publish/build_stock_v3.py`:** corregidos 2 fallos sistemáticos del parser de color (`"<Color>/Cristal"` volvía translúcida toda la montura frontal; `"<Color> Carey"` anteponía carey sobre tonos explícitos como azul/negro/vino) y corregidos `104` modelos con arquitectura, forma o color frontal desfasados (`Valley`, `Ocean`, `Bell`, `Master`, `Wolf`, `Parma`, `Will`, `Flat`, `Alfil Aluminio A7205`, `Vintage Diamond 3178`, `DYD Retro 3165/95750g`, `Zahara`, `Cronos`, `Dahlia`, `Infinity`, etc.).
  - **Regeneración, publicación y galería comparativa:** `104/104` GLB regenerados en Blender 5.3 + `104/104` previews PBR con `FIT_SUMMARY total=104 con_protrusion=0`, publicados en R2 (`208` assets + `stock_manifest.json` + `stock_catalog.json` para `1 321` modelos), `Glassescanner-backend/app/data/stock_frames.json` regenerado (`1 320` monturas, excluyendo `tg-629-pasta`) y galería HTML interactiva 1-a-1 generada en `../output/Auditoria-Catalogo-3D-GPV.html`.

- **Resiliencia ante reposo de Render Free (15 min), optimización de RAM en `/analyze` y soporte de monitoreo `HEAD /health` (2026-12-18):**
  - **Diagnóstico del log de Render:** apagado limpio exactamente a los `15 min 00 s` de la última petición (`POST /recommend` `00:02:53` → `Shutting down` `00:17:53`), sin crash ni OOM; la percepción de caída ocurría cuando el primer `502`/`503` del arranque en frío abortaba `wakeBackend()` (`retries: 0`) y `/analyze`.
  - **Backend (`../Glassescanner-backend`):**
    - `app/face/geometry.py`: `FaceLandmarker` pasó a singleton reutilizable protegido con `threading.Lock` (`_get_landmarker` + `close_landmarker`), evitando recrear el delegado XNNPACK en cada foto y serializando picos de RAM en contenedores de `512 MB`.
    - `app/routers/analyze.py`: reescalado proporcional a máx. `1 280 px` (`MAX_ANALYZE_DIM`) antes de NumPy/MediaPipe (reduce ~10× la RAM pico en fotos de móvil manteniendo la precisión facial) y liberación inmediata de bytes crudos.
    - `app/db.py`, `app/main.py` y `Dockerfile`: timeouts explícitos en MongoDB (`serverSelectionTimeoutMS=3000`, `connectTimeoutMS=3000`, `socketTimeoutMS=8000`, `maxPoolSize=10`), cierre limpio de clientes en `lifespan`, soporte `GET` + `HEAD` en `/health` (compatible con UptimeRobot / Better Stack) y `--workers 1 --timeout-keep-alive 15`.
  - **Frontend (`fsg`):**
    - `src/lib/api.js` y `api.test.js`: `wakeBackend()` reintenta automáticamente ante `502`/`503`/`504` transitorios de Render hasta agotar `timeoutMs` (conservando fallo rápido offline) y `analyzePhoto()` reintenta una vez ante `502`/`503`/`504`.
    - `src/pages/Scanner.jsx` y `Catalogo.jsx`: presupuesto de despertar previo al análisis subido a `55 s`, *keep-alive* silencioso cada `10 min` solo con pestaña visible en `/scanner` (evita apagado en medio de una consulta) y precalentamiento en segundo plano al abrir `/catalogo`.
  - **Gate completo en verde:** backend `pytest` **72/72** + `ruff` **0**; frontend `oxlint`/`eslint`/`stylelint`/`tsc` **0**, `vitest` **162/162**, `vite build` OK, `validate:pwa` OK, `test:pose` 16/16, `test:alignment` 19/19, `test:e2e` **16/16**.

- **Motor PBR fotorrealista global para todas las monturas y lentes 3D — iluminación HDR de estudio, texturas multicapa y lentes menisco curvos (2026-12-18):**
  - **Estudio fotográfico HDR y sombra de contacto (`src/components/tryon/studioEnvironment.js`, `src/components/catalog/FramePreview3D.jsx`, `src/lib/tryOnSnapshot.js`, `src/pages/Scanner.css`):** PMREM de mayor nitidez (`0.01`, `environmentIntensity: 1.08`, `ACESFilmicToneMapping` `exposure: 1.06`) con cúpula pizarra profunda (`0x232a36`), softboxes con difusor degradado suave (`makeSoftboxTexture`, sin cortes rectangulares), tarjetas laterales de relleno negativo (`0x07090e`) para contraste real en oro/acero/titanio y catchlights diagonales dobles para los cristales. Sombra de contacto de estudio (`createStudioShadowPlane`) bajo la montura en el visor 3D del catálogo y sombra facial de contacto en los montajes del informe (`tryOnSnapshot.js`) y en el probador (`.scanner__overlay--3d`).
  - **Lentes ópticos menisco curvos + AR (`src/components/tryon/GlassesGLB.js`):** `buildMeniscusLensGeometry` sustituye el `ShapeGeometry` plano por una malla de 6 anillos concéntricos con curvatura base esférica (~5 dioptrías) manteniendo el borde exterior con `Δz = 0` exacto sobre el aro (conserva `0` hueco y `0` protrusión); `applyOpticalLensMaterial` (compartida con `Frame3D.js` y `FramePreview3D.jsx`) calibra `roughness`, `clearcoat`, `ior: 1.56` e `iridescence` según el tipo/opacidad (tratamiento AR esmeralda sutil en claros, zafiro en `blue-cut` y brillo mineral curvo en polarizados/sol, con mezclado físico estándar sin velo blanco sobre los ojos).
  - **Texturas PBR multicapa, herrajes y paridad de recoloreo (`surfaceTextures.js`, `frameStyle.js`, `GlassesGLB.js`, `Frame3D.js`, `FramePreview3D.jsx`):** carey Habana orgánico con ruido celular periódico (`worleyPeriodic`: ventanas ámbar/miel + halos coñac + vetas espresso), metal cepillado anisotrópico ultrafino (`anisotropy: 0.9`), acetato pulido de óptica (`clearcoat: 0.88`, `roughness: 0.16`), mate arenado profundo TR-90 (`roughness: 0.66`, `sheen: 0.14`) y recambio dinámico de mapas procedurales al cambiar de acabado; `enhanceSecondaryMaterial` da brillo metálico a bisagras/almas/puentes y silicona translúcida a las plaquetas (con soporte de acento metálico bitono `secondaryMetalAccentHex`, p. ej. `Vino/Dorado`), y `Frame3D.setFrameColor` queda en paridad total con el visor 3D conservando herrajes, plaquetas y acabado nativo V3.
  - **Verificación visual antes/después y gate:** comparativa de 6 acabados reales (acetato negro, cristal humo `TG 629 Pasta`, carey Habana + `blue-cut`, metal aviador dorado + polarizado, negro mate TR-90 + sol y oro rosa + fotocromático) más capturas en Informe Paso 3 y Probador Paso 4 sobre rostro real (`1.webp`); gate completo en verde (`oxlint`, `eslint`, `stylelint`, `tsc`, `vitest` 160/160, `vite build`, `validate:pwa`, `test:pose` 16/16, `test:alignment` 19/19, `test:e2e` 16/16).

- **Controles flotantes plegables (HUD lateral izquierdo a altura media) sobre montaje y cámara en tiempo real en Pasos 4, 5 y 6 (2026-12-17):**
  - **Componente reutilizable (`src/components/scanner/TryOnControlsOverlay.jsx`, `TryOnControlsOverlay.css`, `LensControls.jsx`):** sustituye los bloques apilados bajo la imagen por un **riel vertical translúcido anclado al lado izquierdo a altura media (`top: 50%; transform: translateY(-50%)`)** con botones toggle mutuamente excluyentes (**`Montura`** con «Colores del catálogo» + paleta libre, **`Lente`** con color/intensidad/opacidad, **`Ajuste`** con sliders en 1 columna compacta + restablecer, y **`3D ON/OFF`** en Paso 5), cierre con `✕` o `Escape` y contraste oscuro fijo independiente del tema claro/oscuro. En escritorio/wide el cajón se despliega a la derecha del riel aprovechando el margen izquierdo del escenario sin cubrir el rostro ni la imagen; en móvil (`≤ 640 px`) el riel arranca a la izquierda a altura media y, al desplegar un panel, sube a la esquina superior izquierda mientras el cajón ancla al borde inferior (con respaldo bajo la foto solo si `.scanner__zoomwrap < 280 px` vía `ResizeObserver`), dejando ojos y montura 100 % despejados sin scroll.
  - **Integración unificada (`src/pages/Scanner.jsx`, `src/components/scanner/ScanCapture.jsx`, `src/components/scanner/TryOnStudio.jsx`, `src/pages/Scanner.css`):** tanto la foto (`.scanner__zoomwrap`) como la cámara en vivo (`.scanner__camwrap`) quedan envueltas en `.scanner__montage` (100 % del ancho del panel con la imagen/video centrada) en **Paso 4** (montaje y cámara en vivo), **Paso 5** (`captureFit` con vista previa 3D en vivo mientras la captura enviada al backend lee únicamente el frame crudo del `<video>`) y **Paso 6** (cámara y foto). Alto máximo acotado (`min(56vh, 580px)` en escritorio/wide y `min(68svh, 560px)` en móvil) para ver los cambios en tiempo real **sin scroll** y conservar alineación píxel-exacta del canvas 3D.
  - **Verificación visual multi-viewport y gate:** inspeccionado en Playwright en `1366×860` (escritorio), `1920×1080` (wide) y `390×844` / `360×780` (móvil) con `0` desborde horizontal; `e2e/scanner.spec.js` y `e2e/mobile.spec.js` validan el despliegue/ocultación de los tres paneles (`Montura`, `Lente`, `Ajuste`) en escritorio y móvil; gate completo en verde (`oxlint`, `eslint`, `stylelint`, `tsc`, `vitest` 160/160, `vite build`, `validate:pwa`, `test:pose` 16/16, `test:alignment` 19/19, `test:e2e` 16/16).

- **Auditoría en vivo pre-entrega (Vercel + Render + R2 reales) y endurecimiento de cámara en tiempo real (2026-12-17):**
  - **Verificación visual en producción (`1.webp` escritorio y selfie `2.jpeg` móvil `390 px`, sin mocks):** las **2 fotos de montaje del Informe (Paso 3)** se generan en `12–35 s` con sus colores reales del catálogo y encaje exacto sobre ojos/puente (`Alfil Clasic AC7308`, `Diamond 35012`, `TG 629 Pasta`, `Acces AC-14306`, `0` errores de página, `0` peticiones fallidas); `npm audit --omit=dev` **0 vulnerabilidades**.
  - **4 mejoras de cierre detectadas y corregidas:** (1) `useLiveCameraTryOn.js` añade respaldo `GPU → CPU` en `FaceLandmarker` (paridad con `faceLandmarker.js` para móviles/portátiles sin delegado GPU); (2) `Scanner.jsx` enciende/detiene la cámara automáticamente al alternar «Probar en vivo» / «Cerrar cámara» y distingue estado de cámara apagada; (3) `Scanner.jsx` preselecciona en Paso 4 la montura n.º 1 recomendada (`sorted[0]`) cuando el usuario no llega con `?frameId=`; (4) `Scanner.css` añade `grid-template-columns: minmax(0, 1fr); min-width: 0` en `.scanner__panel`, `.tryon`, `.tryon__picker` y `.scanner__live-select` (evita recorte derecho en móvil `390 px` al abrir «Probar en vivo» con nombres largos en el `<select>`).

- **Restablecimiento de los 23 modelos iniciales en el filtro «Demo» de `/catalogo` e informes ejecutivos en PDF (2026-12-17):**
  - **Filtro «Demo» (`src/lib/frameStock.js`, `src/lib/catalogFilters.js`, `src/pages/Catalogo.jsx`, `Catalogo.css`):** `DEMO_FRAME_IDS` agrupa los `23` modelos iniciales anteriores a `F53` (`TG 629 Pasta`: `F01–F05, F09–F10, F17–F19, F25, F33–F35, F41–F45, F52, F57–F59`). `filterCatalogAvailableFrames` los restablece exclusivamente en `/catalogo` etiquetados con `demo: true` bajo la pestaña dedicada **`Demo (23)`** (con insignia `Demo`, visor 3D completo y subfiltro `Rimless` visible solo dentro de `Demo`), sin mezclarlos en «Todo el inventario» (`1 329` comerciales) ni en las recomendaciones del escáner facial (`/scanner` sigue aplicando `filterAvailableFrames`/`filterAvailableRecs` y ocultando `F27`).
  - **Informes ejecutivos en PDF en Escritorio (`scripts/generate_modeling_process_report.mjs`, `scripts/generate_client_report.mjs`):** generado `Informe-Proceso-Modelado-3D-Grupo-Prisma-Vision-2026-12-17.pdf` (proceso completo Lotes 1–13, Blender 5.3 + MCP desde Antigravity, reconciliación `2 410 → 1 329` y criterio de variantes de color en «Colores del catálogo») y actualizado `Informe-Fuentes-Datos-Glassescanner-2026-12-08.pdf` a versión 2.0 con enfoque claro y ejecutivo para el propietario de la óptica.
  - **Gate en verde:** `oxlint`/`eslint`/`stylelint`/`tsc` **0**, `vitest` **160/160** (nuevos tests en `frameStock.test.js` y `catalogFilters.test.js`), `vite build` OK (`745 ms`), `validate:pwa` OK, `test:pose` 16/16, `test:alignment` 19/19, `test:e2e` **16/16** (incluye validación de la pestaña `Demo` en `e2e/catalogo.spec.js`).

- **Certificación algorítmica y calibración óptica de las `1 329` monturas comerciales (2026-12-17):**
  - **Auditoría empírica completa (`46 515` evaluaciones: `1 329` monturas × `7` formas faciales × `5` perfiles antropométricos + pruebas E2E con fotos reales en `POST /analyze` → `POST /recommend`):** detectó y corrigió **6 brechas reales de compatibilidad** antes de certificar el inventario completo:
    1. **Ancho óptico patilla–patilla (`../stock_publish/build_backend_stock.cjs`, `upload_r2.cjs`, `Glassescanner-backend/app/data/stock_frames.json`):** en `redondo` (`112`) y `hexagonal` (`16`), el bbox de malla en Blender dejaba `ancho_total_mm` en `2*A + D + 2.5..8 mm` (subestimando el ancho real frente al estándar de `frames_seed.json` y `Frame3D.js`). Se aplicó el piso óptico `max(ancho_bbox, 2*A + D + 14.0)` y recálculo de `talla`, conservando intactos los `lensContours` de `stock_manifest.json`. Resultado en rostro medio M: `hexagonal` pasa de `1/16` a **`11/16` compatibles** en `oval`/`redondo`/`oblongo`/`triangular` (`0/16` en `cuadrado`), y la alcanzabilidad global en rango MediaPipe sube de `1 316/1 329` a **`1 328/1 329` (`99.92 %`)** (`1 329/1 329` alcanzables con `≥ 70 pts`; el único modelo en `parcial` tope es `esports-sp168008` por `A=62, D=20 → PD=82 mm`, protección óptica legítima).
    2. **Arquitectura `rimless` en motor experto (`Glassescanner-backend/app/schemas.py`, `app/expert/rules.py`):** añadido campo opcional aditivo `arch: str | None = None` en `Frame` (exportado en `stock_frames.json`, `38` modelos `arch="rimless"`). `_contrast` reconoce `f.forma == "rimless" or f.arch == "rimless"`, elevando las `38` monturas al aire en rostro `corazon` de **`0/38` a `28/38` compatibles** y en `diamante` de **`8/38` a `28/38`**.
    3. **Compatibilidad de lentes en `rimless` (`src/lib/lensCompatibility.js`, `lensCompatibility.test.js`):** detecta `frame.arch === "rimless"` además de `frame.forma === "rimless"`, activando las advertencias reales de perforado especial en **`38/38`** monturas al aire.
    4. **Carga resiliente en `/scanner` (`src/pages/Scanner.jsx`):** `prepareCatalogFrames` unifica el pipeline (`filterAvailableFrames → canonicalizeFrames → loadFramesWithModels → enrichFramesWithStock`) en la carga inicial, `ensureCatalog` (cold-start) y `reloadFrames`.
    5. **Color nativo en el Informe (`src/lib/tryOnSnapshot.js`):** los montajes 3D del Paso 3 respetan ahora el color nativo real del catálogo de cada montura (coherente con `/catalogo`, Paso 4 y Paso 6) en vez de forzar tinte negro.
    6. **Soporte completo de `hexagonal` (`src/lib/glbModels.js`, `src/components/tryon/GlassesGLB.js`):** añadida etiqueta `"Hexagonal"` a `FRAME_SHAPES`/`FRAME_SHAPE_LABEL` y polígono de respaldo hexagonal en `lensShape()`.
  - **Publicación y gate en verde:** manifiestos actualizados en Cloudflare R2 (`1 329/1 329`, `0` fallos); frontend `oxlint`/`eslint`/`stylelint`/`tsc` **0**, `vitest` **158/158**, `vite build` OK (`1.10 s`), `validate:pwa` OK, `test:pose` 16/16, `test:alignment` 19/19, `test:e2e` **16/16**; backend `pytest` **70/70** (`100 %`), `ruff` **0** en archivos modificados. Latencia local medida: `GET /frames` `55.8 ms`, `POST /analyze` `103–137 ms` (warm), `POST /recommend` (`1 392` monturas) `56–91 ms`.

- **Selector separado de «Colores del catálogo» (variaciones reales del cliente) + paleta libre (2026-12-17):**
  - **Registro completo en catálogo y R2:** auditadas visualmente en `done/` las hojas omitidas por repetición de color (`EE4587FD` `Will`/`Flat`/`Nain`/`Him`, `GRAZIE`, `DYD Sobre Lentes`, `tg-629-pasta`), completando `colores_preset` en los `10` registros con variantes faltantes (`1 329/1 329` modelos con `colores_preset` no vacío, `0` vacíos) y republicados los manifiestos en Cloudflare R2 (`1 329/1 329`, `0` fallos, verificado en vivo).
  - **UI separada (`src/components/scanner/FrameColorControls.jsx`, `FrameColorControls.css`):** muestra en primer lugar el grupo **«Colores del catálogo»** con chips nombrados y muestras visuales fieles (`frameColorSwatch`: bitono diagonal `A/B`, degradado vertical, carey moteado y cristal translúcido), separado por divisor del grupo **«Otros colores»** (`Auto` + paleta libre + selector personalizado), activo en los 5 puntos de color de la app (`Catalogo.jsx`, `Scanner.jsx` foto/vivo y `TryOnStudio.jsx` foto/vivo).
  - **Motor 3D y datos (`frameStyle.js`, `FramePreview3D.jsx`, `GlassesGLB.js`, `stockCatalog.js`, `Scanner.jsx`):** `frameColorHex` soporta las `182` combinaciones reales del stock (incluyendo bitonos `A/B`, `Vino`, `Oro Rosa`, `Plata`, `Lila`, `Fucsia`, `Durazno`, `Gunmetal`, `Mate`); `enrichFramesWithStock` inyecta `colores_preset` desde R2 también en `/scanner`; tanto `FramePreview3D` como `GlassesGLB` arrancan en el acabado nativo V3 del GLB y, al seleccionar una variante, tiñen únicamente el armazón principal conservando herrajes metálicos y plaquetas intactos.
  - **Gate en verde:** `oxlint` 0, `eslint` 0, `stylelint` 0, `tsc --checkJs` 0 (`TryFrame.colores_preset`), `vitest` **157/157** (24 archivos), `vite build` OK (`687 ms`), `validate:pwa` OK, `test:pose` 16/16, `test:alignment` 19/19, `test:e2e` **16/16** (`32.0 s`), verificado visualmente en `1280 px` y `390 px` sin desborde lateral.

- **Vista móvil sin scroll lateral y escalado responsive profesional (2026-12-17):**
  - **Bloqueo raíz y medios (`src/index.css`):** `overflow-x: clip` + `max-width: 100%` en `html`, `body` y `#root` (evita desplazamiento lateral/rebote en iOS Safari y Android Chrome sin romper `position: sticky`), `img/video/canvas/svg { max-width: 100% }`, paddings móviles de `.container` (`14px` / `12px`) y tipografía/botones escalados.
  - **Navbar y Footer (`Navbar.css`, `Footer.css`):** `--navbar-height: 60px` en móvil, marca truncada con `min-width: 0; flex: 1`, `power-toggle` recalibrado sin solapar iconos y `footer__glow` acotado a `min(600px, 100%)`.
  - **Galería de pasos y Escáner (`StepGallery.css`, `Scanner.css`, `FrameColorControls.css`):** eliminado `margin-inline: -1rem`, eliminado el doble scroll anidado (`max-height: 74vh; overflow-y: auto`) y reubicadas las flechas `‹`/`›` en el encabezado del paso (un solo scroll vertical natural y aprovechamiento completo del ancho móvil); tiras `.scanner__strip` y `.tryon__strip` convertidas en rejilla 2×N sin scroll lateral en móvil; membrete del informe `.report__head` + `.report__folio` apilados limpiamente sin cortar palabras; estilos `.framecolor*` extraídos a `src/components/scanner/FrameColorControls.css` (resuelve los swatches sin estilo en el modal 3D de `/catalogo`).
  - **Catálogo y páginas secundarias (`Catalogo.css`, `App.css`, `Piloto.css`, `Creditos3D.css`, `Login.css`):** pestañas de `Línea de producto` y `Forma del aro` en `flex-wrap: wrap` (eliminando los contenedores con `overflow-x: auto` de `1 624 px` y `1 149 px`), `min-width: 0` en buscador y selects, rejillas con `minmax(min(..., 100%), 1fr)`, modal 3D móvil sin recorte en HUD y tabla de `/piloto` adaptada sin scroll horizontal.
  - **Verificación:** auditoría Playwright desenmascarada (`320`, `360`, `390`, `414 px`, `44/44` vistas/flujos con `0` desbordes y `0` scrolls horizontales), nuevo test de regresión `e2e/mobile.spec.js`, gate completo en verde (`oxlint` 0, `eslint` 0, `stylelint` 0, `tsc` 0, `vitest` **153/153**, `vite build` OK, `validate:pwa` OK, `test:pose` 16/16, `test:alignment` 19/19, `test:e2e` **16/16**).

- **Pipeline 3D V3 — Geometría CAD Óptica + UVs + Texturas PBR + Light-Tent en todo el stock (2026-12-17):**
  - **Causa raíz corregida:** el aspecto irregular / inflado («tipo salchicha») detectado en referencias como `Join Kids`, `Priss Kids`, `DYD Retro`, `Rulet` y `Pekín` provenía de cuatro factores acumulados en V2: (1) curvas Catmull-Rom uniformes que oscilaban en bordes rectos, (2) secciones de 8 vértices con suavizado continuo sobre aristas de 90° (sombreado globo), grosor excesivo (`5.0–5.6 mm`) y codos con nudo lateral, (3) GLB sin coordenadas UV (`TEXCOORD_0`) que dejaban sin efecto las texturas PBR, y (4) `FINISH_PROFILE.MIXED` con `metalness: 0.65` más entorno de estudio oscuro (`0x0a0d12`) y recorte de opacidad a `0.42` en todos los cristales coloreados.
  - **Motor 3D (`src/components/tryon/`):**
    - `frameStyle.js`: `MIXED.metalness` corregido de `0.65` a `0.04` (los frentes TR-90 con brazos metálicos ya no se vuelven cromados oscuros).
    - `studioEnvironment.js`: cabina de luz óptica (`0x6e7785` + softboxes amplios + `environmentIntensity: 0.88`) para mantener colores fieles en ángulos rasantes.
    - `surfaceTextures.js`: `isMetal` acotado estrictamente a `finish === "metal"`; micro-texturas reales por acabado (acetato espejo pulido, carey orgánico espresso/ámbar, metal cepillado anisotrópico y grano mate satinado).
    - `GlassesGLB.js`: `ensureBoxUVs` respeta los `TEXCOORD_0` continuos exportados por los GLB V3; `applyFrameTint` valida `#hex` reales, aplica `preserveNativeFinish` (manteniendo carey procedural, mate satinado y acabados nativos) y conserva la opacidad autoral de cristales coloreados V3 (`0.58–0.84`) mientras `tg-629-pasta` mantiene su humo translúcido exacto (`0.42`).
  - **Generador CAD Óptico (`../stock_publish/build_stock_v3.py`) aplicado a todo el stock (`1 328` modelos; `tg-629-pasta` intacta en `80 344 B`):**
    - Contornos analíticos y Bézier cúbicos por tramos remuestreados por longitud de arco uniforme (`96 pts`), sección óptica CNC con cara frontal 100 % plana + micro-bisel (`14 %`) + normales divididas (`split_edges > 34°`), proporciones reales (`2.45–3.25 mm` aro, `3.65 mm` profundidad), puente anatómico alto tipo silla/cerradura al ras del frente, codo plano sin nudo, patilla esculpida de 24 muestras con alma metálica y `TEXCOORD_0` continuo en todas las mallas (`0` GLB sin UV).
    - Tokens de acabado propagados a catálogo y manifiesto R2 (`cristal: 328`, `carey: 27`, `mate: 67`, `solid: 907`); `upload_r2.cjs` ajustó el umbral de normalización a `maxAbsX <= 0.56` para cubrir rimless hexagonales (`dyd-retro-95750g`).
  - **Producción y publicación completa:** `1 328/1 328` GLB (`72.0–187.4 KB`, mediana `177.3 KB`, `223.4 MB` totales) + `.blend` generados en `4m 40s`; `1 328/1 328` previews `900×600` PBR en `13m 54s` con **`FIT_SUMMARY total=1328 con_protrusion=0`** (`kMedian` `1.001–1.006`, `72/72` sectores en modelos con aro); **`2 658/2 658` archivos + manifiestos subidos a R2 en `129.1 s` (`0` fallos)** verificados en vivo (HTTP `200`, `1 329` modelos); backend `stock_frames.json` sincronizado (`1 328` monturas, `662.9 KB`).
  - **Gate completo en verde:** `oxlint` 0, `eslint` 0, `stylelint` 0, `tsc --checkJs` 0, `vitest` **153/153** (24 archivos), `vite build` OK (`859 ms`), `validate:pwa` OK, `test:pose` 16/16, `test:alignment` 19/19, `test:e2e` **15/15** (`27.7 s`); backend `pytest` **69/69** (`100 %`).

- **Sincronización 3D V2.1 contra `done/`, menú desplegable tablet/móvil y filtros reales de `/catalogo` (2026-12-17):**
  - **Menú desplegable en `Navbar` (`src/components/layout/Navbar.jsx`, `Navbar.css`):** en vista tablet y móvil (`≤ 1024px`) aparece el botón `.navbar__menu-btn` (`aria-expanded`, `aria-controls="navbar-mobile-menu"`) que despliega `#navbar-mobile-menu` con fondo sólido (`var(--bg-surface)`), estado activo por ruta (`useLocation`) y cierre automático al navegar, pulsar `Escape` o hacer clic fuera. Verificado en Playwright (`320`, `390`, `768`, `1024`, `1440 px`, `scrollWidth === innerWidth`, `0` errores).
  - **Reclasificación y filtros de `/catalogo` (`src/lib/catalogFilters.js`, `src/lib/stockCatalog.js`, `src/pages/Catalogo.jsx`, `Catalogo.css`):** se retiraron los filtros heredados del catálogo demo (`Género`, `Estilo`, `Rango de Precio`, `Lente Compatible`, marcas ficticias y pestaña `Rimless` vacía) y se sustituyeron por clasificación 100 % basada en el inventario real: **Línea de producto** (`Todo el inventario 1 329`, `Acetato y TR-90 632`, `Cristal translúcido 308`, `Acero y Metal 362`, `Mixtas 171`, `Semi al aire 92`, `Clubmaster 34`, `Al aire 3 piezas 38`, `Infantil y Juvenil 19`), **Forma del aro** con conteos reales (incluyendo `Hexagonal`), **Colección / Marca** dinámica (`174` colecciones reales con conteo), **Material**, **Color / Acabado**, **Talla** y **Público**. `mergeCatalogFrames` ahora enriquece las monturas devueltas por el backend con `arch`, `frameColor`, `acabado`, `publico` y `colores_preset` de R2 (`upload_r2.cjs` exporta `arch` y `frameColor` y corrige `materialToken` para titanio/aluminio/rimless).
  - **Auditoría 3D V2.1 contra `whatsapp-media_chat_2026-12-13-14-39/done` (`2 410` archivos / `1 700` únicos / `200` colecciones):**
    - **Curvas esculpidas en `../stock_publish/build_stock_v2.py`:** `cat-eye` (`535` modelos) redefinida a 10 puntos uniformes estilo `TG 629 Pasta` (ceja monotónica limpia, sin ondulación superior ni estrangulamiento lateral); `wayfarer` sin hundimiento central; `aviador` con lágrima piloto real; `rectangular`/`cuadrado` suavizados y paleta metálica ampliada (`rosa` pastel, `plateado`, `lila`/`morado`, `carey`).
    - **Limpieza y sincronización del catálogo (`1 359 → 1 329` modelos únicos, `0` duplicados por referencia):** se eliminaron `30` duplicados obsoletos bajo prefijo alterno (`19` `retro-dyd-*`, `6` `batoq-*`, `vintage-monaco-tr90-556`, `vintage-g95-g95-148`, `3` `vintage-diamond-*`) y se corrigieron `20` desajustes verificados contra foto (`Priss Kids PK-8801..08` a `acetate_full` cristal; `Bell TR3001..29` a `clubmaster` cat-eye y `TR3043` a `metal_full_wire` redondo; `Fashion Crishell CH-16101..09` a `cat-eye` y `CH-16104` a `metal_semi_rimless`), más normalización de nombres (`Retro DYD` → `DYD Retro`, `Fasion` → `Fashion`).
    - **Regeneración y publicación R2 + Backend:** `1 328/1 328` GLB + `.blend` regenerados en `1m 27s` (`tg-629-pasta` intacta), `1 328/1 328` previews `900×600` PBR con **`0` protrusiones** (`render_previews_v2.mjs --workers 4 --stale --verify-fit`), `2658/2658` archivos + manifiestos enriquecidos subidos a R2 en `123.1 s` (`0` fallos) y `Glassescanner-backend/app/data/stock_frames.json` sincronizado a **`1 328` monturas** (`663.0 KB`, `1 392` totales en `GET /frames`).
  - **Gate completo en verde:** `oxlint` 0, `eslint` 0, `stylelint` 0, `tsc --checkJs` 0, `vitest` **153/153** (24 archivos, nuevos tests en `catalogFilters.test.js`), `vite build` OK (`650 ms`), `validate:pwa` OK, `test:pose` 16/16, `test:alignment` 19/19, `test:e2e` **15/15** (nuevo test del menú móvil/tablet y etiquetas reales de catálogo); backend `pytest` **69/69**, `ruff` 0.

- **Lote 13 (cierre final del stock GPV) publicado con Pipeline 3D V2 (2026-12-17):**
  - **Entrada (`../Stock GPV/`):** `23` JPG individuales → **6 colecciones** (`Atena` 8, `DYD Sobre Lentes` 5, `DYD Retro` 1, `SG Vintage` 1, `Perseo` 1, `Stay` 1), **17 modelos únicos** (`5` nuevos `DYDSL-20501..20505` + `12` actualizados sobre lotes previos sin duplicados). Se omitieron 2 duplicados exactos (`#21→#18` `97728` y `#23→#07` `AT-22806`) y 4 láminas de variantes de color en `DYD Sobre Lentes` (`DYDSL-20502/03/05`, plegadas a `colores_preset`).
  - **Producción V2 (`build_stock_v2.py` + `render_previews_v2.mjs`):** `17/17` GLB + `.blend` generados en `4 s` (`0` errores) y `17/17` previews **`900×600` PBR** en `20 s` con **`FIT_SUMMARY total=17 con_protrusion=0`** (`kMedian` 1.000–1.004).
  - **Catálogo final acumulado (Lotes 1–13):** **`1 359` modelos únicos** (`0` duplicados, `0` GLB faltantes, `0` previews faltantes, `0` contornos inválidos, `1 359/1 359` previews en `900×600`, `tg-629-pasta` intacta en `80 344 B`, peso total `88.0 MB`, máx. `78.5 KB`). Formas: `cat-eye` 546, `rectangular` 495, `cuadrado` 146, `redondo` 116, `aviador` 37, `hexagonal` 16, `wayfarer` 2, `oval` 1. Arquitecturas: `acetate_full` 633, `metal_full_wire` 374, `tr90_metal_temples` 158, `metal_semi_rimless` 97, `rimless` 38, `clubmaster` 30, `tr90_metal_bridge` 29. Tallas: S 35, M 590, L 734.
  - **Publicación Cloudflare R2 + Backend:** `2718/2718` archivos (`1 359` GLB + `1 359` previews) + `stock_manifest.json` (`1 359`) + `stock_catalog.json` (`1 359`) subidos a `gpv26` en `127.0 s` (`0` fallos), verificados en vivo; `Glassescanner-backend/app/data/stock_frames.json` actualizado a **`1 358` monturas** (`678.1 KB`; `1 422` totales en `GET /frames` con las 64 seed), `pytest` **69/69**, `ruff` 0.

- **Lote 12 cerrado y publicado con Pipeline 3D V2 (2026-12-17):**
  - **Entrada (`../Stock GPV/`):** `206` PNG en `6` grupos → **3 colecciones / 4 grupos únicos** (`DYD Retro Acero/Rimless`, `Tacna`, `DYD Retro TR-90 + Acero`, `Ferrat`), **176 modelos únicos** (`124` nuevos + `52` actualizados sobre lotes previos sin duplicados). Se omitieron 2 grupos duplicados exactos (`G03/G04→G02`) y 4 variantes de color internas repetidas (`95877` en `G01`; `81572`, `95968`, `95969` en `G05`, plegadas a `colores_preset`).
  - **Producción V2 (`build_stock_v2.py` + `render_previews_v2.mjs`):** `build_stock_v2.py` amplió la paleta metálica para reconocer `rosa` pastel (`#c89282`), `platead` (`#adb4be`), `lila`/`morad` (`#9d84b8`) y `carey` metálico (`#6b4a34`); `176/176` GLB + `.blend` generados en `17 s` (`0` errores) y `176/176` previews **`900×600` PBR** en `2m 08s` con **`FIT_SUMMARY total=176 con_protrusion=0`** (`kMedian` 1.000–1.006 en modelos con aro; 19 `rimless` al aire con `over=0`).
  - **Catálogo acumulado:** **`1 354` modelos únicos** (`0` duplicados, `0` GLB faltantes, `0` previews faltantes, `0` contornos inválidos, `1 354/1 354` previews en `900×600`, peso total `87.7 MB`, máx. `78.5 KB`). Formas: `cat-eye` 545, `rectangular` 489, `cuadrado` 147, `redondo` 117, `aviador` 36, `hexagonal` 17, `wayfarer` 2, `oval` 1. Arquitecturas: `acetate_full` 628, `metal_full_wire` 376, `tr90_metal_temples` 157, `metal_semi_rimless` 97, `rimless` 38, `clubmaster` 29, `tr90_metal_bridge` 29. Tallas: S 35, M 591, L 728.
  - **Publicación Cloudflare R2 + Backend:** `2708/2708` archivos (`1 354` GLB + `1 354` previews) + `stock_manifest.json` (`1 354`) + `stock_catalog.json` (`1 354`) subidos a `gpv26` en `128.4 s` (`0` fallos), verificados en vivo; `Glassescanner-backend/app/data/stock_frames.json` actualizado a **`1 353` monturas** (`675.3 KB`; `1 417` totales en `GET /frames` con las 64 seed), `pytest` **69/69**, `ruff` 0.

- **Lote 11 cerrado y publicado con Pipeline 3D V2 (2026-12-16):**
  - **Entrada (`../Stock GPV/`):** `366` PNG en `16` grupos → **11 colecciones únicas** (`14` sublíneas contando sub-series de `DYD Retro`), **236 modelos únicos** (`209` nuevos + `27` actualizados sobre lotes previos sin duplicados). Se omitieron 5 grupos duplicados/subconjunto exacto (`G07/G08→G06`, `G09/G10→G05`, `G12→G02`) y variantes de color (`-D` en `Diamond`, plegadas a `colores_preset`).
  - **Producción V2 (`build_stock_v2.py` + `render_previews_v2.mjs`):** `236/236` GLB + `.blend` generados en `24 s` (`0` errores) y `236/236` previews **`900×600` PBR** en `2m 49s` con **`FIT_SUMMARY total=236 con_protrusion=0`** (`kMedian` 1.001–1.007 en modelos con aro; 35 nuevos `rimless` al aire con `over=0`).
  - **Catálogo acumulado:** **`1 230` modelos únicos** (`0` duplicados, `0` GLB faltantes, `0` previews faltantes, `0` contornos inválidos, `1 230/1 230` previews en `900×600`, peso total `79.6 MB`, máx. `78.5 KB`). Formas: `rectangular` 471, `cat-eye` 449, `cuadrado` 145, `redondo` 108, `aviador` 36, `hexagonal` 18, `wayfarer` 2, `oval` 1. Arquitecturas: `acetate_full` 628, `metal_full_wire` 335, `tr90_metal_temples` 95, `metal_semi_rimless` 88, `rimless` 36, `tr90_metal_bridge` 29, `clubmaster` 19. Tallas: S 30, M 543, L 657.
  - **Publicación Cloudflare R2 + Backend:** `2460/2460` archivos (`1 230` GLB + `1 230` previews) + `stock_manifest.json` (`1 230`) + `stock_catalog.json` (`1 230`) subidos a `gpv26` en `113.5 s` (`0` fallos), verificados en vivo; `Glassescanner-backend/app/data/stock_frames.json` actualizado a **`1 229` monturas** (`613.5 KB`; `1 293` totales en `GET /frames` con las 64 seed), `pytest` **69/69**, `ruff` 0.

- **Lote 10 cerrado y publicado con Pipeline 3D V2 (2026-12-16):**
  - **Entrada (`../Stock GPV/`):** `322` PNG en `28` grupos → **21 colecciones únicas**, **180 modelos únicos** (`141` nuevos + `39` actualizados sobre lotes previos sin duplicados). Se omitieron 8 grupos subconjunto exacto (`G14/G17→G09`, `G15/G18→G11`, `G22→G06`, `G25→G04`, `G16/G19→G12`), `G23` (duplicado de `G01` `Vintage Louvre`), 35 láminas de variantes de color en `G13` (plegadas a `colores_preset`) y 2 duplicados internos (`EV-16301`, `91777`).
  - **Producción V2 (`build_stock_v2.py` + `render_previews_v2.mjs`):** `180/180` GLB + `.blend` generados en `34 s` (`0` errores) y `180/180` previews **`900×600` PBR** en `1m 58s` con **`FIT_SUMMARY total=180 con_protrusion=0`** (`kMedian` 1.001–1.005).
  - **Catálogo acumulado:** **`1 021` modelos únicos** (`0` duplicados, `0` GLB faltantes, `0` previews faltantes, `0` contornos inválidos, `1 021/1 021` previews en `900×600`, peso total `67.1 MB`, máx. `78.5 KB`). Formas: `rectangular` 400, `cat-eye` 380, `cuadrado` 127, `redondo` 84, `aviador` 15, `hexagonal` 12, `wayfarer` 2, `oval` 1. Arquitecturas: `acetate_full` 601, `metal_full_wire` 212, `tr90_metal_temples` 87, `metal_semi_rimless` 71, `tr90_metal_bridge` 29, `clubmaster` 20, `rimless` 1. Tallas: S 18, M 435, L 568.
  - **Publicación Cloudflare R2 + Backend:** `2042/2042` archivos (`1 021` GLB + `1 021` previews) + `stock_manifest.json` (`1 021`) + `stock_catalog.json` (`1 021`) subidos a `gpv26` en `103.9 s` (`0` fallos), verificados en vivo; `Glassescanner-backend/app/data/stock_frames.json` actualizado a **`1 020` monturas** (`508.5 KB`; `1 084` totales en `GET /frames` con las 64 seed), `pytest` **69/69**, `ruff` 0.

- **Lote 9 cerrado y publicado con Pipeline 3D V2 (2026-12-16):**
  - **Entrada (`../Stock GPV/`):** `277` PNG en `30` grupos → **24 colecciones únicas**, **201 modelos únicos** (`171` nuevos + `30` actualizados sobre lotes previos sin duplicados). Se omitieron 5 grupos duplicados exactos (`G18→G16`, `G20→G17`, `G21→G19`, `G23→G05`, `G30→G02`), 1 subconjunto exacto (`G19→G11`, `Esports`) y 1 página de texto repetida (`G14-p04`, `Ruleta Flex`).
  - **Producción V2 (`build_stock_v2.py` + `render_previews_v2.mjs`):** `201/201` GLB + `.blend` generados en `41 s` (`0` errores) y `201/201` previews **`900×600` PBR** en `2m 46s` con **`FIT_SUMMARY total=201 con_protrusion=0`** (`kMedian` 1.001–1.005).
  - **Catálogo acumulado:** **`880` modelos únicos** (`0` duplicados, `0` GLB faltantes, `0` previews faltantes, `0` contornos inválidos, `880/880` previews en `900×600`, peso total `57.8 MB`, máx. `78.5 KB`). Formas: `rectangular` 358, `cat-eye` 317, `cuadrado` 112, `redondo` 76, `hexagonal` 11, `aviador` 4, `wayfarer` 1, `oval` 1. Arquitecturas: `acetate_full` 549, `metal_full_wire` 155, `tr90_metal_temples` 67, `metal_semi_rimless` 66, `tr90_metal_bridge` 29, `clubmaster` 13, `rimless` 1. Tallas: S 17, M 382, L 481.
  - **Publicación Cloudflare R2 + Backend:** `1760/1760` archivos (`880` GLB + `880` previews) + `stock_manifest.json` (`880`) + `stock_catalog.json` (`880`) subidos a `gpv26` en `93.0 s` (`0` fallos), verificados en vivo; `Glassescanner-backend/app/data/stock_frames.json` actualizado a **`879` monturas** (`438.0 KB`; `943` totales en `GET /frames` con las 64 seed), `pytest` **69/69**, `ruff` 0.

- **Pipeline 3D V2 (estándar `TG 629 Pasta`) ejecutado sobre los 708 modelos de Lotes 1–8 + publicación R2 + actualización backend (2026-12-16):**
  - **Generador oficial versionado (`../stock_publish/build_stock_v2.py`):** sustituye a los scripts temporales `build_batch7/8.py`. Construye marcos en metros (`1 mm = 0.001 m`) con aros BMesh de perfil plano-biselado y mayor volumen en ceja, silueta `cat-eye` alada continua, unión exacta `Endpiece`↔`Rim`↔`Hinge`↔`Temple` (0 mm de separación), varillas esculpidas con pala anatómica y `CoreWire` metálico visible en cristal, plaquetas moldeadas (acetato) o de silicona con brazo metálico (`metal_full_wire`, `metal_semi_rimless`, `clubmaster`, `rimless`), material/color/transparencia base derivados de la ficha (`Frame_Primary`, **171 cristal translúcido**, **538 sólido/metal**) y `lensContours` `2 × 32` normalizados de la abertura interior real. `tg-629-pasta` queda protegida intacta y sus contornos `2 × 26` + preview `900×600` oficial quedaron sincronizados en `../output/stock_catalog.json` / `stock_manifest.json`.
  - **Regeneración completa Lotes 1–8:** **708/708** GLB y `.blend` regenerados en `1m 19s` (`0` errores). Peso total de los 709 GLB bajó de **465 MB a 46.5 MB** (`24.2–78.5 KB` por modelo, ~10× más livianos). Arquitecturas preservadas: `acetate_full` 444, `metal_full_wire` 103, `tr90_metal_temples` 67, `metal_semi_rimless` 52, `tr90_metal_bridge` 29, `clubmaster` 13, `rimless` 1.
  - **Previews V2 (`../stock_publish/render_previews_v2.mjs`) y empalme 3D 1 a 1:** renderizadas **708/708** previews **`900×600` PBR** sobre fondo blanco `#ffffff` con el mismo motor Three.js (`studioEnvironment.js` + `GlassesGLB.js`) respetando color/acabado/transparencia reales (y lentes sutiles en `rimless`). En la verificación de empalme sobre los 708 modelos: **`FIT_SUMMARY total=708 con_protrusion=0`** (`kMedian` 1.000–1.005). Con `tg-629-pasta`, `../output/previews/` suma **709/709 en `900×600`**.
  - **Publicación en Cloudflare R2 (`../stock_publish/upload_r2.cjs`):** `1418/1418` archivos (`709` GLB + `709` previews `900×600`) + `stock_manifest.json` (`frameColor: "cristal"` propagado, 0 contornos faltantes) + `stock_catalog.json` subidos en `75.9 s` con **0 fallos** (`https://pub-9fd7d31949dc4d839bbb290539c36b49.r2.dev`).
  - **Backend (`../Glassescanner-backend`):** `app/data/stock_frames.json` regenerado (`708` monturas, `352.5 KB`, con `color` base real, `material: "mixto"` para `clubmaster`/`tr90_metal_*` y hashes `?v=` actualizados de previews `900×600`); `app/expert/rules.py` añade `"hexagonal"` a `CONTRASTE`/`EVITAR` con test `test_hexagonal_contrast_scoring`. `pytest` **69/69**, `ruff check .` **0 errores**.
  - **Frontend (`fsg`) gate 100 % en verde:** `oxlint` 0, `eslint` 0, `stylelint` 0, `tsc --checkJs` 0, `vitest` **150/150**, `vite build` OK, `validate:glb` 8/24 (16 `PENDIENTE`), `validate:pwa` OK, `test:pose` 16/16, `test:alignment` 19/19, `test:e2e` **14/14**.

- **Auditoría técnica completa — publicación R2/Render/Vercel, gate y barrido de empalme por arquitectura (2026-12-16):**
  - **Repos y producción verificados:** `fsg` en `HEAD 0080aec` (sincronizado con `origin/main`) y `Glassescanner-backend` en `HEAD aa956e1` (sincronizado con `origin/main`). Producción en vivo: `https://glassescanner-backend.onrender.com/health` (`200 ok`, `v0.2.1`, `db: true`), `GET /frames` devuelve **772 monturas** (**708 stock** + 64 seed; `tg-629-pasta` vive solo como `F53`, 0 stock sin `imagen_url`), y `https://grupoprismavision.vercel.app/catalogo` responde `200` con CSP habilitada para `r2.dev` (`img-src` y `connect-src`).
  - **Publicación en Cloudflare R2 (`gpv26`, `https://pub-9fd7d31949dc4d839bbb290539c36b49.r2.dev`):** auditoría HTTP HEAD 1 a 1 sobre los 709 modelos → **709/709 GLB** (`200`, `model/gltf-binary`, 0 discrepancias de tamaño frente a `../output/`, máx. `768 KB`), **709/709 previews** (`200`, `600×400`, fondo blanco `#ffffff`, 0 discrepancias frente a `../output/previews/`), `stock_manifest.json` (`200`, 709 entradas, idéntico a local) y `stock_catalog.json` (`200`, 709 entradas, idéntico a `../output/stock_catalog_web.json`), con CORS para `https://grupoprismavision.vercel.app`.
  - **Gate completo re-verificado (100 % en verde tras fixes del 2026-12-16):** front `oxlint` 0, `eslint` 0, `stylelint` 0, `tsc --checkJs` 0, `vitest` **150/150** (23 archivos), `vite build` OK (`783 ms`), `validate:glb` 8 formas / 24 modelos (16 `PENDIENTE`), `validate:pwa` OK, `test:pose` 16/16, `test:alignment` 19/19, `test:e2e` **14/14**; backend `pytest` **68/68** y `ruff check .` 0 errores.
  - **Cierre del empalme lente–aro en TODAS las arquitecturas del stock (45 muestras sobre los 16 layouts de nodos):**
    - `collectFrontRimVertices` en `src/components/tryon/GlassesGLB.js` se amplió a `/(rim|nylon|browbar)/i` y `dropOuterOnlySectors` usa `Math.min(median * 0.3, minTube * 1.5)` para no descartar hilos finos `Nylon_*` ni alambres inferiores `WireRim_*`.
    - Resultado verificado: **708/708** modelos con aro (aro completo `Rim_*` 643, semi al aire `BrowRim_*`+`Nylon_*` 52, `clubmaster` `BrowBar_*`+`WireRim_*` 13, y `Join Kids`/`Priss Kids`) pasan a `kMedian` **0.999–1.008** y **0 sectores con protrusión** (ej. `host-hs100002` `k=1.006`, `dixis-di126002` `k=1.008`, `ocean-oc23005` `k=1.004`, `american-am001` `k=1.004`, `master-mt8602` `k=1.003`). El único `rimless` (`diamond-dm020`) usa su contorno del manifiesto.
    - También se añadió `"hexagonal"` a `SHAPES` en `src/lib/stockCatalog.js` y se actualizaron `e2e/fixtures.js` + `e2e/scanner.spec.js` (monturas con `stock: true`, mock de `**/stock_catalog.json` y umbral `< 58 %` acorde a `selectCompatibleRecs`).
  - **Diferencias verificadas entre Vía A (708 modelos de lotes 1–8) y Vía B (`tg-629-pasta` / `F53`):**
    - **Modelado:** `tg-629-pasta` fue esculpida a mano sobre la silueta real de su foto (Catmull-Rom 52 pts, bisel alado `lift 0.138`, cristal humo translúcido con alma metálica visible, `78.5 KB` / `4 348` tris). Los 708 modelos por lotes son paramétricos (`build_batch7/8.py`, ~32k tris, `483` geometrías únicas por bbox de piezas y `328` modelos compartiendo geometría exacta en `102` grupos; `cat-eye` con ala muy suave `lift 0.036`; pequeña separación visual en el codo `Endpiece`↔`Rim`).
    - **Previews:** las 709 previews de R2 (`../stock_publish/render_previews.py`, Blender Workbench `600×400`, fondo blanco) pintan todos los aros en negro mate oscuro (incluso cristal/carey/pastel y la copia R2 de `tg-629-pasta`; en la app `F53` usa la preview local translúcida `900×600`).
    - **Inconsistencias menores:** `tg-629-pasta` en `output/stock_manifest.json` (R2) tiene `lensContours` vacíos (no afecta a `F53`, que usa `/glasses/manifest.json` local con 2×26 pts); `src/lib/stockCatalog.js` no incluye `"hexagonal"` en `SHAPES` (solo afecta al fallback sin backend).

- **Empalme lente–aro en 3D de todos los escenarios (2026-12-16):**
  - **Diagnóstico:** el lente generado salía ~12 % mayor que la abertura real
    del aro (`kMedian ≈ 0.88`, protrusión en ~30 de 72 sectores). Causa: el
    `lensContours` del manifiesto está normalizado por el ancho frontal completo
    (`targetWidth`), pero el modelo se escala contra su caja frontal (tubo del
    aro y bisagras incluidos), y el `expand` previo (1.032 acetato / 1.02 metal)
    añadía otro ~3 % sobre un contorno ya sobredimensionado.
  - **Fix (`src/components/tryon/GlassesGLB.js`):** nuevo
    `fitContourToRimOpening(pts, rimVerts)` reubica cada punto del contorno
    radialmente sobre la **abertura medida del aro** en tiempo de ejecución
    (72 sectores angulares, envolvente interior/exterior por sector, relleno
    interpolado de sectores vacíos, mediana circular de 3 que descarta remaches
    y descarte de sectores que solo traen el canto exterior del tubo). Sustituye
    al `expand`, que queda solo como base del respaldo. Incluye validaciones
    (tubo plausible, área comparable, ratios 0.6–1.6) y **fallback** al ajuste
    anterior si la medición no es fiable (muy pocos vértices, sectores vacíos,
    abertura inverosímil).
  - **`collectFrontRimVertices`** ahora devuelve `{ all, rim }`: `all` sigue
    alimentando `fitContourRimPlane` (plano Z) y `rim` (solo mallas nombradas
    `Rim_*` / `FrontRim_*`, excluye puente y plaquetas) alimenta la medición de
    la abertura; si el modelo no nombra sus aros (GLB antiguos del manifest) se
    usa `all` como respaldo.
  - **Verificación:** `fit_sector.mjs` sobre el visor real → `kMedian` 1.00–1.01,
    `maxOver ≤ 0` (sin protrusión) y `maxGap ≤ 0.01` en Dluxo, GRAZIE, Retro,
    Join Kids y TG 629. Renders frontales con **fondo azul** (8 modelos stock y
    locales) sin píxeles de fondo entre lente y aro: el fino filo blanco que se
    veía era el canto interior del aro iluminado, no un hueco.
  - **Gate:** `oxlint` 0, `eslint` 0, `stylelint` 0, `tsc --checkJs` 0,
    `vitest` **150/150**, `vite build` OK, `validate:glb` 8/24 con atribución,
    `validate:pwa` OK, `test:pose` 16/16, `test:alignment` 19/19;
    `test:e2e` **7 failed / 7 passed** (los mismos 7 preexistentes: fixtures
    que solo mockean F01/F17/F27 y no `**/stock_catalog.json`).

- **Calibración de fotos difíciles (`testbadpics`), encaje 3D de lentes y posición/escala inicial en probador (2026-12-09):**
  - **Posición y escala inicial en Pasos 3, 4 y 6 (`src/components/tryon/Frame3D.js`):**
    - Se fijó `BASE_TRYON_SCALE = 1.1` (+10% neto tras probar +15% y reducir −5%) y `BASE_TRYON_OFFSET_Y = -0.14` proporcional a `ipdPx` para bajar las gafas desde la línea de las cejas hacia el puente nasal, manteniendo `Tamaño` (`100%`) y `Altura` (`0%`) centrados en la UI.
    - Para selfies gran angular muy cercanos (donde `tPx / Math.min(cw, ch) > 0.56` entre las sienes `234`/`454`, como `2.jpeg`), se aplica `closeUpScale = 0.9` (−10% exclusivo para ese encuadre) en Informe (Paso 3), Ver monturas (Paso 4) y Probador 3D (Paso 6).
  - **Calibración para fotos adversas (`1.webp`, `2.jpeg`, `3.png`):**
    - `src/lib/imageUtils.js` (`normalizeImageFile`): fondo blanco para alfa transparente, reescalado suave hasta `minDim: 960` (máx. `2.6×`) en capturas o imágenes pequeñas y realce tonal suave si `sampleBrightness < 0.34`.
    - `src/lib/faceLandmarker.js` (`detectImageLandmarks`) conectado a `usePhotoTryOn.js` y `tryOnSnapshot.js`: umbral de detección/presencia en `0.3`, más reintentos automáticos con margen blanco (`+22%`) para selfies cerrados y recorte central (`76%`) para capturas con bordes/banners, remapeando landmarks a `[0, 1]`.
    - `src/lib/selfieCalibration.js` (`calibrateSelfieMetrics` + `selectCompatibleRecs`, probado en `src/lib/selfieCalibration.test.js`): compensa el sub-cálculo del ancho temporal en selfies cercanos (`temporal_est < 130 mm`) antes de consultar `POST /recommend`, y asegura un mínimo de 4 opciones viables (`≥ 58%`) si menos de 4 superan `70%`. En `2.jpeg`, el conteo recomendado pasó de `1/24` a `13/24 ≥ 70%` (`18` en tira de prueba). Mejoras equivalentes añadidas en `../Glassescanner-backend/app/face/geometry.py` y `../Glassescanner-backend/app/expert/rules.py`.
  - **Encaje exacto de lentes al aro en visor 3D (`GlassesGLB.js` + `FramePreview3D.jsx`):**
    - `collectFrontRimVertices` + `fitContourRimPlane` ajustan un plano óptico suave `Z(x, y)` por ojo usando la mediana de vértices frontales del 22% delantero del aro. `FramePreview3D.jsx` unificó escala a `DEFAULT_WIDTH = 1.85` con cámara `(0.70, 0.25, 2.95)`. *(El ajuste de escala/forma del contorno ya no lo hace el `expand` 1.032/1.02: desde 2026-12-16 lo hace `fitContourToRimOpening` sobre la abertura medida del aro — ver entrada superior.)*
  - **Catálogo (`canonicalFrames.js`, `sw.js`, `Catalogo.css`):**
    - `CANONICAL_OVERRIDES_BY_FRAME` asigna `nombre: "TG 629 Pasta"` y `referencia: "TG 629 Pasta"` a `F53` (`tg-629-pasta`) para su búsqueda por nombre.
    - Cache-busting `?v=2026-12-09-white`, Service Worker subido a `v11` y `.catalogo-card__visual { background: #ffffff; }` para garantizar fondo blanco en las 24 tarjetas sin cachés azules previas.
  - **Gate y E2E verificados:** `oxlint` (**0** errores/warnings), `eslint` (**0**), `stylelint` (**0**), `tsc --checkJs` (**0**), `vitest` (**22/22 archivos, 142/142 tests**), `validate:glb` (**8/24**), `validate:pwa` OK, `vite build` OK (`793 ms`), inspección visual en Playwright para visor 3D (`F01/F33/F44/F52/F53`) y E2E sobre `testbadpics` (`1.webp` 3 imgs / 13 recs, `2.jpeg` 3 imgs / 18 recs, `3.png` 3 imgs / 12 recs, `0` errores).

- **Cierre de jornada — Visor 3D completo en Catálogo, transparencia nativa `tg-629-pasta`, previews en blanco y marca `Escáner Facial` (2026-12-08):**
  - **Transparencia WebGL y previews blancos (`tg-629-pasta` + 24 modelos):** en `src/components/tryon/GlassesGLB.js` (`cloneFrameMaterial`) y `src/components/tryon/Frame3D.js` (`setFrameColor`), los materiales con `transmission > 0`, `opacity < 0.99` o `frameColor === "cristal"` en `manifest.json` se marcan como `nativeCrystal`, desactivan `transmission` (`0`) para evitar el pase opaco sobre canvas transparente y aplican alfa real (`opacity: 0.42`, `roughness: 0.05`, `clearcoat: 0.96`, `depthWrite: false`) en informe (Paso 3), Pasos 4–6 y visor 3D del catálogo. Se regeneraron las **24 previews** (`public/frames/previews/*.jpg`, `900×600`) sobre **fondo blanco puro (`#ffffff`)** con luz natural diagonal (todos en negro salvo `tg-629-pasta.jpg` en cristal humo translúcido).
  - **Visor 3D del catálogo con personalización completa:** `src/components/catalog/FramePreview3D.jsx` + `src/pages/Catalogo.jsx` / `Catalogo.css` inicia por defecto en **Negro** (`DEFAULT_FRAME_COLOR`), aplica cambios en caliente sin recargar el GLB e integra controles en línea de color de montura (`FrameColorControls`), transparencia (`0%–100%`), tipo de lente, muestras/selector de color de lente (`LENS_COLORS`), intensidad (`0%–100%`), opacidad (`2%–95%`) y `↺ Restablecer`.
  - **Color Carey (café) corregido:** en `Frame3D.js` y `GlassesGLB.js`, el aclarado hacia blanco (`lerp(0xffffff, 0.72)`) solo se aplica cuando existe un mapa de vetas (`m.map`); en tinte sólido (`forceTint: true` / `m.map === null`) se conserva el café `#5c3112` sin blanquear la montura.
  - **Controles y navegación UI:**
    - `Transparencia (0%–100%)` integrado dentro de `src/components/scanner/FrameAdjust.jsx` junto a Tamaño, Altura, Lados, Girar, Inclinación y Orientación (Pasos 4 y 6; Paso 5 mantiene su control en `.scanner__fitbar`).
    - Botón **Ver monturas →** movido a `.report-toolbar__actions` junto a **⬇ Descargar PDF** en `src/components/scanner/ScanReport.jsx` (Paso 3 en `Scanner.jsx`).
    - `src/components/layout/Navbar.jsx` / `Navbar.css`: botón de tema día/noche solo icono (sin texto Diurna/Nocturna) y toggle animado de potencia **Auto · Light · Máx** (`.power-toggle__thumb` deslizante) conectado a `useConnectionQuality`.
    - `src/components/layout/Footer.jsx` / `Footer.css`: eliminado el enlace a `/creditos-3d` y añadido al final `"Desarrollado por agencia Deploy 2026"` (`https://deploydevs.vercel.app/`, turquesa claro `#38e8d4` en modo oscuro y turquesa oscuro `#0f766e` en tema claro).
    - Marca visible reemplazada de `Glassescanner 3D` / `Glassescanner` a **Escáner Facial** en `index.html`, `public/manifest.webmanifest`, `Navbar.jsx`, `Footer.jsx`, `AppRoutes.jsx`, `ScanReport.jsx`, `usePhotoTryOn.js` y `preview-glb-mobile.html` (conservando URLs internas de backend/Mongo).
  - **Gate final verificado:** `oxlint` (**0 errores, 0 warnings**), `eslint` (**0**), `stylelint` (**0**), `tsc --checkJs` (**0**), `vitest` (**137/137** en 21 archivos), `validate:glb` (**8 formas / 24 modelos**, 0 errores), `validate:pwa` OK y `vite build` OK (`779 ms`).

- **Transparencia suave de montura (0%–100%) en Pasos 4, 5 y 6 y Visor 3D liviano en Catálogo (2026-12-08):**
  - **Transparencia cristal configurable (Pasos 4, 5 y 6):** se añadió `setFrameTransparency(pct)` / `setFrameAlpha(alpha)` en `src/components/tryon/Frame3D.js`, preservando el acabado base de cada material en `m.userData._baseFinish` y excluyendo los lentes (`o.userData?.isLens`). Al subir la barra entre `0%` (acabado sólido/original) y `100%` (transparencia cristal estilo pasta suave, `opacity` mínima `0.14`, `roughness → 0.05`, `clearcoat → 0.95`, `depthWrite: false` ≥ 25%), el cambio se aplica en caliente desde `src/hooks/usePhotoTryOn.js` (sin re-ejecutar MediaPipe) y `src/hooks/useLiveCameraTryOn.js`. La barra `Transparencia` (`0–100%`, paso `5`) quedó sincronizada en **Paso 4** (cámara y foto en `src/pages/Scanner.jsx`), **Paso 5** (`captureFit` en `Scanner.jsx`) y **Paso 6** (cámara y foto en `src/components/scanner/TryOnStudio.jsx`).
  - **Visor 3D liviano en el detalle de `/catalogo`:** se creó `src/components/catalog/FramePreview3D.jsx` (cargado de forma diferida con `React.lazy` desde `src/pages/Catalogo.jsx` para mantener `three` fuera del bundle inicial) con `OrbitControls`, centrado automático del bounding box del GLB e iluminación de estudio (`setupStudioEnvironment` + `addStudioLights`). El modal de detalle permite rotar y hacer zoom libremente sobre cada montura en solitario, pausar/reanudar auto-giro, centrar la vista o alternar entre `Visor 3D` y `Foto` (`src/pages/Catalogo.css`).
  - **Gate verificado:** `oxlint` (**0 errores, 0 warnings**), `eslint` (**0**), `stylelint` (**0**), `tsc --checkJs` (**0**), `vitest` (**137/137** en 21 archivos), `validate:glb` (**8 formas / 24 modelos**, 0 errores), `validate:pwa` OK, `vite build` OK (`1.53 s`, `FramePreview3D` `2.98 kB` diferido, `three` en chunks separados bajo `353 kB`) y verificación Playwright headless en `/catalogo` y `/scanner` (**0** errores de página).

- **Primer modelo 3D propio integrado: `cat-eye-metal-rose` (`F52`, 2026-12-08):**
  se completó el primer ciclo completo de **imagen → marco GLB** vía Blender 5.3 +
  MCP de `mcp 3D Gen` (`uv.exe --directory "…\mcp 3D Gen\blender_mcp\mcp" run
  blender-mcp` en `mcp_config.json` contra el add-on en `127.0.0.1:9876`):
  - **Carpeta de salida y fuentes:** se creó `../output/` para los `.glb`
    generados (`../output/cat-eye-metal-rose.glb`, **330.8 KB**, 15 mallas,
    10 268 triángulos, sin Draco/meshopt ni cristales horneados); la escena
    fuente vive en `../mcp 3D Gen/cat_eye_metal_rose_3D.blend` y la ficha
    técnica/contornos en `../mcp 3D Gen/pipeline/spec_cat_eye_metal_rose.json`.
  - **Construcción y materiales:** silueta cat-eye extraída por muestreo radial
    de la vista frontal de referencia y suavizada con Catmull-Rom; frente hacia
    `−Y` en Blender (`+Z` en glTF), origen en centro óptico (`rot: [0,0,0]`,
    `y: 0`, `scale: 1`). Medidas estimadas: `A ≈ 50.5 mm`, `B ≈ 43.3 mm`,
    `D ≈ 18.0 mm`, `ancho_total ≈ 134.8 mm`, `patilla ≈ 136.0 mm`. Cinco
    materiales PBR (`Rim_Pink_Enamel`, `Frame_Gold_Metal`,
    `Temple_RoseGold_Glitter` con textura 256×256 empaquetada,
    `TempleTip_Pink_Acetate` y `NosePad_Clear_Silicone`); `frameMaterials`
    restringido a `["Rim_Pink_Enamel"]` para conservar el bisel interno y
    herrajes dorados al recolorear.
  - **Registro en catálogo (`fsg`):** GLB copiado a
    `public/glasses/models/cat-eye-metal-rose.glb`; entradas `cat-eye` y
    `models.cat-eye-metal-rose` añadidas a `public/glasses/manifest.json` con
    `lensContours` de 29 puntos por ojo extraídos de la abertura interna y
    licencia `CC-BY-4.0` (`Grupo Prisma Visión`); atribución en
    `public/glasses/LICENSES.md`; mapeo `F52: "cat-eye-metal-rose"` en
    `src/lib/canonicalFrames.js` (catálogo canónico sube de 22 a **23
    monturas** y **8/8 formas** completas); preview 3/4 `900×600` generada con
    `renderGLB` en `public/frames/previews/cat-eye-metal-rose.jpg` y `public/sw.js`
    actualizado a `v8`.
  - **Gate ejecutado tras los cambios:** `oxlint` (**0**), `eslint` (**0**),
    `stylelint` (**0**), `tsc --checkJs` (**0**), `vitest` (**137/137** en 21
    archivos), `validate:glb` (**8 formas / 23 modelos**, 0 errores),
    `validate:pwa` OK, `test:pose` (**16/16**), `test:alignment` (**19/19**),
    `build` OK (`1.10 s`, `Scanner` `96.31 kB`), `test:e2e` (**14/14**) y
    `test:pwa` (**1/1**; nota: en Windows con proxy local `HTTP_PROXY` se limpió
    la variable para `webServer` de Playwright).

- **Segundo modelo 3D propio integrado: `tg-629-pasta` (`F53`, 2026-12-08):**
  montura **TG 629 Pasta** (`DBK-7216B 54 □ 19 - 139`, cat-eye en acetato
  cristal humo translúcido con alma metálica plateada interna en varillas y
  plaquetas moldeadas).
  - **Proceso en Blender vía MCP (`execute_blender_code`):** medición de la
    silueta frontal sobre la fotografía de referencia (`679×262 px`,
    `aspect 0.3859`), lectura de medidas ópticas impresas en lente (`A = 54.0 mm`,
    `D = 19.0 mm`, `patilla = 139.0 mm`; `B = 39.0 mm`, `ancho_total = 144.3 mm`),
    construcción de aros esculpidos por BMesh con bisel superior alado y curva
    Catmull-Rom de 52 puntos, puente integrado, plaquetas moldeadas y varillas
    translúcidas con bisagra y alma metálica (`Core_Silver_Metal`) visibles en
    su interior. Frente hacia `−Y` (`+Z` en glTF), origen en centro óptico y
    verificación visual por render EEVEE frontal y 3/4.
  - **Archivos y registro:** exportada a `../output/tg-629-pasta.glb` y
    `public/glasses/models/tg-629-pasta.glb` (**78.5 KB**, 9 mallas, 4 348
    triángulos, sin Draco/meshopt ni cristales horneados; escena fuente en
    `../mcp 3D Gen/TG_629_Pasta_3D.blend`, ficha en
    `../mcp 3D Gen/pipeline/spec_tg_629_pasta.json`). Registrada en
    `manifest.json` (`frameMaterials: ["Frame_Crystal_Smoke_Acetate"]`,
    `lensContours` de 26 puntos por ojo, licencia `CC-BY-4.0`), `LICENSES.md`,
    `canonicalFrames.js` (`F53: "tg-629-pasta"`, catálogo canónico en **24
    monturas / 8 formas**), preview `900×600` en
    `public/frames/previews/tg-629-pasta.jpg` y `public/sw.js` en `v9`. En
    `Catalogo.jsx` se añadió el filtro `Cat-Eye` y se actualizó la query de
    previews a `?v=2026-12-08-3q`.

- **Ajustes exclusivos de vista móvil y tablet (`≤ 1024 px`, 2026-12-08):**
  sin modificar el diseño de escritorio:
  - **Paso 4 (`Scanner.css`):** `.scanner__montage` pasa a `display: grid` y
    `.lensctl` deja de ser `position: absolute` para ubicarse debajo de la foto
    con texto `#f8fafc` legible y `.lensctl__panel` al `100 %`; `.frameadjust`
    pasa a 2 columnas en tablet y 1 en móvil (`≤ 700 px`) con sliders a ancho
    completo y `.framecolor__swatch:not(.framecolor__swatch--auto)` a `28×28 px`
    sin comprimir el botón `Auto`.
  - **Paso 3 (`Scanner.css`):** `.report__visual` pasa a `1fr` para que la
    fotografía original y las **dos fotos generadas** ocupen el `100 %` del
    ancho; `.report__frames` pasa a 3 columnas en tablet y 2 en móvil.
  - **Acordeón (`StepGallery.css`):** `.step-gallery__content` sube de `62vh`
    a `74vh` en `≤ 1024 px`.
  - **Verificación Playwright (`vite preview`):** `scrollWidth === innerWidth`
    en `390×844` y `768×1024`, `.report__shot` al `100 %` del ancho en Paso 3 y
    `noOverlap: true` entre `.scanner__zoomwrap` y `.lensctl` en Paso 4.

- **Mejora de realismo y texturas PBR vía Blender MCP y Three.js (2026-12-08):**
  - **Motor en tiempo real (las 24 monturas):** `surfaceTextures.js` sube de
    `256 px` a **`512 px`**, incorpora cepillado metálico de doble frecuencia con
    anisotropía `0.85`, carey multicapa y acetato laminar pulido con
    `specularIntensity = 0.78` (`0.24` en mate). `studioEnvironment.js` añade
    tira diagonal de *catchlight* y piso oscuro `#020306` para definir biseles
    sin lavar el carey.
  - **Auditoría y mejora por lote en Blender MCP (`../output/`):** se auditaron
    los 22 GLB previos y se procesaron en Blender **11 modelos** que tenían `0`
    o mapas PBR incompletos (`aviador-red`, `wayfarer-moscot`,
    `wayfarer-plastic`, `rimless`, `rimless-gold`, `rimless-titanium`,
    `rectangular-cam`, `rectangular-cam2`, `cuadrado`, `wayfarer-rims` y
    `aviador`), sanitizando nodos de mallas vacías dejadas por
    `strip_lens_meshes.mjs` al importar. Se empaquetaron mapas `Roughness` +
    `Normal` (sin `baseColorTexture` para preservar el tintado dinámico de
    `applyFrameTint`), sombreado suave (`use_smooth = True`) y plaquetas
    translúcidas; quedan en `../output/` pendientes de aprobación para
    reemplazar en `public/glasses/`.
  - **Gate tras los últimos cambios:** `oxlint`/`eslint`/`stylelint`/`typecheck`
    **0**, `vitest` **137/137** (21 archivos), `validate:glb` (**8 formas / 24
    modelos**), `validate:pwa` OK y `build` OK (`674 ms`, `Scanner` `96.31 kB`).

- **Producción verificada tras el despliegue (2026-12-08):** el frontend
  `grupoprismavision.vercel.app` sirve `index-CdK0UdxU.js` /
  `index-VCcZTZTl.css` (commit `654654`) con el acordeón full-bleed, las
  flechas superpuestas y `.home-boot` global: `document.scrollWidth ===
  innerWidth` en 320, 360, 390, 414, 768, 834, 1024, 1440, 1920 y 2560, y el
  shell centrado en 1440/1920/2560. El backend `0.2.1` responde `db:true` y
  expone `/auth/login`, `/auth/me` y `/auth/logout`: login real de `admin`
  devuelve token opaco de 43 caracteres y `expires_in` 43200 (12 h),
  `/auth/me` responde 200 desde el origen de Vercel (CORS correcto) y el
  logout invalida la sesión (401 después). CSP enforcing activa sin
  violaciones en consola. Pendiente: cambiar la contraseña por defecto con
  `AUTH_ADMIN_PASSWORD` en Render.

- **Home responsive sin scroll lateral (2026-12-08):** en tablet/móvil
  (≤1024 px) el panel activo del acordeón ocupa todo el ancho
  (`margin-inline: -1rem`, nunca `100vw`, porque `.scanner` tiene 1 rem de
  padding y el scrollbar introduce overflow) y las flechas pasan a
  `position: absolute` sobre el borde del acordeón (30×54 px, 4 px de margen);
  el header y el contenido conservan 2.4 rem de padding para no quedar debajo
  de las flechas. En escritorio/wide el shell se centra con
  `width: min(1600px, 100vw - 2rem)` y
  `margin-inline: calc(50% - min(800px, 50vw - 1rem))`. El navbar añade un
  ajuste ≤380 px para que el toggle de tema no se corte en 320. El aviso de
  arranque `.home-boot` se movió de `App.css` (solo landing) a `index.css`
  (global): en `/` se mostraba sin estilos, a ancho completo y arriba. Gate:
  `lint`/`lint:eslint`/`lint:css`/`typecheck` 0, `npm test` **137/137**,
  `test:e2e` **14/14**, `build` OK; `document.scrollWidth === innerWidth` en
  320, 360, 390, 414, 768, 834, 1024, 1100, 1440, 1920 y 2560.

- **Informe técnico de fuentes y cálculos (2026-12-08):** se generó
  `../Informe-Fuentes-Datos-Glassescanner-2026-12-08.pdf` (A4, 12 páginas) para
  el cliente: arquitectura del dato, fuentes, morfometría, clasificación,
  scoring, lentes, contenido del informe, catálogo/GLB, privacidad, acceso y
  sesión, auditoría y límites. El generador reproducible vive en
  `scripts/generate_client_report.mjs` (Playwright + Chromium) y el PDF queda
  fuera del repo. Se retiraron del documento los avisos de «resultado
  orientativo / no sustituye medición presencial»: la app opera dentro de la
  óptica y el propietario decide si comparte el enlace o exige login. La
  sección 10.1 documenta la sesión real del backend (token opaco de 32 bytes,
  hash SHA-256 en `sessions`, TTL de 12 h, `Bearer` y `sessionStorage` en el
  cliente).

- **Auditoría frontend/backend (2026-12-08):** frontend `typecheck`, Oxlint,
  ESLint y Stylelint **0**, `npm test` **137/137**, `test:e2e` **14/14**,
  `build`, `test:pose`, `test:alignment`, `validate:glb` y `validate:pwa` OK,
  `npm audit` **0**. Backend Ruff **0**, mypy **0** (17 archivos), bandit **0**,
  `pytest` **65/65**. `pip-audit` deja un riesgo aceptado: `protobuf 4.25.9`
  (`PYSEC-2026-1805`) porque `mediapipe 0.10.21` exige `<5`; se corrigió el pin
  anterior `mediapipe 0.10.14`, que ya no existe en PyPI y rompía el build de
  Docker. Verificado en un venv limpio Python 3.11: instalación y 65 tests OK.
  Pendiente: migrar a la API de Tasks para poder subir protobuf a 5.29.6.

- **Galería acordeón de 6 pasos en el home (2026-12-07):** `StepGallery` envuelve
  el flujo en 6 paneles expandibles. El 1 contiene título, explicación y
  consentimiento; al aceptar se desbloquea el 2 (cámara/foto), tras el análisis
  el 3 muestra el informe inline con análisis morfométrico y corrección de forma,
  el 4 (monturas), el 5 (prueba física directa y ajuste inline con el frame del
  paso 4) y el 6 (probador 3D). Los paneles bloqueados muestran candado y los
  desbloqueados se reabren con un toque. En escritorio la galería ocupa hasta
  1600 px y las pestañas inactivas miden 54 px; en tablet/móvil solo se ve el
  panel activo con flechas de carrusel. El botón **Reiniciar prueba** está
  arriba; se retiraron del pie «Volver al resumen» y «Borrar mis fotos y
  empezar de nuevo», y el texto técnico del probador.

- **Previews 3/4 con patas abiertas y F18 sin lente horneado (2026-12-07):**
  `renderGLB` usa una cámara con `far` amplio para no recortar la profundidad
  de la montura al girarla; las previews se generan en 3/4 (900×600) y muestran
  las patas abiertas. `redondo-small` se sustituyó por la geometría de `redondo`
  (sin el cristal horneado) para «Suave Redondo Metal»; se copiaron sus
  `lensContours`. Previews y GLB llevan `?v=` y el service worker sube a v7
  para invalidar cachés.

- **Login opcional admin/gpv26\* y limpieza de feedback (2026-12-07):** el
  backend crea en Mongo `users` el usuario `admin` con hash PBKDF2-SHA256 y
  sesiones opacas de 12 h (`/auth/login`, `/auth/me`, `/auth/logout`); si Mongo
  no responde usa un almacén en memoria. El frontend añade `/login`, guarda el
  token en `sessionStorage` y muestra **Acceso/Sesión** en el navbar; no bloquea
  ninguna función pública. Se retiró la sección «¿La explicación te ayudó a
  decidir?» de monturas recomendadas y su `FeedbackBox`. Remapeo semántico:
  John Lennon → modelo `redondo`, Wayfarer Ícono → `wayfarer-plastic`, con
  previews y contornos correctos. Gate: `npm test` **137/137**, `test:e2e`
  **14/14**, backend **65/65**, Ruff 0, build y validate:glb/PWA OK.

- **Lentes fuera del GLB y sin fondo animado (2026-12-07):** se eliminaron las
  primitivas de cristal de los 15 GLB que las declaraban con
  `scripts/strip_lens_meshes.mjs`; `GlassesGLB` retira cualquier lente residual
  y genera **dos lentes planos** por montura con la forma y medidas de A/B/D.
  `setLensStyle` los recolorea y cambia opacidad en caliente (E2E `lens.spec.js`
  verifica 2 lentes y el cambio de color/opacidad). El manifest guarda
  `lensContours` extraídos de la abertura real de 19 modelos; `aviador`,
  `redondo-small` y `wayfarer-plastic` usan la silueta de respaldo. `aviador`
  se reconstruyó en Blender quitando sus 4 caras de cristal y conservando el
  marco. El efecto Ghost Fibers se retiró por completo: ni loader ni fondo
  global.

- **Previews reales, aviso de color y auditoría de formas faciales (2026-12-07):**
  cada una de las 22 monturas canónicas usa un render de su propio GLB en
  `public/frames/previews/<modelo>.jpg` (catálogo, paso 2, probador e informe),
  en lugar de la foto genérica por forma. El home añade bajo la descripción un
  aviso de que marco y lente se configuran en tiempo real en el montaje/cámara
  3D. Se auditaron las 7 formas faciales: frontend (`FORMAS`/etiquetas), selector
  de corrección y reanálisis con `/recommend`; backend `classify_face` valida los
  7 arquetipos (`23 passed`). Gate: `npm test` **137/137**, `test:e2e`
  **12/12**, build OK, `validate:glb` **22 modelos / 7 formas**, PWA OK.

- **Home narrativo y catálogo canónico (2026-12-07):** el home centra título y
  descripción de qué hace la app y dónde está cada función; el loader queda solo
  con logo/anel y **no hay fondo animado**. Se retiró el efecto Ghost Fibers.
  Se retiró la página y la ruta `/admin/frames`, su enlace en el navbar, el CSS
  exclusivo y el CRUD admin del cliente; `/piloto` conserva su propio
  `Piloto.css`. `canonicalFrames.js` limita catálogo, escáner, recomendaciones e
  informe a **22 monturas canónicas, una por GLB**, y descarta cualquier frame
  de otras fuentes (incluido F27 y cat-eye). Se eliminó el texto «Despertando el
  servidor». Gate: `npm test` **137/137**, `test:e2e` **12/12**, build OK,
  `validate:glb` **22 modelos / 7 formas**, `validate:pwa` OK.

- **Home funcional y landing en `/informacion` (2026-12-07):** el home monta
  `Scanner` directamente en fase `capture` con consentimiento inline, consejos y
  una única tarjeta de cámara/foto; la antigua landing se movió a
  `pages/Landing.jsx` y se sirve en `/informacion`. El navbar queda en
  **Catálogo · Información · Admin** (sin CTA duplicado). `useLiveCameraTryOn`
  expone `cameraOn` y «Capturar rostro» se bloquea hasta que la cámara está
  encendida; el estado en vivo distingue apagada, activa y detectando rostro.
  El E2E cubre el gate de consentimiento, la activación de cámara y la landing.
  Todas las monturas arrancan en **negro** (`DEFAULT_FRAME_COLOR` +
  `withFrameColor`): la vista inicial del probador, la sección «Ver monturas» y
  las dos fotos del informe; «Auto» recupera el color original del catálogo.
  Gate: lint/ESLint/Stylelint/typecheck 0, `npm test` **137/137**,
  `test:e2e` **12/12**, `build` OK, `validate:glb` **7 formas / 22 modelos**,
  `validate:pwa` OK. `npm audit`: 0 vulnerabilidades
  (`react-router-dom` 7.18.7, `vite` 8.4.1).

- **Catálogo de 22 GLB y color de armazón manual (2026-12-07):** se retiraron
  los 6 modelos cuyo archivo fuente ya no está en `GPV\glb`
  (rectangular-white, rectangular-adidas, cuadrado-hipster, cat-eye,
  cat-eye-9 y cat-eye-alt), con sus GLB del frontend. `manifest.models` queda en
  **22** y **7 formas** (cat-eye pendiente hasta cargar sus modelos).
  `FrameColorControls` añade una paleta + color personalizado; `Frame3D`
  recolorea el armazón en caliente con `setFrameColor` (sin reconstruir el
  SkinnedMesh), usando `baseColor` para la caché. `filterRecsForFrames` evita
  recomendaciones de formas sin modelo. Gate: lint/ESLint/Stylelint/typecheck 0,
  `npm test` **129/129**, `test:e2e` **10/10**, `build` OK, `validate:glb`
  **22 modelos / 7 formas**.

- **Vista previa + probador: umbral 70 % y solo GLB del inventario
  (2026-12-04):** `Scanner` calcula `compatibleRecs` con `score >= 70` y solo
  frames presentes en el catálogo enriquecido; el `FrameStrip`, el selector en
  vivo y la montura activa se limitan a ese conjunto (si la activa no cumple, se
  usa la mejor compatible). `applyFrameModels` descarta frames sin un `modelo`
  declarado en `manifest.models` (22), así no se coloca ninguna montura fuera de
  los GLB. Si no hay ninguna >= 70, la sección muestra un aviso y no superpone
  montura.

- **Solo GLB: sin modelos caricaturescos ni recortes 2D (2026-12-04):** se
  retiraron el armazón procedural de `Frame3D` (`buildGlassesGroup`), el dibujo
  vectorial de `GlassesOverlay` (`drawGlasses`), el motor de recortes 2D
  (`PhotoTryOn.js` y `public/tryon/`) y el selector 2D/3D. El probador (foto y
  cámara en vivo), la sección «Vista previa + probador» del catálogo y el
  informe usan únicamente GLB. Si el modelo no carga, `render()` devuelve `null`
  y la UI avisa; no hay sustituto dibujado. `buildGlbGroup` clona con
  `SkeletonUtils` porque los `SkinnedMesh` (p. ej. `rectangular-cam2`) salían
  vacíos con `scene.clone`, y `redondo-small` corrige su orientación con
  `rot [0,-90,0]` (F19/F23/F24); `redondo` y `redondo-black` ya son frontales a
  0. `wayfarer-moscot` queda con `rot [0,90,0]`; `rimless` (F57/F58/F60) con
  `rot [0,-90,0]`, `rimless-gold` (F61/F62/F64) con `[0,-90,0]` y
  `rimless-titanium` (F59/F63) se mantiene en 0 porque ya es frontal.
  (F30 usaba el antiguo por el reparto del pool). Se retiró el `oval.glb`
  antiguo (fuera de los 22 archivos del inventario): la forma `oval` apunta a
  `models/oval-specs.glb` y `manifest.models` queda en **22**. Además,
  `lib/frameStock.js` oculta **F27 Oval Clásico Metal**
  (sin stock físico) del catálogo, el probador, las recomendaciones y el informe.
  El informe espera al GLB (`whenReady`, 9 s) y compone las dos monturas reales;
  conserva el `pitch`/`roll` de la foto pero anula el `yaw` para que los lentes
  miren siempre al frente en la vista de evaluación. Verificado con MediaPipe +
  WebGL sobre una foto real y sobre un rostro 3/4. En modo ligero el informe
  mantiene el GLB (es la salida principal) con canvas/JPEG reducidos. Gate:
  lint/ESLint/Stylelint/typecheck 0, `npm test` **129/129**, `test:e2e` **10/10**,
  `build` OK, `test:pose`/`test:alignment` OK, `validate:glb` 22 modelos y
  `validate:pwa` OK.

- **Ajuste fino de la montura: posición, inclinación y orientación (2026-12-04):**
  `FrameAdjust` suma **Altura** y **Lados** (desplazamiento en fracción de IPD,
  ±25 %), **Inclinación** (cabeceo frontal/atrás, ±25°) y **Orientación** (yaw,
  ±30°: hacia dónde miran los lentes) a Tamaño y Girar.
  `src/lib/frameAdjust.js` centraliza límites y normalización
  (`clampFrameAdjust`). `Frame3D` aplica el desplazamiento, el `pitch` y el `yaw`
  sobre la pose, sin mover el oclusor craneal. Controles disponibles en el
  probador (foto y cámara en vivo) y en el catálogo, con botón **Restablecer** y
  reinicio al cambiar de montura. En vivo se invierten los ejes horizontales
  (rotación, lados y yaw) porque video y overlays se muestran en espejo. Gate:
  lint/ESLint/Stylelint/typecheck 0, `npm test` **129/129**, `test:e2e`
  **10/10**, `build` OK, `test:pose` y `test:alignment` OK, `validate:glb`
  **22 modelos** (avisos de licencia pendientes). Sin cambios en contratos HTTP
  ni en la persistencia de fotos.

- **Refactor final de realismo, centrado, navegación, reporte y orientación 3D (2026-12-01):**
  - Realismo: texturas procedurales a **512 px**, cepillado metálico curvado que
    sigue el arco del aro, rango de roughness más amplio (micro-relieve visible),
    anisotropía de metal 0.72 → 0.85, carey con menos lavado hacia blanco
    (0.68/0.72 → 0.55/0.6) y `environmentIntensity` 0.95 → 0.85.
  - Centrado: `estimatePose` añade `noseShift` (clamp ±5 % del ancho) para que el
    puente caiga sobre la nariz en rostros asimétricos; `render()` lo aplica.
  - Navegación: `usePhotoTryOn` cachea la detección (landmarks + matriz facial)
    por `preview`, así cambiar de montura/lente/opacidad no re-ejecuta MediaPipe.
  - Reporte/reescaneo: el 2.º escaneo refresca `metrics`/`recs`/`detectedShape`/
    `scanMeta` (hub y catálogo muestran los porcentajes recalculados), `MAX_SIDE`
    de montajes 1000 → 1280 y la sección 4 del informe se etiqueta «recalculada».
  - Orientación en vivo: suavizado exponencial de **posición y escala** (no solo
    rotación) con `poseSmoothing`; **cámara en modo espejo** (video + overlays con
    `transform: scaleX(-1)`, la captura sale sin espejar).
  - Gate: lint/ESLint/Stylelint/typecheck 0, `npm test` **119/119**, `test:e2e`
    **10/10**, `build` OK (`Scanner` 102.6 kB), `test:pose` **16/16**,
    `test:alignment` **19/19**, `validate:glb` **8/8**, `validate:pwa` OK.
  - Plan versionado en `PLAN_REFACTOR_FINAL.md`. Sin cambios en contratos HTTP,
    Ley 1581 ni assets GLB. Pendiente de hardware real: cámara en vivo (§5.6).

- **Calibración de colocación, escala y oclusión 3D/2D en foto y vivo (2026-11-25):**
  - `GlassesGLB.js`: UVs triplanares uniformes (`ensureBoxUVs`) para todos los
    GLB sin texturas horneadas (`cat-eye`, `rectangular`, `wayfarer`, `cuadrado`,
    `rimless` y `temples` de `aviador`); escalado por ancho del **frente óptico**
    (evita encogimiento de `oval`/`wayfarer`/`redondo` por patillas abiertas);
    pivote Z en el centro óptico de los cristales (`zAnchor`) y `clipBackZ`
    seguro por modelo detrás de cristales/bisagras (evita cortar `wayfarer`).
  - `Frame3D.js` + `useLiveCameraTryOn.js`: `estimatePose` calcula `ipd` en
    píxeles reales (`cw`, `ch`) sin deformación en fotos/videos verticales
    inclinados y usa la punta nasal (`lm[1]`) para el `pitch` de respaldo;
    `render()` aplica `Euler(-pitch, -yaw, -roll, "YXZ")` para que las tres
    rotaciones acompañen la cabeza sin invertirse (antes `yaw` y `pitch`
    giraban al revés en cámara y fotos), compensa el acortamiento proyectivo
    `cos(yaw)` y añade un oclusor craneal invisible (`depthWrite: true`,
    `colorWrite: false`) adaptado al ancho temporal (`234`/`454`); el loop en
    vivo deduplica frames repetidos de video (`currentTime`), reinicia el
    suavizado si se pierde el rostro y usa suavizado adaptativo (`0.35..0.85`)
    compartido entre landmarks y rotación (`poseSmoothing`).
  - `manifest.json`: offsets verticales anatómicos (`oval` `-0.04`, `aviador`
    `-0.06`, `redondo` `-0.02`, `rimless` `+0.02`).
  - `PhotoTryOn.js` + `usePhotoTryOn.js` + `GlassesOverlay.js` + `Scanner.css`:
    escalado 2D por `ancho_total_mm / ipd`, centrado vectorial por `(A+D)/2`
    rotado con el ángulo ocular y `display: block` en `.scanner__zoomwrap .scanner__preview`.

- **Realismo PBR de monturas y lentes — Plan A + reemplazos parciales GLB (2026-11-24):**
  el usuario confirmó `aviador.glb` (Khronos `SunglassesKhronos.glb`, CC-BY-4.0,
  commit `50d60c6`, junto con `ensureBoxUVs()` y preservación de
  `metalnessMap`/`roughnessMap` en `GlassesGLB.js`) y `oval.glb` (Innerscene
  `sunglasses-453a7394`, CC0-1.0, commit `30c18cd`, con soporte CC0 en
  `validate_glb_manifest.mjs`). Los 5 reemplazos GLB restantes quedan diferidos;
  sobre el código actual se aplicaron mejoras PBR pendientes de commit:
  - `studioEnvironment.js`: softbox cenital estrecha (5.8) + tira alta de bisel,
    laterales direccionales, acentos traseros en IBL, piso oscuro,
    `environmentIntensity` 0.95 y luces (`key` 1.45, `rim` 0.78).
  - `frameStyle.js`: menor roughness y mayor clearcoat/`envMapIntensity` por acabado.
  - `surfaceTextures.js`: carey procedural RGB con domain warping (ámbar/espresso),
    metal cepillado con `repeat: 2` y anisotropía 0.72, acetato más suave y
    `specularIntensity` 0.85 (0.35 mate).
  - `GlassesGLB.js` y `Frame3D.js`: lentes con reflejo AR (`iridescence` 0.3 /
    0.14 en sol, `ior` 1.54, `roughness` 0.025, `envMapIntensity` 1.85), mezcla
    hacia blanco en carey (0.68 horneado / 0.45 procedural) y realce IBL en
    bisagras/plaquetas (`envMapIntensity >= 1.3`).
  - `public/glasses/manifest.json`: `aviador` restringe `frameMaterials` a
    `["temples"]`; `rimless` añade `lensMaterials: ["03_-_Default"]`.

- **Cambios confirmados e informe entregado (2026-11-24):** el juego de cambios
  del 19/11 quedó confirmado por el usuario en el commit `a91cb80` (12 archivos;
  mensaje «4566», no descriptivo — ver deuda §5.7). Gate ejecutado completo:
  `lint`/`lint:eslint`/`lint:css`/`typecheck` sin hallazgos, `npm test` 118/118,
  `test:e2e` 10/10, `build` OK, `test:pose` 14/14, `test:alignment` 19/19,
  `validate:glb` 8/8 y `validate:pwa` OK; flujo real contra Render y
  `vite preview` verificados. El informe técnico se entregó como PDF A4 de
  15 páginas en `../Informe-Fixes-Glassescanner-2026-11-19.pdf` (fuera del repo,
  no versionado). Sigue pendiente la validación en hardware real de la cámara
  en vivo (§5.6). Sin cambios en contratos HTTP ni Ley 1581.
- **Escaneo sin monturas, conexión y realismo (2026-11-19):** la cámara del
  escaneo (`capture`/`captureFit`) ya no dibuja monturas: `tryState.on` solo es
  `true` en `catalog`/`tryon` y `useLiveCameraTryOn` deja únicamente los puntos
  faciales. `api.js` usa `https://glassescanner-backend.onrender.com` como
  fallback de producción (antes `http://localhost:8000`), reintenta `/analyze`
  una vez ante fallo de red y `Scanner.jsx` distingue timeout, 5xx y red, con
  botón **↻ Reintentar análisis** sobre la foto ya capturada. `ScanReport` es un
  diálogo con scroll propio (body bloqueado), toolbar sticky, cierre con Escape
  y **← Volver al resumen**; al cambiar de fase se vuelve arriba y las
  transiciones respetan `prefers-reduced-motion`. `surfaceTextures.js` genera
  grano de acetato, veta de carey, cepillado metálico y micro-grano mate
  (color/normal/roughness/clearcoat normal) y `Frame3D`/`GlassesGLB` los aplican
  sin pisar los mapas horneados de los GLB; el entorno de estudio usa softboxes
  PMREM y las lentes suben a ior 1.52/envMap 1.35. `HomeBoot` muestra el overlay
  en cada carga completa (mín. 0,9 s, máx. 12 s, contador y botón para saltar) y
  adelanta `GET /frames`. También se corrigió la revocación de object URLs en
  StrictMode, que dejaba la vista previa en negro en desarrollo.

- Frontend: build OK en ~1 s. `Scanner` = **101.4 kB**. `Three.js` se descarga
  solo al activar el 3D o al generar un montaje 3D del informe (chunks
  47/248/352 kB).
- Lint: **0 warnings**; ESLint, Stylelint y `tsc --checkJs`: **0**.
- `test`: **118/118**; `test:e2e`: **10/10**; `test:pwa`: **1/1**;
  `test:pose`: **14/14**; `test:alignment`: **19/19**.
- **MediaPipe alineado y robustez de arranque (2026-11-14):** `lib/mediapipeConfig.js`
  es la fuente única de `MEDIAPIPE_VERSION` (**1.0.1**, igual que el paquete),
  `MEDIAPIPE_WASM_URL` y `MEDIAPIPE_MODEL_URL`; `faceLandmarker.js` y
  `useLiveCameraTryOn.js` lo consumen y `mediapipeConfig.test.js` falla si la
  dependencia se actualiza sin tocar la constante. `Scanner.jsx` reintenta
  `listFrames()` cuando `wakeBackend()` resuelve, así el catálogo no queda vacío
  si Render arranca después del primer timeout. `Navbar` añade un toggle de
  datos **Auto → Ligero → Completo** (`lightweightPreference.js` +
  `useConnectionQuality`) para Safari/Firefox, que no exponen Network Information
  API; offline siempre gana. `ErrorBoundary.jsx` envuelve las rutas en
  `main.jsx` y muestra logo + recarga si falla un render (WebGL/MediaPipe/chunk).
- **GLB optimizados (2026-11-14):** `cuadrado` 2,43 → **0,50 MB** (se podaron
  10 juegos de UV sin texturas), `oval` 1,54 → **0,86 MB** (texturas planas y
  metalRough sólidas convertidas a factores) y `redondo` 1,06 → **0,49 MB**
  (dedup + texturas recompresas, conservando normal/roughness). Los tres usan
  `KHR_mesh_quantization` (soportado por `GLTFLoader`), sin Draco/meshopt, y se
  verificaron con `gltf-transform validate` + captura headless del preview:
  misma forma y materiales que antes. El resto de formas (<0,3 MB) no se tocaron.
- **Accesibilidad y actualización del PWA (2026-11-14):** `public/sw.js` ya no
  hace `skipWaiting()` al instalar; la versión nueva queda en espera y
  `components/ui/UpdatePrompt.jsx` avisa con "Actualizar / Ahora no".
  `lib/pwa.js` expone `isPwaUpdateReady()`, `onPwaUpdate()` y
  `applyPwaUpdate()` (postMessage `SKIP_WAITING` + recarga solo tras confirmar).
  En el probador, el canvas ampliable responde a Enter/Espacio con
  `role="button"` y `aria-label`, los videos tienen etiqueta, y `LensControls`
  cierra con Escape devolviendo el foco al botón, con `:focus-visible` en
  toggle, muestras y sliders. Verificado el ciclo completo con un deploy
  simulado: aviso visible, actualización y recarga sin prompt residual.
- **Materiales PBR y realismo (2026-11-14):** `frameStyle.js` expone
  `frameFinish()`/`frameMaterialProfile()` con metalness, roughness, clearcoat,
  envMapIntensity y tintStrength por acabado (metal, mixto, carey, cristal,
  mate, acetato). `GlassesGLB.applyFrameTint` tiñe todos los armazones con el
  color del catálogo usando `frameMaterials` del manifest, conserva
  normal/roughness maps y solo descarta el mapa base casi negro; acetato, carey
  y cristal pasan a `MeshPhysicalMaterial` con clearcoat, los metales quedan en
  `MeshStandardMaterial`. `studioEnvironment.js` centraliza `SRGBColorSpace`,
  ACES (exposición 0.95), PMREM de `RoomEnvironment`
  (`environmentIntensity` 0.65) y `addStudioLights()` (hemi 0.5, key neutra
  1.25, fill 0.32, rim 0.5), compartido por `Frame3D` y `renderGLB`. La familia
  de carey se oscureció (`#4a240a`/`#5c3112`/`#8a5518`) para que no se lea
  naranja. En 2D, `PhotoTryOn` conserva brillos con `luminosity` en
  acetato/carey, reconstruye el cuerpo metálico con `screen` + `multiply` y
  limita la veladura blanca con `source-atop` para no teñir el fondo. Sin
  cambios en contratos HTTP, Ley 1581 ni persistencia de fotos.
- **Preloaders, despertar de Render y modo ligero (2026-11-13):** `index.html`
  trae un preloader estático con el logo (CSS inline, sin scripts inline por
  CSP) que `main.jsx` retira tras el montaje; `components/ui/AppPreloader.jsx`
  cubre rutas (`Suspense`) y el overlay del home. `lib/api.js` expone
  `wakeBackend()` (una sola petición `GET /health` compartida, timeout 60 s,
  caché de éxito 5 min) y `HomeBoot.jsx` lo dispara al entrar al home con overlay
  saltable (mín. 0,9 s, máx. 12 s; contador visible y «Continuar sin esperar») +
  aviso flotante con reintento; `Scanner.jsx`
  también lo dispara al montar para enlaces directos. `lib/connection.js`
  + `useConnectionQuality.js` detectan save-data/2G/3G/downlink/RTT/offline y
  marcan `data-connection="light"`: se prioriza 2D, cámara a 640 px, fotos y
  JPEG reducidos, sin GLB en el informe ni precarga del escáner, y el CSS apaga
  orbes/desenfoques/animaciones. El 3D manual sigue disponible. Sin cambios en
  contratos HTTP, Ley 1581 ni persistencia de fotos.
- **Controles de lente (2026-11-13):** el montaje del paso 2 y el probador
  (cámara y foto) muestran `LensControls.jsx` sobre el preview con tres
  controles: color (paleta fija de 8 tonos + selector nativo), intensidad y
  opacidad tipo transitions. El tipo de lente fija un preset de
  `lensStyle.js`; después el usuario puede ajustar los tres valores. El cambio
  se aplica en caliente al GLB 3D (`Frame3D.setLensStyle`), al recorte 2D
  (silueta cacheada por asset+color) y al vectorial (`lensGradient`). En
  `rimless`, sin malla de cristal en el GLB, se prefiere 2D/vectorial. No hay
  persistencia ni cambios en los contratos HTTP.
- **Calibración fina del montaje 3D (2026-11-13):** el giro invertido venía de la
  matriz facial de MediaPipe, que llega en **orden fila** mientras
  `THREE.Matrix4.fromArray` lee **orden columna**; `poseFromMatrix` ahora
  transpone. El desplazamiento venía de centrar la caja completa del GLB
  (patillas y tornillos incluidos); `buildGlbGroup` centra por la caja de los
  cristales (`findLensMeshes` + `mainLensMeshes` + `boxOfMeshes`) y el manifest
  deja `y: 0` en las 8 formas. El informe y el probador de foto activan
  `ar.clipBack = true` (plano local `z = -0.15`) para recortar las patillas
  proyectadas sobre las mejillas; la cámara en vivo lo mantiene apagado. Medido
  sobre 8 rostros reales: centro de cristales a ±0,03 IPD de la línea de ojos y
  giro <1° salvo un rostro con yaw ~27° (~4°, esperado).
- **Montaje del informe corregido (2026-11-12):** la causa de la desviación no era
  el ancla sino los assets: solo `rectangular` y `rimless` son recortes frontales;
  `aviador`, `cuadrado`, `oval`, `redondo`, `wayfarer` y `cat-eye` salieron de
  fotos en 3/4 con patillas extendidas. `renderTryOnSnapshots` ahora usa el recorte
  2D solo si `hasFrontalPhotoAsset(frame)` es true; para el resto renderiza el GLB
  3D con la pose real de MediaPipe y, si WebGL/GLB fallan, cae al vectorial. El
  cat-eye ya no depende de la excepción vectorial.
- **Anclas oculares con iris (2026-11-11):** `components/tryon/landmarks.js` es la
  fuente única de `FACE_IDX` y `eyeAnchors`. `lc`/`rc` son los centroides de iris
  (468–477) cuando la malla trae 478 puntos y la IPD de iris supera el 2 % del
  ancho; si faltan, son placeholder o la malla es de 468, cae al punto medio de
  las esquinas oculares. `measureGlasses` y `estimatePose` consumen la misma
  ancla; el 3D corrige el roll con la relación de aspecto (`cw`/`ch`) para
  coincidir con el 2D. Los casos sintéticos están en `landmarks.test.js`,
  `measureGlasses.test.js` y `scripts/verify_alignment.mjs`.
- **Informe con registro visual (2026-11-09):** tras el primer escaneo, el informe
  muestra primero la foto original y después los montajes de las dos monturas con
  mejor score (`pickTopFrames` + `renderTryOnSnapshots`). Usa un único landmarker
  IMAGE compartido (`lib/faceLandmarker.js`) y JPEG en memoria que **no** entran al
  JSON ni al servidor. Estados de carga, error y aviso de rostro no detectado
  incluidos.
- **Variedad y galería del informe (2026-11-10):** `lib/frameRanking.js` ordena
  las recomendaciones y `pickTopFrames` prioriza una **forma distinta** para la
  segunda foto; si no hay otra forma, completa por score. La sección 3 del
  informe muestra las **10 primeras monturas** con foto de producto independiente
  (no montada sobre la foto del cliente). Las miniaturas viven en
  `public/frames/thumbs/` (~10 kB cada una; script `scripts/build_frame_thumbs.py`)
  y caen a `imagen_url` si faltan. Aplica solo a `mode="scan"`.
- **Recortes 2D frontales vs. fotos 3/4 (2026-11-12):** solo
  `public/tryon/rectangular-*` y `public/tryon/rimless-*` son recortes frontales.
  Los assets de `aviador`, `cuadrado`, `oval`, `redondo`, `wayfarer` y `cat-eye`
  salieron de fotos de producto en 3/4 con las patillas extendidas: al escalarlos
  sobre un rostro quedan torcidos, altos y con la patilla cruzando la sien.
  `PhotoTryOn.js` expone `hasFrontalPhotoAsset(frame)` y
  `renderTryOnSnapshots` usa esta prioridad: **recorte 2D solo si es frontal →
  GLB 3D con la pose real → vectorial de `GlassesOverlay.js` como último recurso**.
  Aplica al informe y al probador de foto. El cat-eye ya no tiene una excepción
  propia: sigue la misma regla que el resto de formas 3/4.
- **Resiliencia HTTP (2026-11-09):** `lib/api.js` usa `AbortController` (GET 12 s,
  mutaciones 20 s, `/analyze` 45 s) y reintenta una sola vez los GET
  (`health`, `listFrames`, `getFeedbackStats`) ante red caída, timeout o 5xx.
  Las mutaciones no se reintentan. `health()` valida `r.ok` y `listFrames` guarda
  el último catálogo bueno en `localStorage` (`gpv.frames.v1`, por `optica_id`)
  como respaldo ante cold start de Render o caída puntual.
- **PWA (2026-11-09):** `public/manifest.webmanifest` (standalone, iconos
  192/512/maskable y atajos a `/scanner` y `/catalogo`), iconos en
  `public/icons/`, y `public/sw.js` con navegación red-primero + shell cacheado,
  `/assets/*` caché-primero e imágenes/GLB caché-primero con refresco en segundo
  plano. `lib/pwa.js` registra el SW solo en producción; en dev se desactiva para
  no interferir con HMR. La API y los CDN no se cachean en el SW. `vercel.json`
  sirve `/sw.js` con `max-age=0` y `Service-Worker-Allowed: /`.
  `npm run test:pwa` verifica registro + recarga offline con `vite preview`.
- El E2E del probador en vivo usa la cámara falsa de Chromium
  (`--use-fake-device-for-media-stream`, `--use-fake-ui-for-media-stream`);
  MediaPipe y WebGL siguen mockeados, así que la validación real en móvil
  (permisos HTTPS, seguimiento y escala del armazón) queda pendiente.
- Telemetría de MediaPipe bloqueada en cliente (`lib/mediapipeTelemetry.js`):
  el POST a `odml.pa.googleapis.com/v1/log` respondía 403 y ensuciaba la consola;
  ahora se corta con un `Response` 200 vacío sin abrir conexión (privacidad).
- `test:pose`: **14/14**; `test:alignment`: **19/19**.
- `validate:glb`: **8/8** modelos (CC-BY-4.0 y CC0-1.0).
- **CSP enforcing (2026-11-06):** `vercel.json` ahora usa `Content-Security-Policy`
  (antes era `Content-Security-Policy-Report-Only`). Verificar en producción que no
  bloquea recursos legítimos tras el próximo deploy a Vercel.
- **Escaneo con montura corregido (2026-11-06):** el botón "Escanear con montura"
  (paso 3) no emitía ninguna petición de red porque:
  1. `StepCards` tenía `disabled={!fitReady}` y tras el paso 1 `fitFrameId` era
     `""`, dejando el botón deshabilitado.
  2. `onFitScan` solo navegaba a `captureFit` sin invocar backend.
  3. La cámara se detenía (`stopCamera()`) al navegar y no se reiniciaba.
  4. La foto del escaneo 1 se descartaba de memoria.
  Se resolvió con: `lastScanFileRef` para persistir la foto, `handleScanFit()`
  que invoca `POST /analyze` + `POST /recommend`, auto-inicio de cámara en
  `captureFit`, botón `⚡ Escanear con foto actual` y fallback de navegación
  directa en `StepCards`.
- Flujo principal (2026-11-06): asistente de **3 pasos**. Escaneo 1 sin monturas →
  cuatro cards (informe · monturas · escaneo con montura · probador virtual) →
  escaneo 2 obligatorio con la montura puesta. El informe del escaneo 2 mide **el
  ajuste de esa montura** (score, veredicto, centrado PD/IPD y motivos), no se
  compara con el escaneo 1.
- Probador virtual independiente (`TryOnStudio.jsx`): 4.ª card opcional y servicio
  alterno. Pestaña de **cámara en vivo** con armazón 3D siguiendo el rostro y
  pestaña de **foto subida o capturada** con el mismo motor **GLB**, cambio de
  montura, **tres controles de lente** (color, intensidad y opacidad con preset
  por tipo), comparar original, zoom, guardado HD y evidencia JSON. No
  requiere análisis facial ni recomendaciones; solo el catálogo (`GET /frames`).
  Si el consentimiento compartido aún no se aceptó, muestra su propio gate.
- Informe membreteado (`ScanReport.jsx`): logo y nombre, folio, fecha, tipo de
  rostro, composición, medidas y **% por forma, material, color y tipo de lente**.
  Descarga como PDF (impresión del navegador) y JSON. Se genera en el cliente.
- Compatibilidad agregada (`lib/compatibility.js`): media del score del motor por
  atributo del catálogo + probabilidad media por tipo de lente.
- Escala del 3D en vivo: sin análisis se usa IPD estándar de **63 mm** para que
  el armazón nazca a tamaño de cara; con análisis se recalcula con la IPD medida
  y el `ancho_total_mm` real.
- Registro del escaneo: forma detectada/confirmada, simetría, IPD, ancho temporal,
  puente nasal, proporciones, cejas, advertencias y top-1; se puede descargar en
  JSON. Es local: no se envía ni se guarda la foto.
- **Backend — Tie-breaker geométrico (2026-11-06):** `POST /recommend` ordenaba
  empates (scores 95-100) solo por ID alfabético → `F01` dominaba el top-1.
  Ahora usa desviación acumulada en mm (`|ancho-temporal| + |A+D-IPD| + |D-puente|`)
  como criterio secundario: la montura con mejor calce ergonómico sube al top-1
  sin alterar el esquema de la API.
- **Backend — MediaPipe dual (2026-11-06):** `geometry.py` intenta primero
  `mediapipe.tasks.python.vision.FaceLandmarker` si `app/models/face_landmarker.task`
  existe; si falla o no está, usa `mp.solutions.face_mesh.FaceMesh` (estable).
  No cambia dependencias: `protobuf 4.25.9` sigue como riesgo aceptado.
- Backend: **38/38 tests**, cobertura **91 %**; Ruff, mypy y bandit sin
  hallazgos. Único riesgo aceptado: `protobuf 4.25.9` (`pip-audit`).
- ML de forma facial: el reentrenamiento con ground truth real **no se desplegó**
  (LOO 13 %, baseline 33 %). El clasificador ML es **opt-in** (`FACE_SHAPE_ML=1`,
  desactivado por defecto) y exige confianza ≥ 0.60; la fuente primaria son las
  reglas antropométricas de `classify_face()`, validadas contra los 7 arquetipos en
  `tests/test_face_shape_validation.py`. La corrección manual en `/scanner` sigue
  siendo el mecanismo principal para el ground truth de óptico.
- Ver `../piloto-rostros/VALIDACION_FORMA_2026-10-25.md`.

## 5. Deuda conocida / próximos pasos

1. Recolectar `n≥60` casos reales de óptica con `forma_real` validada.
2. Reevaluar features (contorno de mandíbula, ángulo gonial, profundidad 3D) antes
   de volver a entrenar. No presentar accuracy no validada en la UI.
3. Recalibrar scoring solo con `n≥30` feedback real (`../RECALIBRACION.md`).
4. Decidir alcance del rebranding Grupo Prisma Visión (empresa vs. producto).
5. Validar los 24 GLB del manifest (cuantización incluida) en móvil real
   (iOS Safari / Android) antes del piloto.
6. Validar en hardware real la cámara en vivo: escala inicial del armazón,
   permisos HTTPS y seguimiento con MediaPipe/WebGL (el E2E los mockea).
7. Limpiar el historial de commits (los mensajes actuales no son descriptivos).
8. ~~Verificar CSP enforcing en producción~~: hecho el 2026-12-08; la CSP no
   bloqueó recursos en el deployment verificado.
9. **Spike MediaPipe Tasks API:** descargar `face_landmarker.task` a
   `Glassescanner-backend/app/models/`, comparar métricas contra los 30 rostros
   ground-truth en `piloto-rostros/` antes de hacer bump de `protobuf` a `>=5.29`.
10. Piloto real en óptica con `../PILOTO_30.md` y captura de feedback
    (`/scanner` → `/piloto` → `/feedback/stats`).
11. Añadir CI que ejecute `lint`, `build`, `test:pose`, `validate:glb` y
    `pytest`; hoy el gate es manual.
12. Cambiar la contraseña por defecto del login con `AUTH_ADMIN_PASSWORD` en
    Render (hoy `admin / gpv26*` está activo en producción).
13. ~~Integrar el probador del escáner con el stock~~: **hecho 2026-12-14**.
    El backend sirve 708 monturas del stock (`app/data/stock_frames.json`,
    generado por `../stock_publish/build_backend_stock.cjs`) junto al seed
    oficial en `GET /frames` (772 en total) y en el pool de `POST /recommend`;
    `Frame` añade `stock`, `modelo`, `referencia` y la forma `hexagonal`.
    `canonicalFrames.js` conserva las monturas con `stock: true`,
    `applyFrameModels` respeta su slug de modelo en R2, y `/catalogo` recupera
    «Probar con Escáner» también para el stock. Verificado con backend local +
    Playwright: `/scanner?frameId=dluxo-dl21001` y probador con el GLB del stock
    (0 errores).

14. ~~Corregir empalme lente–aro en los 52 modelos semi al aire (`BrowRim_*` + `Nylon_*`) y 13 `clubmaster`~~: **hecho 2026-12-16** (`GlassesGLB.js`).
15. ~~Reparar fixtures de `test:e2e`~~: **hecho 2026-12-16** (`e2e/fixtures.js` + `e2e/scanner.spec.js`, **14/14**).
16. ~~Poblar `lensContours` de `tg-629-pasta` en `../output/stock_manifest.json` (R2) y `"hexagonal"` en `stockCatalog.js` / `rules.py`~~: **hecho 2026-12-16**.
17. ~~Pipeline V2 estilo `TG 629 Pasta` para Lotes 1–8~~: **hecho 2026-12-16** (`../stock_publish/build_stock_v2.py` + `render_previews_v2.mjs`, 709/709 publicados en R2, 0/708 protrusión, `46.5 MB` totales). Listo como estándar base para **Lote 9 en adelante**.

## 6. Riesgos que no se deben reintroducir

- Importar `three` o `Frame3D` estáticamente en `Scanner.jsx`: rompe el code-splitting.
- Escribir la versión de MediaPipe a mano en cada hook: `lib/mediapipeConfig.js`
  es la fuente única y `mediapipeConfig.test.js` exige que coincida con el
  paquete instalado. Bundle JS y WASM de versiones distintas rompen el landmarker.
- Reemplazar un GLB sin revalidar: `gltf-transform validate`, `test:pose`,
  `test:alignment`, `validate:glb` y una captura del preview. No usar Draco ni
  meshopt sin registrar los decoders en `GLTFLoader`; la cuantización
  (`KHR_mesh_quantization`) sí es segura.
- Forzar "modo completo" sin conexión: `readConnectionInfo` deja que offline gane
  sobre la preferencia manual.
- Volver a poner `skipWaiting()` en el `install` del SW: la versión nueva debe
  esperar a que el usuario confirme en `UpdatePrompt`; activarla sola mezcla
  assets viejos y nuevos a mitad de sesión.
- Hacer clicable un canvas sin teclado: el preview ampliable usa `role="button"`,
  `tabIndex` y Enter/Espacio. Los controles del lente cierran con Escape y
  devuelven el foco al toggle.
- Duplicar `frameColorHex` o la clasificación de tintes en cada motor.
- Perder el negro inicial del probador/informe: usar `DEFAULT_FRAME_COLOR` y
  `withFrameColor` (conserva el color del catálogo en `baseColor`); «Auto» es la
  única vía para volver al color original. No reconstruir el GLB por el color.
- Duplicar la paleta o los presets de lente en cada motor: `lensStyle.js` es la
  fuente única. El tipo de lente fija color/intensidad/opacidad y el usuario
  puede ajustarlos; no reconstruir el GLB por cada cambio, usar
  `Frame3D.setLensStyle` sobre los materiales ya cargados.
- Recalcular las anclas oculares por motor: `components/tryon/landmarks.js`
  (`eyeAnchors`) es la fuente única; el 2D y el 3D deben usar los mismos centros
  de iris y el mismo fallback a esquinas.
- Subir a producción un clasificador ML sin validación externa.
- Añadir un GLB sin licencia comercial y sin atribución.
- Guardar fotos o datos biométricos sin consentimiento explícito.
- Publicar el login con la contraseña por defecto `gpv26*`: cámbiala con
  `AUTH_ADMIN_PASSWORD` en Render. El login actual es opcional y no sustituye
  todavía la autorización `X-Admin-Key` de las rutas administrativas.
- Volver a `except: pass` en rutas con I/O: los fallos deben quedar en logs
  (`logger.warning(..., exc_info=True)` o `logger.exception`).
- Dimensionar el armazón solo con métricas: la cámara en vivo debe arrancar con
  IPD estándar (63 mm) para no dibujar una montura de ~1 IPD.
- Enviar o persistir el registro del escaneo en el servidor: el registro es local
  y descargable; la foto nunca se almacena.
- Permitir telemetría de MediaPipe (`odml.pa.googleapis.com`): se bloquea en el
  cliente con `lib/mediapipeTelemetry.js`; no añadir ese host al CSP.
- Duplicar `FORMAS`/`FORMA_LABEL`: viven en `lib/faceLabels.js`.
- Habilitar el escaneo con montura sin confirmar la prueba física: el paso 3 es
  obligatorio y debe seguir bloqueado hasta que el cliente se ponga la montura.
- Ordenar `POST /recommend` solo por `(-score, frame_id)`: los empates deben usar
  el tie-breaker geométrico (`dev_prop + dev_pd + dev_bridge`) para que el top-1
  refleje el mejor calce real.
- Descartar la foto del escaneo 1: `lastScanFileRef` la mantiene en memoria para
  re-análisis inmediato en el escaneo con montura; no borrarla antes de ese paso.
- Usar un recorte 2D en 3/4 para superponerlo sobre un rostro frontal: el motor
  de recortes 2D se retiró; no reintroducirlo sin validar los assets sobre un
  rostro real.
- Reintroducir el armazón procedural (`buildGlassesGroup`), el dibujo vectorial
  (`drawGlasses`) o los recortes 2D (`PhotoTryOn`/`public/tryon`): se retiraron de
  toda la app. Si el GLB no está disponible, `render()` devuelve `null` y la UI
  avisa; no dibujar un sustituto. El informe espera al GLB real antes de componer
  cada montaje.
- Mostrar una montura que no esté en los 24 GLB del manifest (`manifest.models`)
  o que no se tenga físicamente: el probador/informe solo deben usar los modelos
  declarados y `lib/frameStock.js` excluye las monturas sin stock (F27). No
  reintroducir `oval.glb` ni modelos fuera de `models`; los 709 del stock viven
  en `../output` y no se muestran hasta que exista su mapeo canónico.
- Clonar GLB con `scene.clone`: los `SkinnedMesh` (p. ej. `rectangular-cam2`)
  conservan el esqueleto original y se renderizan vacíos. Usar
  `SkeletonUtils.clone` en `buildGlbGroup`.
- Añadir un modelo con `rot` sin validar: `redondo-small` necesitaba `-90°` en Y
  y salía de perfil. Revisar el GLB en el probador antes de sumarlo al pool.
- Volver a hornear el lente en el GLB: los 24 modelos del manifest (y los 709
  del stock) son solo marco; el cristal lo genera `GlassesGLB` y lo controla
  `setLensStyle`. `buildGlbGroup` retira cualquier malla de lente residual antes
  de medir.
- Pasar la matriz facial de MediaPipe a `Matrix4.fromArray` sin transponer:
  llega en orden fila y Three.js la lee en columna, así que yaw/pitch/roll salen
  invertidos y la montura gira al revés (hasta ~20°). `poseFromMatrix` transpone
  siempre; los tests de pose deben construir matrices row-major.
- Centrar el GLB por la caja completa (patillas, tornillos): desplaza el centro
  óptico hasta 0,48 IPD. Se centra por la caja de los cristales y se descartan
  los meshes pequeños con `mainLensMeshes`; si no hay cristales declarados, se
  conserva la caja completa como respaldo.
- Cachear la API o los CDN dentro del service worker: `public/sw.js` solo maneja
  recursos estáticos del mismo origen. El catálogo ya tiene caché en `localStorage`
  y los CDN cambian de versión; interceptarlos produce respuestas obsoletas.
- Registrar el SW en desarrollo: `lib/pwa.js` solo lo hace en producción para no
  romper el HMR de Vite.
- Bloquear el home esperando a Render: el overlay de `HomeBoot.jsx` se puede
  saltar y expira a los 12 s; el aviso flotante con reintento es la única señal
  que debe quedar si el backend sigue frío. No volver a mostrarlo una sola vez
  por sesión ni a recortarlo a 2,8 s: el cold start de Render puede tardar más.
- Encender el try-on en la cámara de `capture`/`captureFit`: el escaneo facial y
  el escaneo con montura física solo capturan la foto y dibujan puntos faciales.
  `tryState.on` debe seguir limitado a `catalog`/`tryon`.
- Volver a `http://localhost:8000` como fallback de producción en `api.js`: sin
  `VITE_API_URL`, el deploy mostraba el error rojo de conexión. El fallback es el
  backend real de Render.
- Revocar un object URL en el cleanup de un efecto que depende del preview:
  StrictMode simula el desmontaje y deja el `<img>` sin cargar (vista previa
  negra). Se revoca la URL anterior cuando llega una nueva, no en el cleanup.
- Pisar el mapa base de un GLB que ya trae textura: `applySurfaceDetail` solo
  rellena los mapas ausentes; `forceMap` queda para geometría propia, no para los
  GLB del catálogo.
- Añadir scripts inline al preloader estático de `index.html`: la CSP de
  `vercel.json` no los permite. El preloader usa solo CSS inline y el logo
  `/icons/icon-192.png`.
- Descargar GLB/Three.js o precargar `Scanner.jsx` en modo ligero: `lightweight`
  debe reducir cámara/fotos/JPEG y desactivar la precarga. No puede omitir la
  montura: el probador usa GLB en ambos modos y el informe mantiene sus dos
  montajes GLB con canvas y JPEG reducidos.
- Ignorar `lightweight` en los hooks de cámara/foto: `useLiveCameraTryOn` pide
  640 px y `usePhotoTryOn` reduce canvas y calidad JPEG; mantener esos límites
  evita volver a penalizar a los dispositivos lentos.
- Duplicar luces, exposición o entorno entre `Frame3D` y `renderGLB`: la
  iluminación vive en `studioEnvironment.js` (`setupStudioEnvironment` +
  `addStudioLights`). Una key cálida o un `environmentIntensity` alto lavan el
  carey y lo vuelven anaranjado.

## 7. Modelado de marcos (stock por lotes + handoff a Antigravity con Blender MCP)

> **Cambio de responsable.** El modelado de marcos nuevos ya **no lo dirige
> OpenCode**. A partir de esta entrega lo conduce **Antigravity** (Opus y
> Gemini) contra el MCP de Blender. OpenCode solo deja documentados el entorno,
> el contrato y los criterios de aceptación; no ejecuta la escena ni genera
> modelos. Los tokens diarios del agente anterior están por expirar: este
> apartado es la fuente de verdad para continuar sin contexto previo.

**Estado vigente (2026-12-14).** En §7 conviven dos vías y **no son
intercambiables**:

- **Vía A · Stock por lotes (activa, §7.8).** La producción real del cliente se
  hace en Blender 5.3 headless, un lote por tanda de láminas, y sale a
  `..\output\` + `..\output\stock_catalog.json`. No toca `fsg`, no usa el MCP y
  no registra `Fxx`. **Es la vía del agente de stock.**
- **Vía B · Montura individual (referencia, §7.3–7.7).** Solo se usa cuando el
  usuario pide integrar una montura concreta al catálogo de la app (manifest,
  backend, `canonicalFrames`, previews y gate completo). El MCP interactivo y
  el análisis de una sola imagen aplican aquí.

Regla de lectura: si la tarea es «lote», «stock», «700+ modelos» o «láminas», ir
directo a §7.8 e ignorar el gate por modelo de §7.3 fase 4. Si la tarea es
«integrar esta montura al probador», usar §7.3–7.7. Ante duda, preguntar antes
de mezclar ambas.

### 7.1 Objetivo

Convertir una imagen de montura (foto de producto, render o boceto) en un
**GLB de marco real** integrado al catálogo canónico, no en un modelo
decorativo. El resultado debe sostener el flujo completo: catálogo, escáner,
recomendador, probador 3D e informe.

### 7.2 Entorno y herramienta

| Pieza | Ruta / dato |
|---|---|
| MCP de Blender | `C:\Users\USUARIO\Desktop\mcp 3D Gen\blender_mcp` |
| Add-on (zip) | `...\mcp 3D Gen\addon_build\mcp-1.0.0.zip` |
| Puente Blender ↔ MCP | TCP `localhost:9876` (host/puerto en preferencias del add-on) |
| Blender | 5.3 en `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`; el add-on interactivo solo hace falta para la vía B |
| Pipeline de análisis | `...\mcp 3D Gen\pipeline` |
| Modelos de trabajo | `...\mcp 3D Gen\*.blend` (fuera del repo) |

Antes de la primera llamada: ejecutar `enable_online_access.py` (habilita
*Allow Online Access*; el add-on necesita abrir el socket TCP) y confirmar que
el add-on está corriendo. Si la conexión falla, no es un problema de modelado:
revisar add-on, puerto y firewall.

Herramientas del MCP: `execute_blender_code` (todo el modelado),
`get_objects_summary` / `get_object_detail_summary` (estado real antes de
tocar), `render_viewport_to_path` y `render_thumbnail_to_path` (previews),
`get_screenshot_of_window_as_image` (revisión visual), `search_api_docs` /
`get_python_api_docs` (API de Blender).

**Trampa conocida:** `pipeline/generar_modelo.py` construye geodas y huevos
volcánicos. Sirve como patrón de lectura del JSON de análisis, **no** se
reutiliza para gafas: un marco exige aros, puente, patillas, plaquetas y
contornos reales.

**Bootstrap del workspace 3D:** `C:\Users\USUARIO\Desktop\mcp 3D Gen\AGENTS.md`
resume las dos vías (stock headless y montura individual con MCP), los
prerrequisitos y el primer paso, y remite aquí como contrato. Si el agente abre
esa carpeta en lugar del repo, ese es el archivo que debe leer.

### 7.3 Flujo obligatorio de la vía B (4 fases con checkpoint)

> Solo para integrar una montura a `fsg`. Un lote de stock **no** pasa por este
> flujo: su cierre está en §7.8 punto 6.

**Fase 0 · Ficha técnica antes de modelar**

- Fijar A (ancho de lente), B (alto de lente), D (puente) y ancho total del
  frente, en mm. Son las medidas que el backend expone como `A_mm`, `B_mm`,
  `D_mm` y `ancho_total_mm` y que el frontend usa en `lensLayout` para generar
  los lentes y en `rules.py` para el calce.
- Coherencia obligatoria: `ancho_total_mm ≈ 2·A + D + extremos`. Si la suma no
  cierra, los lentes generados quedan descentrados aunque el GLB se vea bien.
- Si la imagen no trae medidas, se derivan por proporciones del catálogo y se
  marcan como **estimadas** en el reporte. No inventar medidas sin registrarlo.
- Identificar la forma (una de las 8 de `manifest.json`; `cat-eye` sigue sin
  modelos) y el material/acabado (`acetato`, `metal`, `mixto`, `carey`,
  `cristal`, `mate`).

**Fase 1 · Análisis de la imagen**

```powershell
python "C:\Users\USUARIO\Desktop\mcp 3D Gen\pipeline\analizar_imagen.py" `
  "C:\ruta\imagen.png" `
  "C:\Users\USUARIO\Desktop\mcp 3D Gen\pipeline\analisis_<modelo>"
```

- Revisar `analisis_<modelo>.json` (`imagen`, `metricas`, `vision{modelo,texto}`)
  y los paneles PNG: silueta, aspecto, paleta dominante, densidad de bordes y
  texto de visión.
- Traducir a una **spec de montura**: forma, contorno por lente, espesor de aro,
  puente, patillas, plaquetas, material y colores.
- Si la imagen es 3/4 o trae patillas extendidas, **no** usarla para el contorno
  frontal: reconstruir el aro por simetría o pedir vista frontal, y anotarlo.
- Si OpenRouter no responde, se permite describir la imagen a mano en la spec
  (qué es, forma, material, colores con hex) y dejar constancia.

**Fase 2 · Construcción en Blender (vía `execute_blender_code`)**

- Sistema de unidades: 1 unidad Blender = 1 m. Medir en metros (140 mm =
  `0.14`), no en píxeles.
- Orientación: el frente de la montura mira a **−Y en Blender**; el exportador
  glTF lo lleva a **+Z**, que es el frente que mira la cámara de Three.js.
  Confirmarlo en el primer render del probador: si sale de espaldas o de perfil,
  corregir con `rot` (`[0,180,0]`, `[0,-90,0]`, …) y dejarlo escrito, como ya
  pasó con `wayfarer-moscot`, `rimless` y `redondo-small`.
- Origen en el **centro óptico** del frente: X = eje de simetría, Y = línea
  central de los lentes (`y: 0` en el manifest), Z = plano frontal del aro.
- Aros, puente, patillas y plaquetas con malla real: usar `Bevel`, `Solidify`,
  `Subdivision` con crease y **aplicar modificadores y escala** antes de
  booleanos. Evitar geometría de una sola cara sin espesor.
- Presupuesto: ~8–15k triángulos el frente y 2–4k por patilla; peso objetivo
  **< 1 MB** por GLB (el validador avisa desde 3 MB).
- **Sin cristales**: prohibido hornear lentes. Si el modelo base los trae,
  quitarlos antes de exportar (`scripts/strip_lens_meshes.mjs`).
- Materiales: nombres estables y todos declarados en `frameMaterials` (el
  tintado `applyFrameTint` solo toca esos). Mantener texturas/normal/roughness
  existentes; `applySurfaceDetail` solo rellena mapas ausentes.
- Sin Draco ni meshopt. La cuantización (`KHR_mesh_quantization`) se aplica
  después con `gltf-transform` y se revalida, como los GLB de 2026-11-14.

**Fase 3 · Exportar y registrar**

- Guardar `<modelo>.blend` en `C:\Users\USUARIO\Desktop\mcp 3D Gen\` (fuera del
  repo) y exportar el GLB a `fsg/public/glasses/models/<modelo>.glb` con
  `bpy.ops.export_scene.gltf(filepath=..., export_format="GLB",
  use_selection=True, export_apply=True)`.
- Añadir `models.<modelo>` en `public/glasses/manifest.json` con: `file`,
  `forma`, `rot`, `y`, `scale`, `lensMaterials: []`, `frameMaterials`,
  `frameMaterial`, `lensOpacity`, `lensContours`, `title`, `author`,
  `source_url`, `license`, `version`.
- `lensContours`: un array por lente, 24–28 puntos `[x, y]` normalizados al
  ancho del frente (referencia de los modelos actuales: x ≈ ±0.44, y ≈ ±0.17),
  origen en el centro óptico, `y` positivo hacia arriba. Extraerlos de la
  **abertura interna del aro** (la app expande el contorno un 4 %), no del borde
  exterior ni a ojo.
- Catálogo: un GLB nuevo solo aparece si además existe el frame en el backend y
  el mapeo `Fxx → modelo` en `src/lib/canonicalFrames.js`. Sin ese mapeo el
  modelo queda huérfano.
- Si se reemplaza un modelo existente: subir `version`, el `?v=` de previews en
  `canonicalFrames.js` y, si cambian assets cacheados, la versión de
  `public/sw.js`.
- Licencia: obra propia → documentarla en `public/glasses/LICENSES.md` y
  `/creditos-3d`. Imagen de terceros → solo CC0 / CC-BY-4.0 con atribución;
  `PENDIENTE` bloquea el uso comercial.

**Fase 4 · Verificación (sin excepciones)**

- `gltf-transform validate` del GLB y carga real en el probador.
- `npm run validate:glb` (sin GLB huérfanos y con entrada en `LICENSES.md`).
- `npm run test:pose`, `npm run test:alignment`, `npm test`,
  `npm run test:e2e`, `npm run build`.
- Preview 3/4 a 900×600 → `public/frames/previews/<modelo>.jpg` y miniatura en
  `public/frames/thumbs/`; aro de frente y patillas abiertas.
- Captura en el probador a 320, 390, 768 y 1440: escala por IPD, centrado,
  ausencia de lentes horneados y cero scroll lateral.

### 7.4 Reglas duras

- Una montura = un GLB = una entrada canónica. No duplicar modelos ni mostrar
  frames fuera de `manifest.models`.
- No hornear lentes, fondos ni sombras: el cristal, el color y la opacidad los
  genera `GlassesGLB` (`setLensStyle`).
- No escalar a ojo en el manifest: `scale` solo corrige un export en unidades
  distintas y debe documentarse.
- No cerrar una entrega si el anclaje (`test:pose`, `test:alignment`) o la
  escala (A/B/D coherentes con el GLB) fallan, aunque el render se vea bien.
- No usar imágenes de terceros sin licencia comercial verificable.

### 7.5 Checklist de aceptación (vía B)

> Un lote de stock no se firma con este checklist: se firma con las
> comprobaciones de §7.8 punto 6.

- [ ] A/B/D y ancho total registrados (reales o marcados como estimados).
- [ ] Contorno por lente extraído de la abertura y normalizado.
- [ ] Origen y orientación correctos; `rot` documentado si hubo que girar.
- [ ] Sin lentes, sin Draco/meshopt, < 1 MB.
- [ ] `manifest.json` + `LICENSES.md` + preview + thumb + mapeo canónico.
- [ ] Gate completo en verde y capturas móvil/escritorio.
- [ ] Reporte con archivos, medidas, decisiones y ruta del `.blend`.

### 7.6 Responsabilidades del handoff

| Rol | Hace |
|---|---|
| **Antigravity (Opus/Gemini)** | Dirige el modelado en Blender, analiza la imagen, exporta, registra y valida. |
| **OpenCode** | Deja este contrato y el estado del proyecto; no ejecuta Blender ni genera modelos. |
| **Usuario** | Aprueba medidas, licencia del modelo y publicación en el catálogo. |

Cada entrega de modelo termina con el checklist de §7.5 completo y un reporte
de entrega; sin commit: el commit y el deploy los hace el usuario.

### 7.7 Lo que Antigravity resuelve por su cuenta

Estas tareas no dependen de OpenCode ni del usuario. Si no se hacen, el modelo
no sale aunque el contrato esté claro.

**A · Puesta en marcha (una vez por sesión)**

1. Registrar el MCP en su propio cliente con
   `uv.exe --directory "…\blender_mcp\mcp" run blender-mcp` y comprobarlo con
   `get_blendfile_summary_datablocks` o `get_objects_summary`. Si falla, revisar
   add-on y puerto antes de seguir.
2. Instalar el add-on desde `addon_build\mcp-1.0.0.zip`, ejecutar
   `enable_online_access.py` y fijar host/puerto `9876`.
3. Mantener Blender abierto en modo interactivo: `execute_blender_code` necesita
   la instancia viva (las variantes `*_for_cli` abren un proceso aparte).
4. Empezar cada montura con una escena limpia y el `.blend` guardado; no modelar
   sobre archivos con restos de pruebas anteriores.

**B · Contexto y alcance**

5. Localizar en el repo `public/glasses/manifest.json`, `LICENSES.md`,
   `src/lib/canonicalFrames.js`, `public/frames/previews` y `thumbs`, y
   confirmar si el trabajo es **modelo nuevo** (exige frame en el backend,
   mapeo `Fxx → modelo` y decidir qué forma ocupa) o **reemplazo** (conserva
   F-id y las medidas A/B/D del catálogo).
6. Validar la imagen antes de analizarla: frontal o 3/4, resolución, reflejos,
   lentes puestos. Si no sirve para el contorno, decidir entre reconstruirlo por
   simetría o pedir otra vista al usuario.
7. Proponer A/B/D y ancho total antes de exportar. Si son estimados, dejarlo
   escrito y pedir aprobación; no exportar medidas sin respaldo.

**C · Ejecución**

8. Correr el análisis, revisar el JSON y los paneles, y escribir la spec de la
   montura (`pipeline/spec_<modelo>.json` o nota equivalente) con medidas,
   forma, material, contornos y supuestos.
9. Modelar, exportar y registrar según §7.3.
10. Generar preview 3/4 y thumb, y probar en el probador con una foto real; el
    viewport de Blender no valida escala ni anclaje.

**D · Cierre**

11. Ejecutar el gate completo de §7.3 fase 4 y adjuntar resultados.
12. Reportar y pedir aprobación de medidas, licencia y publicación. Sin commit
    ni deploy.
13. Si hubo reemplazo, respaldar el `.blend` y el GLB anterior, y subir
    `version`, el `?v=` de previews y la versión de `public/sw.js` cuando cambien
    assets cacheados.

**Autonomía vs. aprobación**

| Decide sola | Requiere aprobación del usuario |
|---|---|
| Topología, biseles, UVs, nombres de materiales y cámara de preview | A/B/D y ancho total finales |
| Orden de operaciones y estructura del `.blend` | Forma del catálogo y F-id asignado |
| Reconstruir el contorno por simetría | Licencia del modelo |
| Cuantizar el GLB si no rompe nada | Reemplazo de un GLB existente |
| Nombre de archivo y versión interna | Publicación en catálogo / deploy |

**Si algo bloquea** (MCP sin conexión, imagen inservible, medida sin respaldo,
licencia dudosa): no inventar datos; detenerse y reportar el bloqueo con la
evidencia de la herramienta o del error.

### 7.8 Pipeline de producción por lotes (Stock real GPV · Etapa actual: Lotes 1–13 en Pipeline 3D V3)

- **Estado actual (2026-12-17):**
  - **Pipeline 3D V3 (CAD Óptico + UVs + Texturas PBR + Light-Tent, Lotes 1–13 completos):** todo el inventario procedural (**`1 328` modelos**, protegiendo intacta la referencia artesanal `tg-629-pasta` en `80 344 B`) se reconstruyó con `../stock_publish/build_stock_v3.py` (contornos analíticos/Bézier uniformes de 96 pts, sección CNC plana con micro-bisel y `split_edges`, puente anatómico alto al ras, codo sin nudo y mapas UV `TEXCOORD_0` en el 100 % de las mallas). Catálogo consolidado: **`1 329` modelos únicos** (`0` duplicados, GLB V3 `72.0–187.4 KB` / mediana `177.3 KB` / `223.4 MB` totales, `1 329/1 329` previews `900×600` PBR con **`0` protrusiones**), publicados en R2 (`2 658/2 658`, `0` fallos; acabados `cristal: 328`, `carey: 27`, `mate: 67`, `solid: 907`) y sincronizados en `../Glassescanner-backend/app/data/stock_frames.json` (`1 328` monturas + `F53` = `1 329`; tallas `S: 196`, `M: 1 008`, `L: 125`).
  - **Sincronización integral V2.1 (histórico previo a V3, auditoría contra `done/`):** eliminó `30` duplicados bajo prefijo alterno y corrigió `20` desajustes de arquitectura/forma (`Priss Kids`, `Bell`, `Fashion Crishell`).
  - **Lote 13 (2026-12-17):** **17 modelos únicos** en **6 colecciones** a partir de **23 JPG** (`5` nuevos `DYD Sobre Lentes` + `12` actualizados).
  - **Lote 12 (2026-12-17):** **176 modelos únicos** en **3 colecciones / 4 grupos únicos** a partir de **206 PNG en 6 grupos** (`124` nuevos + `52` actualizados; acumulado `1 354`).
  - **Lote 11 (2026-12-16):** **236 modelos únicos** en **11 colecciones únicas** a partir de **366 PNG en 16 grupos** (`209` nuevos + `27` actualizados; acumulado `1 230`).
  - **Lote 10 (2026-12-16):** **180 modelos únicos** en **21 colecciones únicas** a partir de **322 PNG en 28 grupos** (`141` nuevos + `39` actualizados; acumulado `1 021`).
  - **Lote 9 (2026-12-16):** **201 modelos únicos** en **24 colecciones únicas** a partir de **277 PNG en 30 grupos** (`171` nuevos + `30` actualizados; acumulado `880`).
- **Histórico Lote 8 (2026-12-14):**
  - **Lotes 1 a 8 completados.** El **Lote 8** generó **209 modelos** en **30 colecciones únicas** a partir de **314 PNG en 39 grupos** de `../Stock GPV/`. Se omitieron 9 grupos duplicados exactos dentro del lote (G35→G01, G33→G05, G31→G07, G18 y G22→G10, G19→G16, G21→G17, G23→G20, G36→G04) y 3 láminas que solo cambiaban de color en GRAZIE (p02 y p03 → `GR124004`, p06 → `GR124008`; variantes plegadas a `colores_preset`, no modeladas).
  - **Catálogo acumulado:** **`709` modelos únicos** calibrados en `../output/stock_catalog.json` (0 slugs duplicados, 0 GLB faltantes). En disco hay `721` archivos `.glb` en `../output/` (12 son demos antiguos, fuera de catálogo) y `713` archivos `.blend` en `../mcp 3D Gen/` (4 legado sin entrada en catálogo).
  - **Calidad medida tras el Lote 8:** `lensContours` `2 × 32` en 708 registros (el único legado sin contornos sigue siendo `tg-629-pasta`), `ancho_total_mm − (2·A_mm + D_mm)` entre 12,7 y 15,1 mm, ningún GLB supera 1 MB (máx. 767 KB) y todo el lote usa `frameMaterials: ["Frame_Primary"]`. `talla`: S 55, M 556, L 98.
  - **Plantilla del generador:** `build_batch7.py` se recuperó del scratch del agente anterior (`C:\Users\USUARIO\.gemini\antigravity\brain\2c53428a-0ac6-4017-9ba4-de67347c9d3c\scratch\`; el Lote 8 usó `build_batch8.py`, guardado en la misma carpeta) con la misma maquinaria, `MODELS` de 209 tuplas, `batch8_slugs` y `BATCH8_DONE`.
  - **Integración al catálogo y al escáner (vía B, 2026-12-14):** por petición expresa del usuario, los 709 modelos del stock se publicaron en Cloudflare R2 (bucket `gpv26`, URL pública `https://pub-9fd7d31949dc4d839bbb290539c36b49.r2.dev`) con el script `../stock_publish/upload_r2.cjs`: 709 GLB + `stock_manifest.json` (contornos) + `stock_catalog.json` (fichas ligeras) + `previews/<slug>.jpg` (miniaturas 600×400). En `fsg`: `src/lib/stockCatalog.js` carga los JSON remotos; `GlassesGLB.js` acepta URLs absolutas y consulta el manifiesto de stock solo si el id no está en `/glasses/manifest.json`; `/catalogo` mezcla las monturas oficiales con las del stock (paginado de 48, búsqueda/filtros), abre el visor 3D (`FramePreview3D`) y ofrece «Probar con Escáner» también para el stock. **Backend:** `../Glassescanner-backend/app/data/stock_frames.json` (708 monturas, sin `tg-629-pasta` que ya es F53) se genera con `../stock_publish/build_backend_stock.cjs`; `Frame` añade `stock`, `modelo`, `referencia` y `forma: hexagonal`; `GET /frames` devuelve seed + stock (772) y `POST /recommend` puntúa ambos; `canonicalFrames.js` conserva las monturas `stock: true` y `applyFrameModels` no les pisa el `modelo` (slug del GLB en R2). El manifest local de 24 modelos y `validate:glb` no cambiaron; `LICENSES.md` documenta la licencia GPV Stock. Verificado con backend local + Playwright: `/scanner?frameId=dluxo-dl21001`, selector del probador con 709 opciones, montaje de foto con Dluxo DL-21001, 0 errores; pytest backend 68/68 y frontend 150/150. Nota: `npm run test:e2e` conserva 7 fallos previos (fixtures con F01/F17/F27 que `frameStock.js` oculta desde antes de esta integración).
- **Deshabilitación del lote inicial de pruebas:** Las **23 monturas iniciales por defecto** (`F01`–`F05`, `F09`–`F10`, `F17`–`F19`, `F25`, `F27`, `F33`–`F35`, `F41`–`F45`, `F52`, `F57`–`F59`) quedaron deshabilitadas en `src/lib/frameStock.js` (`FRAMES_WITHOUT_STOCK`). La montura **n.º 1 del stock real** activo en la óptica es **`F53` (`TG 629 Pasta`)**. Durante la producción por lotes no se modifica código de `fsg` salvo petición expresa.
- **Flujo operativo de un lote de stock (handoff a nuevo modelo de IA):**
  1. **Lectura de láminas en `../Stock GPV/`:** Los archivos vienen como PNGs agrupados por prefijo de PDF (`<prefijo>_001.png`, ..., `_NNN.png`). La última página de cada grupo trae la descripción con el nombre de colección/línea y materiales (**ignorar precios**). Nombrar cada modelo como `<Línea> <Ref>` (ej. `TH TH-23101`, `Dluxo DL-21001`, `Vintage Diamond 35049`).
  2. **Regla de deduplicación:** Por instrucción explícita del usuario, **omitir la comprobación cruzada de duplicados contra lotes anteriores** (ahorra tokens y tiempo). Solo deduplicar colecciones repetidas *dentro del mismo lote* y modelos que únicamente cambian de color (modelar una vez, listar variantes en `colores_preset`, y marcar `degrade: true` / `pintado_parcial: true` cuando corresponda).
  3. **Generación en Blender 5.3 headless (Pipeline V3 vigente desde 2026-12-17):** Usar `../stock_publish/build_stock_v3.py` (CAD óptico con contornos analíticos/Bézier de 96 pts, frente CNC plano con micro-bisel y `split_edges`, puente anatómico alto al ras, codo plano sin nudo, mapas UV `TEXCOORD_0` continuos y propagación de `frameColor: cristal|carey|mate`; `72–188 KB`/GLB) y renderizar previews `900×600` PBR con `../stock_publish/render_previews_v2.mjs --workers 4 --verify-fit`. Luego publicar con `../stock_publish/upload_r2.cjs` y actualizar backend con `../stock_publish/build_backend_stock.cjs`. *(No volver a `build_stock_v2.py`, `build_batch7/8.py` ni a `render_previews.py`).*
  4. **Arquitecturas y formas soportadas en el generador:** `acetate_full`, `tr90_metal_temples`, `tr90_metal_bridge`, `metal_full_wire`, `metal_semi_rimless` (arco superior metálico + hilo inferior continuo sin cruces), `clubmaster` (ceja TR-90 + aro metálico inferior), `rimless` (al aire) y formas `rectangular`, `cuadrado`, `redondo`, `cat-eye`, `aviador` (doble puente) y `hexagonal`.
  5. **Salidas y calibración:** Cada montura genera `<slug>.blend` en `../mcp 3D Gen/`, `<slug>.glb` en `../output/` (material `Frame_Primary`, sin lentes horneados) y su entrada calibrada en `../output/stock_catalog.json` (`nombre`, `A_mm`, `B_mm`, `D_mm`, `varilla_mm`, `ancho_total_mm`, `frame_pd_mm`, `forma`, `talla`, `degrade`, `pintado_parcial`, `colores_preset`, `frameMaterials`, `lensContours` `2 × 32`, `kb`).
  6. **Verificación post-lote (obligatoria):** Comprobar con `node` sobre `../output/stock_catalog.json` que `total === uniqueSlugs`, `missingGlbs === 0` y que ningún modelo del lote tenga `lensContours` inválidos (solo `tg-629-pasta` es legado). Referencia medida tras el Lote 8: 709 slugs únicos, 721 GLB en disco (12 demos), contornos `2 × 32` en 708 registros, `ancho_total_mm − (2·A_mm + D_mm)` entre 12,7 y 15,1 mm, GLB < 1 MB y `frameMaterials: ["Frame_Primary"]`.
  7. **Frontera con `fsg`:** el lote **no** se registra en `public/glasses/manifest.json`, `src/lib/canonicalFrames.js` ni `public/glasses/LICENSES.md`. Eso es la vía B y se hace solo cuando el usuario pida integrar modelos al catálogo. El stock vive en `../output/` y se publica cuando exista el mapeo canónico.

## 8. Contexto funcional del producto

Absorbe el antiguo `agent.md` (eliminado el 2026-12-08 para tener una sola
fuente). El historial de cambios vive en §4; la hoja de ruta, en §5.

### 8.1 Producto

- **Organización / marca:** Grupo Prisma Visión (GPV).
- **Producto:** Glassescanner 3D, escáner facial y asesoría biométrica de
  monturas, con veredicto Compatible / Parcial / Incompatible explicado y
  probador virtual fotorrealista con GLB en foto y video.
- **Stack:** Vite 8, React 19 + React Router, MediaPipe Tasks-Vision
  (FaceLandmarker 478 puntos), Three.js diferido, `ThemeProvider`. Backend
  hermano: FastAPI + MediaPipe Python + scikit-learn (RF+SVM opt-in) + MongoDB
  Motor.
- **Despliegue:** front `https://grupoprismavision.vercel.app` (Vercel) · back
  `https://glassescanner-backend.onrender.com` (Render, Docker
  `python:3.11-slim`) · Mongo Atlas, base `glassescanner`.
- **Rutas:** `/` (escáner con `StepGallery` de 6 pasos), `/informacion`
  (landing), `/catalogo`, `/piloto`, `/login` (acceso opcional) y
  `/creditos-3d`.
- **Alcance del catálogo de la app:** 24 monturas en `manifest.json` (8 formas),
  con 23 deshabilitadas en `lib/frameStock.js`; la única activa hoy es `F53`
  (`tg-629-pasta`). Los lentes los genera la app (no vienen horneados).
- **Stock real del cliente:** 1 329 modelos únicos en `../output/stock_catalog.json`
  (fuera del repo y sin mapeo `Fxx`, Lotes 1–13 consolidados en **Pipeline 3D V3** sin duplicados). Se publican en Cloudflare
  R2 (`1 329` GLB `72–187.4 KB` con mapas UV `TEXCOORD_0` + `1 329` previews `900×600` PBR + `stock_catalog.json` con `arch` y `frameColor: cristal|carey|mate`) y se muestran en `/catalogo` con filtros reales por línea de producto, forma, colección, material, color, talla y público mediante `src/lib/stockCatalog.js` y `src/lib/catalogFilters.js`;
  el backend sirve 1 328 de ellos (todos menos `tg-629-pasta`, que ya es F53) en
  `GET /frames` y `POST /recommend`, por lo que el probador del escáner y las
  recomendaciones también los usan.

### 8.2 Identidad y design system

- **Colores:** blanco `#ffffff`; negro `#0a0b0e` / `#000000`; grises claros
  `#f8fafc`, `#f1f5f9`, `#e2e8f0`, `#cbd5e1`; grises oscuros `#121316`,
  `#181a20`, `#1e2128`, `#2b2f38`, `#374151`. Viven en `src/index.css`.
- **Temas:** `ThemeProvider` + `useTheme` (contexto puro en
  `themeContextValue.js`), persistencia en `localStorage` (`fsg_theme`),
  sincronización con `meta[name="theme-color"]`. Oscuro = logo
  `logowhite.png`; claro = `logoblack.png`.
- **Tipografía:** Outfit (títulos), Inter (cuerpo).
- **Glassmorphism:** tokens `--bg-glass`, `--border-glass`, `--border-accent`,
  `--shadow-sm/md/lg`, que conmutan por tema.

### 8.3 Contratos API congelados

- `GET /health` → `{status, version, db}`.
- `POST /analyze` (multipart JPG/PNG/WebP ≤5 MB) → `FaceMetrics` o
  `face_detected:false`; decode inválido → 400 limpio.
- `DELETE /analyze/photo` → borrado Ley 1581.
- `GET /frames?optica_id` → catálogo (Mongo o seed).
- `POST /frames`, `PUT /frames/{id}`, `DELETE /frames/{id}`,
  `POST /frames/seed` → exigen `X-Admin-Key`.
- `POST /recommend {metrics, frame_ids?, optica_id?}` →
  `[{frame_id, score, verdict, reasons[3]}]`.
- `POST /feedback` + `GET /feedback/stats`.
- `POST /auth/login {username, password}` → token opaco (`bearer`, TTL 12 h),
  `GET /auth/me`, `POST /auth/logout`. El login es opcional y no protege las
  rutas administrativas (siguen con `X-Admin-Key`).

Cambiar cualquiera de estos contratos exige versionar (ver §1).

### 8.4 Variables de entorno

- **Front:** `VITE_API_URL` (local en `.env`, ignorado; en Vercel apunta a
  Render).
- **Back:** `ENVIRONMENT`, `CORS_ORIGINS`, `CORS_ORIGIN_REGEX` (previews),
  `MAX_PHOTO_MB=5`, `RATE_LIMIT_PER_MINUTE=60`, `STORE_PHOTOS=false`,
  `ADMIN_KEY` (larga y aleatoria; vacía deshabilita el CRUD), `MONGODB_URI`,
  `MONGODB_DB=glassescanner`, `AUTH_ADMIN_USER`, `AUTH_ADMIN_PASSWORD`,
  `AUTH_TOKEN_TTL_HOURS=12`.

### 8.5 Hallazgos del piloto (2026-10-12, auditoría 2026-10-20)

- **Detección:** 30/30 rostros detectados.
- **Sesgo de forma:** las distancias se calculaban sobre landmarks normalizados;
  fotos verticales daban "cuadrado" y horizontales "oblongo". Se corrigió
  midiendo en píxeles (`metrics_from_landmarks`) y se añadió test de regresión.
- **Clasificador de 7 formas:** tras el fix los ratios siguen solapados
  (mejor ~5/30). Es provisional: la corrección manual en `/scanner` es el
  mecanismo principal y `/piloto` registra forma real vs. detectada.
- **Scoring:** recalibrado a proporción 35 · contraste 25 · IPD 20 · puente 10 ·
  cejas 10, umbrales 80/60. Top-1 concentrado en F08/F22/F03 y con empates a
  100; el desempate geométrico es el que decide.
- **Límite del ground truth:** las 30 fotos son stock sin gafas, así que solo se
  valida `forma_real`, no el ajuste real.
- **Reentrenamiento ML:** LOO 13 % frente a baseline 33 %; el clasificador ML
  queda opt-in (`FACE_SHAPE_ML=1`, confianza ≥ 0.60) y no se presenta accuracy
  no validada en la UI.
