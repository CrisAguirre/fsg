# Grupo Prisma Visión — Glassescanner 3D · Contexto del Proyecto
> Actualizado 2026-11-14: el escáner pasó a un **asistente de 3 pasos** (escaneo
> sin monturas → cards de informe y monturas → escaneo obligatorio con la montura
> puesta) con **informe membreteado descargable** (PDF/JSON) y % de compatibilidad
> por forma, material, color y tipo de lente. Se añadió una **4.ª card opcional**
> como servicio alterno: probador virtual autónomo con **cámara en vivo + montura
> 3D** y **foto subida/capturada con modelo 2D/3D escogible**, sin requerir el
> escaneo facial. El montaje (paso 2 y probador) añade un **panel flotante de lente**
> con color, intensidad y opacidad tipo transitions; el tipo de lente fija el preset
> y el usuario puede ajustarlo en caliente en GLB 3D, recorte 2D y vectorial
> (`lensStyle.js`, `LensControls.jsx`). Fase 4 del backend cerrada
> (Ruff/mypy/bandit limpios, 38/38 tests, cobertura 91 %, Docker sin root y
> dependencias dev separadas). El
> probador de foto pasó a **3D GLB primero** (pose real por matriz facial de MediaPipe, ancho físico según medidas, sombra de contacto) con el recorte 2D como respaldo. Se mantiene la refactorización del escáner del 25/10, con hooks y componentes extraídos, el code-splitting de Three.js (`Scanner` = **97.76 kB**, antes 651 kB) y la unificación de la lógica 3D en `frameStyle.js`. Los materiales de las monturas usan perfiles PBR por acabado (`frameFinish`, `frameMaterialProfile`) e iluminación de estudio compartida (`studioEnvironment.js`: IBL PMREM + ACES) en el 3D y en el render GLB; el 2D conserva los brillos con blends. Los 8 GLB por forma tienen manifest y licencias CC BY 4.0 (`/creditos-3d`), validador `npm run validate:glb` (8/8) y verificación numérica `npm run test:pose` (14/14). Lint sin warnings, build OK y backend 38/38. El reentrenamiento ML del 25/10 **no se desplegó** (LOO 13 % vs baseline 33 %); el clasificador ML quedó **opt-in** (`FACE_SHAPE_ML=1`, confianza ≥ 0.60), las reglas son la fuente primaria y están validadas contra los 7 arquetipos (`test_face_shape_validation.py`), y la corrección manual de forma sigue siendo el mecanismo principal. Proceso de trabajo en [`AGENTS.md`](AGENTS.md).

Este documento proporciona el contexto actual del proyecto para que otras inteligencias artificiales puedan continuar con el desarrollo.

## Información General
*   **Organización / Marca:** Grupo Prisma Visión (GPV).
*   **Nombre del Producto:** Glassescanner 3D (Escáner Facial y Asesoría Biométrica para Monturas).
*   **Propósito:** Aplicación web de escaneo facial y recomendación de monturas con veredicto Compatible/Parcial/Incompatible explicado + probador virtual fotorrealista con modelos **3D GLB** en foto y video.
*   **Stack Tecnológico:** Vite, React 19 + React Router, MediaPipe Tasks-Vision (FaceLandmarker 478 pts), Three.js (GlassesAR con GLB por forma, cargado de forma diferida), Context API para temas (`ThemeProvider` + `useTheme`). Backend hermano: `../Glassescanner-backend` (FastAPI + MediaPipe Python + Random Forest + SVM ML + MongoDB Motor).
*   **Despliegue:** Front `https://glassescanner.vercel.app/` (Vercel) · Back `https://glassescanner-backend.onrender.com` (Render, Docker `python:3.11-slim` + sysdeps para OpenCV) · Mongo Atlas (`glassescanner`, seed local de 64 marcos).
*   **Flujo del escáner (3 pasos):** (1) “Iniciar escaneo” → consentimiento → captura sin monturas; (2) cards de **informe del rostro** (foto original + montajes de las dos monturas mejor puntuadas, tipo, composición, medidas y % por forma/material/color/lente) y **monturas recomendadas** (probador 3D); (3) **escaneo obligatorio con la montura puesta**, habilitado solo tras confirmar la prueba física, que genera el **informe de ajuste** de esa montura (score, veredicto, centrado PD/IPD y motivos). Una **4.ª card opcional** abre el **probador virtual autónomo**: cámara en vivo con montura 3D o foto subida/capturada con modelo 2D/3D escogible, sin escaneo facial ni recomendaciones. Ambos informes se descargan en PDF (impresión del navegador) y JSON; nada se guarda en el servidor.
*   **Estado Actual:** MVP funcional extremo a extremo con imagen corporativa oficial: landing + `/scanner` + `/catalogo` + `/admin/frames` + `/piloto` + `/creditos-3d`. Verificado 2026-11-19 (escaneo sin monturas + conexión + navegación + micro-texturas PBR + preloader): backend **38/38 tests PASS** (cobertura 91 %), frontend `npm run lint` **0 warnings**, `npm run lint:eslint` **0**, `npm run lint:css` **0**, `npm run typecheck` **0 errores**, `npm test` **118/118**, `npm run test:e2e` **10/10**, `npm run build` OK (`Scanner` 101.4 kB), `npm run test:pose` **14/14**, `npm run test:alignment` **19/19**, `npm run validate:glb` **8/8** y `npm run validate:pwa` OK.

## Identidad Corporativa y Diseño (Design System)
El diseño combina **Minimalismo Corporativo Prémium** con **Aeroglass / Glassmorphism** de alta gama óptica.

*   **Colores Corporativos Oficiales (definidos en `src/index.css`):**
    *   **Blanco:** `#ffffff`
    *   **Negro:** `#0a0b0e` / `#000000`
    *   **Gris Claro:** `#f8fafc`, `#f1f5f9`, `#e2e8f0`, `#cbd5e1`
    *   **Gris Oscuro:** `#121316`, `#181a20`, `#1e2128`, `#2b2f38`, `#374151`
*   **Soporte de Vista Diurna y Nocturna:**
    *   Gestionado por `ThemeContext.jsx` (`ThemeProvider`) y `useTheme.js` (`useTheme()`), con el contexto puro en `themeContextValue.js` para cumplir la regla de fast-refresh.
    *   Selector interactivo en `Navbar.jsx` con iconos Sol (☀️) / Luna (🌙) y feedback accesible.
    *   Persistencia en `localStorage` (`fsg_theme`) y sincronización con `meta[name="theme-color"]`.
    *   **Vista Nocturna (`data-theme="dark"`):** fondos negros/grises oscuros, texto blanco/gris claro, acentos plata, logo corporativo blanco `logowhite.png`.
    *   **Vista Diurna (`data-theme="light"`):** fondos blancos/grises muy claros, texto negro/carbón, acentos grafito, logo corporativo negro `logoblack.png`.
*   **Logotipos Oficiales:**
    *   `src/assets/logowhite.png`: Logotipo con gafas y texto "GRUPO PRISMA VISION" en blanco.
    *   `src/assets/logoblack.png`: Logotipo con gafas y texto "GRUPO PRISMA VISION" en negro sólido.
*   **Tipografía:** `Outfit` (títulos/display), `Inter` (cuerpo de texto).
*   **Glassmorphism:** Uso de variables `var(--bg-glass)`, `var(--border-glass)`, `var(--border-accent)`, `var(--shadow-sm/md/lg)` que conmutan automáticamente entre modos.

## Estructura del Proyecto

```text
fsg/
├── vercel.json                    # rewrite SPA → /index.html (fix 404 /scanner)
├── .env (local, ignorado por git) / .env.example  # VITE_API_URL (Render en prod)
├── vite.config.js                 # codeSplitting: Three.js en chunks diferidos (maxSize 420 kB)
├── src/
│   ├── assets/logo/logo.png, logowhite.png, logoblack.png
│   ├── assets/data/               # planeación.md + 4 refs WhatsApp — rebranding Prisma Visión
│   ├── components/
│   │   ├── layout/ (Navbar con links Escáner/Catálogo/Piloto/Admin + selector de tema, Footer, HomeBoot.jsx)
│   │   ├── ui/GlassCard.jsx
│   │   ├── ui/AppPreloader.jsx/.css # preloader con logo (overlay/página/inline)
│   │   ├── ui/ErrorBoundary.jsx/.css # red de seguridad con logo + recarga
│   │   ├── ui/UpdatePrompt.jsx/.css  # aviso de versión nueva del PWA (SW en espera)
│   │   ├── scanner/               # UI presentacional extraída del escáner
│   │   │   ├── FeedbackBox.jsx    # voto 1-5★
│   │   │   ├── LenteDot.jsx       # muestra de tinte
│   │   │   ├── LensControls.jsx   # panel flotante: color, intensidad y opacidad del lente
│   │   │   ├── ScannerMetrics.jsx # panel morfométrico + corrección de forma
│   │   │   ├── TryOnDetail.jsx    # montura probada + lentes compatibles
│   │   │   ├── TryOnStudio.jsx    # probador autónomo: cámara en vivo o foto, solo GLB
│   │   │   └── RecommendationCard.jsx
│   │   └── tryon/
│   │       ├── frameStyle.js      # color de armazón + familia de tinte (fuente única)
│   │       ├── surfaceTextures.js # micro-texturas PBR procedurales (acetato, carey, metal, mate, cristal)
│   │       ├── studioEnvironment.js # IBL PMREM + ACES + luces de estudio compartidas
│   │       ├── lensStyle.js       # paleta, presets y mezcla color/intensidad/opacidad del lente
│   │       ├── arLoader.js        # import() diferido de Frame3D/Three.js
│   │       ├── Frame3D.js         # armazón 3D GLB (GlassesAR, sin procedural)
│   │       ├── GlassesOverlay.js  # métricas 2D para el anclaje del GLB
│   │       ├── landmarks.js       # anclas oculares compartidas (iris 478 → fallback esquinas)
│   │       └── GlassesGLB.js      # carga, normalización y tintado de GLB
│   ├── context/
│   │   ├── ThemeContext.jsx       # ThemeProvider
│   │   ├── themeContextValue.js   # createContext puro
│   │   └── useTheme.js            # hook de consumo
│   ├── hooks/
│   │   ├── useLiveCameraTryOn.js  # getUserMedia + MediaPipe VIDEO + try-on en vivo
│   │   ├── usePhotoTryOn.js       # MediaPipe IMAGE + GLB 3D en foto + descarga HD
│   │   ├── useReportTryOn.js      # montajes del informe con estados de carga/error
│   │   └── useConnectionQuality.js # red lenta + preferencia manual + data-connection
│   ├── lib/
│   │   ├── api.js                 # health, analyze (timeout 45s), recommend, frames con caché, feedback, CRUD, wakeBackend
│   │   ├── connection.js          # detección de red lenta/ahorro de datos (pura) + override manual
│   │   ├── faceLandmarker.js      # landmarker IMAGE compartido (GPU con fallback a CPU)
│   │   ├── frameRanking.js        # ranking + diversidad por forma para el informe
│   │   ├── lightweightPreference.js # preferencia manual de modo ligero (localStorage + memoria)
│   │   ├── mediapipeConfig.js     # versión/WASM/modelo de MediaPipe (fuente única)
│   │   ├── tryOnSnapshot.js       # top-2 monturas + montajes JPEG para el informe
│   │   ├── imageUtils.js          # brillo y normalización de fotos
│   │   ├── lensCompatibility.js   # reglas lente ↔ montura ↔ rostro
│   │   └── pwa.js                 # registro del service worker (solo producción)
│   ├── pages/
│   │   ├── Scanner.jsx/.css       # orquestador: consentimiento, flujo de 3 pasos + probador (971 líneas)
│   │   ├── Catalogo.jsx/.css      # catálogo público con filtros por forma/género/estilo/talla/precio/lente
│   │   ├── AdminFrames.jsx/.css   # CRUD por optica_id con X-Admin-Key + stats feedback
│   │   ├── Creditos3D.jsx/.css    # atribuciones de los 8 GLB desde el manifest
│   │   └── Piloto.jsx             # registro guiado por caso (optica_id, caso_n)
│   ├── App.jsx / App.css / AppRoutes.jsx (carga diferida de rutas + AppPreloader) / main.jsx (retira el preloader estático)
│   └── index.css
├── public/
│   ├── frames/                    # fotos base de catálogo (aviador.jpg, cat-eye.jpg, etc.)
│   │   └── thumbs/                # miniaturas 480x360 para la galería del informe
│   ├── glasses/                   # 22 GLB + manifest.json + LICENSES.md + README.md
│   ├── icons/                     # iconos PWA 192/512/maskable + apple-touch-icon
│   ├── manifest.webmanifest       # manifiesto instalable (standalone + atajos)
│   └── sw.js                      # service worker (shell offline + caché de assets)
├── scripts/
│   ├── build_frame_thumbs.py      # miniaturas 4:3 de public/frames para el informe
│   ├── verify_pose.mjs            # verificación numérica de pose/escala (npm run test:pose)
│   ├── verify_alignment.mjs       # anclas 2D/3D con iris/fallback (npm run test:alignment)
│   ├── validate_glb_manifest.mjs  # GLB ↔ manifest ↔ licencias (npm run validate:glb)
│   └── validate_pwa.mjs           # manifiesto + iconos + SW (npm run validate:pwa)
├── SCANNER_SPEC.md
└── agent.md (este archivo)

../Glassescanner-backend/
├── Dockerfile (python:3.11-slim + apt sysdeps libgl1/libglib2.0-0/libsm6/libxext6/libxrender1 — SIN esto `import cv2` falla en Render porque mediapipe arrastra opencv-contrib full)
├── requirements.txt (añadido `pillow==10.4.0` para decode sin cv2)
├── app/main.py (v0.2.1, CORS restringido + rate limit básico), config.py (CORS, ADMIN_KEY, Mongo), db.py (Motor), auth.py (X-Admin-Key con compare_digest)
├── app/routers/analyze.py (POST /analyze: decode PIL-primero sin cv2 + respaldo cv2.imdecode; 400 limpio "No se pudo decodificar la imagen")
├── app/routers/frames.py (GET filtrado optica_id, CRUD protegido, POST /recommend, POST /frames/seed)
├── app/routers/feedback.py (POST /feedback, GET /feedback/stats con sugerencia)
├── app/expert/rules.py (matriz 7 rostros × 8 formas, pesos 35/25/20/10/10, umbrales 80/60; `temporal_est` medido con fallback 138.0 si falta)
├── app/expert/catalog.py + app/data/frames_seed.json (64 marcos)
├── app/face/geometry.py (MediaPipe FaceMesh en Render; Haar fallback local; distancias en píxeles; `classify_face` provisional, corregible en `/scanner`)
├── app/models/face_classifier.joblib (Random Forest + SVM; proxy actual, no validado con ground truth real)
└── tests/test_api.py (15 PASS)

../ (raíz GPV/)
├── GLASSESCANNER_PLAN.md          # planeación maestra + checklist S1–S6
├── INVESTIGACION_SISTEMA_EXPERTO.md
├── ENV_SETUP.md                   # vars: VITE_API_URL, CORS_ORIGINS, ADMIN_KEY, MONGODB_*
├── PILOTO_30.md + CONSENTIMIENTO_PILOTO.html (imprimible)
├── RECALIBRACION.md               # reglas con datos de /feedback/stats
├── piloto-rostros/
│   ├── casos/caso-01.jpg … caso-30.jpg (normalizados a JPG ≤1280px) + MAPEO.txt (origen avif/webp/jpg) + originales sin renombrar
│   ├── casos.csv                  # plantilla: `forma_real,marco_lleva,va_bien` VACÍOS — llenar con ojo óptico
│   ├── resultados.csv             # salida del batch 2026-10-12 (30/30 detectados, ver Hallazgos)
│   ├── resultados_pendiente.csv   # corrida inválida previa (errores 400 + fallback sin MediaPipe) — NO usar
│   └── README.md                  # protocolo de ubicación de fotos
└── scripts/piloto_batch.py        # lote: `POST /analyze` + `POST /recommend` por foto → `resultados.csv` (solo stdlib; `--api` default Render)
```

## Contratos API congelados
*   `GET /health` → `{status, version, db}`.
*   `POST /analyze` (multipart photo JPG/PNG/WebP ≤5MB) → `FaceMetrics` o `face_detected:false`. Error de decode devuelve 400 limpio (`No se pudo decodificar la imagen`).
*   `DELETE /analyze/photo` → confirmación borrado Ley 1581.
*   `GET /frames?optica_id` → catálogo (Mongo o fallback seed).
*   `POST /frames` / `PUT /frames/{id}` / `DELETE /frames/{id}` / `POST /frames/seed` → exigen `X-Admin-Key`.
*   `POST /recommend {metrics, frame_ids?, optica_id?}` → `[{frame_id, score, verdict, reasons[3]}]`.
*   `POST /feedback {face_shape, frame_id, verdict, helpful 1-5, optica_id?, caso_n?, comment?}` + `GET /feedback/stats`.

## Env vars (Render + Vercel, no commitear reales)
Front: `VITE_API_URL` (en `.env` local ignorado; configurar en Vercel). Back: `ENVIRONMENT` (`production` obliga a clave fuerte), `CORS_ORIGINS` (localhost + front prod), `CORS_ORIGIN_REGEX` (opcional para previews), `MAX_PHOTO_MB=5`, `RATE_LIMIT_PER_MINUTE=60`, `STORE_PHOTOS=false`, `ADMIN_KEY` (larga aleatoria; vacía deshabilita el CRUD), `MONGODB_URI`, `MONGODB_DB=glassescanner`.

## Hallazgos del Piloto Batch (2026-10-12; auditoría 2026-10-20)
`resultados.csv`: 30/30 rostros detectados.
*   **Formas detectadas (antes del fix):** cuadrado 17, oblongo 10, diamante 2, redondo 1. El sesgo dependía del aspecto de la foto, no del rostro.
*   **Causa raíz (2026-10-20):** `geometry.py` calculaba distancias sobre landmarks normalizados (`x/w`, `y/h`) sin pasar a píxeles. Fotos verticales → "cuadrado"; horizontales → "oblongo". Ej.: caso-01 858×1280 daba `largo_ancho=0.80`; corregido en píxeles da 1.19.
*   **Fix aplicado:** `metrics_from_landmarks()` convierte a píxeles antes de medir; test de regresión de aspecto en `tests/test_api.py`. Validado con MediaPipe sobre los 30 casos (`piloto-rostros/metrics_corregidas.json`).
*   **Clasificador de 7 formas:** tras corregir el aspecto, los ratios 2D siguen muy solapados (`largo_ancho` 1.09–1.37). Reglas originales, nuevas y arquetipos no reproducen las etiquetas visuales (mejor ~5/30). **Es provisional**: el `/scanner` permite corregir la forma manualmente y `/piloto` registra forma real vs. detectada.
*   **Veredictos (antes):** 30/30 `compatible` porque el scoring no medía IPD y el contraste pesaba 30. Recalibrado a proporción 35 · contraste 25 · IPD 20 · puente 10 · cejas 10, umbrales 80/60. Sobre 64×30: mediana 62.0; catálogo 546 compatible / 500 parcial / 874 incompatible; top-1 27 compatible / 3 parcial.
*   **Top-1 (después):** F08×7, F22×5, F03×3. Hay empates a 100 puntos (varias monturas igual de bien); el orden se desempata por `frame_id`. La concentración de top-1 no es accuracy; si se quiere diversidad, añadir desempate por estilo/medidas secundarias.
*   **Simetría:** mín 21.4 / media 79.7 / máx 98.3; el mínimo es un outlier a inspeccionar.
*   **Limitación de ground truth:** las 30 fotos son retratos de stock **sin gafas** → `marco_lleva=ninguno`, `va_bien=no_aplica`; solo se puede validar `forma_real`, no el ajuste real. `caso-02` es collage; `08/19/30` son 3/4 de perfil.
*   **Herramientas nuevas:** `piloto-rostros/anotador.html`, `casos_sugerido.csv`, `scripts/piloto_metrics.py`, `scripts/scoring_sim.py` y `INFORME_PILOTO.md`.

## Refactorización del escáner y modelo 3D (2026-10-25)

**Objetivo:** reducir el acoplamiento de `Scanner.jsx` y sacar Three.js del bundle inicial sin cambiar comportamiento.

### Estructura nueva

- `Scanner.jsx`: **1011 → 421 líneas**. Conserva consentimiento, estado del flujo, análisis y composición; ya no contiene cámara, MediaPipe ni descarga HD.
- `hooks/useLiveCameraTryOn.js`: `getUserMedia`, FaceLandmarker en modo VIDEO, suavizado de landmarks, try-on 3D GLB en vivo (sin vectorial) y limpieza de stream/WebGL.
- `hooks/usePhotoTryOn.js`: FaceLandmarker en modo IMAGE, GLB 3D como único motor de la foto, pose por matriz facial, métricas de ajuste y descarga HD a resolución natural.
- `hooks/useReportTryOn.js`: genera al abrir el informe la foto original y los montajes de las dos monturas con mejor score; expone `loading`/`error`, invalida respuestas obsoletas y se resetea al cerrar o borrar la foto.
- `lib/faceLandmarker.js`: singleton del FaceLandmarker en modo IMAGE compartido por el probador y el informe (evita duplicar el modelo en memoria), con fallback GPU → CPU y telemetría bloqueada.
- `lib/tryOnSnapshot.js`: `pickTopFrames` (ordena por score, deduplica y valida contra el catálogo) y `renderTryOnSnapshots` (montajes del informe **solo con GLB real**, espera a que el modelo esté montado; JPEG en memoria, sin persistencia).
- `components/scanner/`: `FeedbackBox`, `LenteDot`, `ScannerMetrics`, `TryOnDetail`, `RecommendationCard`.
- `lib/imageUtils.js`: brillo de referencia y normalización de fotos (≤1280 px, JPEG 0.88).
- `lib/lensCompatibility.js`: reglas lente ↔ montura ↔ rostro.
- `components/tryon/frameStyle.js`: **fuente única** de `frameColorHex`, `LENS_SWATCH`, `LENS_KIND` y `lensKind()`. `Frame3D` y `GlassesGLB` lo consumen; se eliminaron las copias.
- `components/tryon/arLoader.js`: un único `import()` de `Frame3D.js`; lo usan ambos hooks.
- `context/themeContextValue.js` + `useTheme.js`: separación para cumplir `react-refresh/only-export-components` (el nombre `themeContext.js` colisionaba con `ThemeContext.jsx` en Windows).

### Code-splitting (Vite 8 / Rolldown)

`vite.config.js` usa `build.rolldownOptions.output.codeSplitting` con un grupo `three` y `maxSize: 420 * 1024`:

| Chunk | Tamaño |
|---|---:|
| `Scanner-*.js` (antes 651 kB) | **87.85 kB** |
| `Frame3D-*.js` | 12.47 kB |
| `three-*.js` + fragmentos | 45.29 / 246.23 / 352.36 kB |
| `vision_bundle-*.js` | 153.20 kB |
| `GLTFLoader-*.js` | 45.20 kB |

Three.js solo se descarga cuando el usuario activa el probador 3D. Ya no hay warning de chunks > 500 kB.

### GLB y licencias

- 8 formas con GLB en `public/glasses/`: rectangular, cuadrado, redondo, oval, aviador, wayfarer, cat-eye, rimless.
- Tamaños tras la optimización del 2026-11-14: `cuadrado` 0,50 MB (antes 2,43), `oval` 0,86 MB (antes 1,54) y `redondo` 0,49 MB (antes 1,06); el resto ≤0,26 MB. Los tres usan `KHR_mesh_quantization` y conservan forma, materiales y atribución.
- `manifest.json` define archivo, rotación, offset vertical, `scale` (zoom relativo), materiales de cristal/marco, autor, fuente y licencia.
- `LICENSES.md` atribuye las 8 obras (CC BY 4.0) y `/creditos-3d` las muestra desde el manifest.
- `npm run validate:glb` verifica archivo existente, campos obligatorios, licencia CC BY 4.0 y presencia en `LICENSES.md`.

### Decisión sobre el clasificador ML

`piloto-rostros/VALIDACION_FORMA_2026-10-25.md` documenta que el reentrenamiento con ground truth real obtuvo **LOO 13 %** frente a **baseline 33 %** y **proxy actual 47 %** (no validado). Por eso **no se desplegó**: el clasificador ML quedó **opt-in** (`FACE_SHAPE_ML=1`, apagado por defecto) con umbral de confianza 0.60; la fuente primaria son las reglas de `classify_face()`, validadas contra los 7 arquetipos en `backend/tests/test_face_shape_validation.py`, y la corrección manual de forma en `/scanner` sigue siendo el mecanismo principal. No presentar accuracy no validada en la UI.

## Verificación técnica 2026-10-25
*   Frontend `npm run lint` → **0 warnings** (se separó `useTheme`).
*   Frontend `npm run build` → OK; `Scanner` 43.57 kB y sin chunks > 500 kB.
*   `npm run test:pose` → **14/14** (pose frontal, signo de yaw, escala de lente F01, borde y cobertura pupilar, extracción de yaw/pitch/roll desde la matriz facial).
*   `npm run validate:glb` → **8/8** formas con GLB y atribución CC BY 4.0.
*   Backend `python -m pytest -q` → **38 passed** (21 nuevos de fallo: Mongo/MediaPipe/PIL caídos, 400/413, seed y CRUD; cobertura 91 %).
*   `git status`: cambios del refactor **sin commitear** al cierre de esta sesión.
*   Verificación previa 2026-10-24: build OK en 534 ms, 15/15 tests, 8 WebP de try-on y manifest con centros ópticos simétricos.

## Cambios Recientes (historial de la sesión)
1.  **Maquetación base + rebranding** a Glassescanner (landing, hero logo flotante).
2.  **Scanner híbrido** (`/scanner`): cámara + subida, landmarks en vivo, `/analyze`→`/recommend`, probador procedural + GLB, borrado Ley 1581, CSS móvil.
3.  **Fixes deploy:** `vercel.json` SPA, CORS prod, `motor 3.6.1 + pymongo 4.9.2` (fix `_QUERY_OPTIONS`), `VITE_API_URL` Render.
4.  **Admin + piloto:** `/admin/frames` con clave, `/piloto`, feedback ★, `RECALIBRACION.md`, consentimiento imprimible.
5.  **Cierre y normalización piloto (2026-10-12):** 30 fotos web normalizadas a `piloto-rostros/casos/caso-01.jpg…caso-30.jpg`. Fix crítico `/analyze` en Render (PIL-primero, Docker sysdeps).
6.  **Overhaul Backend (Fases 1-3):**
    *   **Modelo de Datos Ampliado:** `schemas.py` ampliado con `genero`, `precio_rango`, `marca`, `imagen_url`, `tipo_lente`, `estilo`, `talla` en `Frame`; y `temporal_est` en `FaceMetrics`.
    *   **Catálogo Profesional 64 marcos:** `frames_seed.json` generado con 64 monturas reales (8 por cada una de las 8 formas: rectangular, cuadrado, redondo, oval, aviador, wayfarer, cat-eye, rimless) con todas sus medidas ópticas (A, B, D, patilla, total), compatibilidad de lentes (monofocal, progresivo, blue-cut, etc.), marcas, estilos y rangos de precio.
    *   **Carga de catálogo:** `catalog.py` carga dinámicamente el seed completo de 64 monturas en memoria.
    *   **Calibración facial morfométrica (provisional):** `classify_face` en `geometry.py` usa ratios antropométricos para las 7 formas. La auditoría 2026-10-20 demostró que los ratios 2D no separan bien las 7 clases; se corrigió el sesgo por aspecto de imagen, se redujo el sesgo cuadrado/diamante y se añadió corrección manual de la forma en `/scanner`. No presentar como accuracy validada.
    *   **Métricas faciales dinámicas:** Derivación de `temporal_est` (mm), `ipd_mm_est` (proxy escalado por ancho temporal), `nose_bridge_mm_est`, `eyebrow_in_frame_zone` y ratios (`largo_ancho`, `frente_pomulo`, `mandibula_frente`) en píxeles.
    *   **Scoring dinámico:** `rules.py` usa `temporal_est` medido, IPD (PD≈A+D), puente, cejas y matriz de contraste de 3 niveles (25/12/0) para las 8 formas de monturas.
    *   **Higiene backend:** Revertido el mensaje de debug verbose del 400 en `analyze.py`, añadido `.gitignore` (.venv, __pycache__, .pytest_cache). 12/12 tests PASS en pytest.
7.  **Overhaul Frontend (Fases 4-5):**
    *   **API cliente completa:** `lib/api.js` con soporte para `listFrames(optica_id)`, `recommend(metrics, frame_ids, optica_id)`, helpers de feedback (`sendFeedback`, `getFeedbackStats`) y gestión de monturas (`createFrame`, `updateFrame`, `deleteFrame`, `seedFrames`).
    *   **Catálogo público para clientes:** Nueva página `/catalogo` (`Catalogo.jsx` + `Catalogo.css`) con filtros interactivos por forma, género, estilo, talla, rango de precio y tipo de lente, búsqueda reactiva, visualización de fichas técnicas y botón para probar en el escáner facial.
    *   **Navegación:** Enlaces de landing (`App.jsx`) y Navbar actualizados hacia `/scanner` y `/catalogo`.
    *   **Probador procedural 8 formas:** `GlassesOverlay.js` actualizado con renderizado procedural de `cat-eye` y `rimless`.
    *   **Escáner enriquecido:** `Scanner.jsx` renderiza desglose anatómico completo, badges y detalles de monturas en tarjetas de recomendación y soporte de preselección vía `?frameId=...`. Build de producción de Vite 100% OK.
8.  **Auditoría y actualización de contexto (2026-10-20):** verificación inicial 9/9 tests (luego 12/12) + build OK, recálculo de hallazgos del piloto (30/30 detectados, 30/30 `compatible`), corrección de datos obsoletos en este doc (12→64 marcos, debug 400 ya revertido) y detección de rebranding Grupo Prisma Visión sin aplicar.
9.  **Auditoría geometría + scoring + feedback (2026-10-20):** fix del sesgo por aspecto de imagen; scoring 35/25/20/10/10 con umbrales 80/60, IPD real (PD≈A+D) y topes por puente/pupila; `/recommend` ordenado; corrección manual de forma en `/scanner`; feedback ampliado (`face_shape_detected`, `recommended_frame_id`, `marco_lleva`, `va_bien`) y stats con `fit_rate`/`shape_accuracy`; anotador de ground truth y `INFORME_PILOTO.md`.
10. **Clasificador ML + anotador mejorado (2026-10-21):**
    *   **Clasificador ML (Random Forest + SVM ensemble):** `app/models/face_classifier.joblib` entrenado con 26 casos (proxy `casos_sugerido.csv`, excl. baja confianza). Features: `largo_ancho`, `frente_pomulo`, `mandibula_frente`, `symmetry_index`. Accuracy sobre datos de entrenamiento: **96% ML vs 19% reglas** (LOO cross-val: 23%, esperado con n=26). `geometry.py` carga el modelo solo si `FACE_SHAPE_ML=1`; `classify_face_ml()` es opt-in con umbral de confianza 0.60 y `classify_face()` (reglas) es primario. El modelo no se valida como primario porque el proxy de 26 casos no generaliza (falla los 7 arquetipos).
    *   **Anotador mejorado:** `piloto-rostros/anotador.html` v2 con panel de métricas por caso (L/A, F/P, M/F, simetría), badges comparativos (🤖 sistema vs 💡 sugerida IA), resumen de distribución, accuracy en vivo, migración automática de datos v1.
    *   **Script de accuracy actualizado:** `scripts/piloto_accuracy.py` ahora compara reglas vs ML vs ground truth con detalle por caso, distribuciones y criterios PILOTO_30.md.
    *   **Script de entrenamiento:** `scripts/train_classifier.py` con data augmentation (jitter ×8), LOO cross-validation, matriz de confusión y comparación reglas vs ML.
11. **Probador 2D Fotorrealista en Modo Foto (2026-10-24):**
    *   **Prioridad en foto (histórica, reemplazada por el punto 15):** 1. Recorte 2D real (`drawPhotoTryOn` en `PhotoTryOn.js`) → 2. Armazón 3D procedural (`GlassesAR` en `Frame3D.js`) si no hay asset o falla → 3. Dibujo vectorial 2D (`drawGlasses` en `GlassesOverlay.js`) como aproximación final. Implementado en render de canvas y descarga HD en `Scanner.jsx`.
    *   **Calibración de assets 2D:** los 8 formatos (`rectangular`, `rimless`, `aviador`, `cat-eye`, `cuadrado`, `oval`, `redondo`, `wayfarer`) recortados en WebP transparente con orificios limpios en ambos lentes y capa de cristal/reflejo (`public/tryon/*-frame.webp` y `*-lens.webp`).
    *   **Manifest calibrado:** `public/tryon/manifest.json` calibrado con centros ópticos simétricos nivelados horizontalmente al eje pupilar (`lc_x ≈ 0.251`, `rc_x ≈ 0.749`, `y0 == y1`, `ipdRatio ≈ 0.49-0.50`), corrigiendo el cálculo de escala y rotación.
    *   **Pipeline automatizado:** `scripts/build_tryon_assets.py` con garantía de simetría horizontal automática en agujeros de lente, reflejos y centros ópticos.
12. **Refactor del escáner + code-splitting (2026-10-25):**
    *   `Scanner.jsx` reducido de 1011 a 421 líneas; cámara/MediaPipe/try-on movidos a `hooks/useLiveCameraTryOn.js` y `hooks/usePhotoTryOn.js`; UI extraída a `components/scanner/`; utilidades puras a `lib/`.
    *   `Frame3D`/Three.js pasan a carga diferida mediante `components/tryon/arLoader.js`. `vite.config.js` separa el grupo `three` con `maxSize` de 420 kB.
    *   Resultado: `Scanner` 651 kB → **43.57 kB**, sin warning de chunks > 500 kB.
13. **Unificación 3D + validador de assets (2026-10-25):**
    *   `frameStyle.js` centraliza color de armazón, muestras y familias de tinte; se eliminaron las copias de `frameColorHex` y `lensTint` en `Frame3D`, `GlassesGLB`, `GlassesOverlay` y `PhotoTryOn`.
    *   `scripts/validate_glb_manifest.mjs` + `npm run validate:glb`: 8/8 GLB con manifest, autoría y licencia CC BY 4.0.
    *   `context/ThemeContext.jsx` dividido en `themeContextValue.js` + `useTheme.js` para dejar el lint en 0 warnings.
14. **Validación del clasificador ML (2026-10-25):**
    *   `piloto-rostros/VALIDACION_FORMA_2026-10-25.md`: 30/30 casos con `forma_real`; sistema guardado 33 %, reglas 27 %, proxy ML 47 %, baseline 33 %.
    *   El reentrenamiento con ground truth real obtuvo **LOO 13 %**, por debajo del baseline. **No se desplegó**; el clasificador ML quedó opt-in y apagado por defecto, las reglas son primarias y la corrección manual de forma en `/scanner` sigue siendo el mecanismo principal.
15. **Realismo 3D en foto (2026-10-29):**
    *   **3D GLB primero:** `usePhotoTryOn` monta el GLB calibrado antes del recorte 2D; el 2D queda como respaldo si WebGL o el modelo fallan. Aplica a la vista previa y a la descarga HD.
    *   **Pose real:** `poseFromMatrix()` lee `facialTransformationMatrixes` de MediaPipe y sustituye el heurístico de la punta de la nariz, que daba `pitch -22°` en una foto frontal y hundía las patillas. También se usa en el try-on en vivo.
    *   **Tamaño físico:** el `scale` del manifest solo se aplica cuando faltan medidas reales (IPD + `ancho_total_mm`); con medidas, el ancho lo fija el producto (F01 140 mm vs F04 150 mm se distinguen).
    *   **Sombra de contacto:** clase `scanner__overlay--3d` con `drop-shadow` sobre el canvas transparente para que la montura no parezca flotar.
    *   **Regresión:** `test:pose` sube a **14/14** con casos de matriz identidad, pitch, yaw, roll y entrada inválida.
16. **Informe con registro visual + fix de cat-eye (2026-11-09):**
    *   **Galería del informe:** tras el primer escaneo, el informe muestra primero la foto original y después los montajes de las dos monturas con mejor score (`pickTopFrames` + `renderTryOnSnapshots`), en JPEG en memoria que no se persisten ni se envían. Incluye estados de carga, error, reintento y aviso de rostro no detectado (`hooks/useReportTryOn.js`).
    *   **Landmarker compartido:** `lib/faceLandmarker.js` centraliza el FaceLandmarker IMAGE (GPU → CPU, timeout de 20 s) para que las dos monturas usen los mismos landmarks.
    *   **Excepción cat-eye (histórica, superada el 2026-11-12):** el asset `public/tryon/cat-eye-frame.webp` se recortó de una foto en 3/4 y quedaba alto/torcido. Primero se resolvió con `VECTOR_ONLY_KEYS = new Set(["cat-eye"])`; desde el ítem 21 la regla es general: `hasFrontalPhotoAsset` limita el recorte 2D a `rectangular`/`rimless` y el resto usa GLB 3D → vectorial.
17. **Resiliencia HTTP (2026-11-09):**
    *   **Timeouts:** `lib/api.js` envuelve `fetch` con `AbortController`: GET 12 s, mutaciones 20 s y `POST /analyze` 45 s. Un timeout ya no deja la UI colgada.
    *   **Reintentos solo GET:** `health`, `listFrames` y `getFeedbackStats` reintentan una vez ante red caída, timeout o 5xx (espera 500 ms y 1.5 s). Las mutaciones no se reintentan para no duplicar análisis, feedback ni escrituras.
    *   **`health()` real:** `Scanner.jsx` dejó de usar `fetch` crudo y ahora llama a `health()`, que valida `r.ok`; un 404/5xx ya no marca el backend como en línea.
    *   **Caché de catálogo:** `listFrames` guarda el último catálogo bueno en `localStorage` (`gpv.frames.v1`, por `optica_id`) y lo devuelve si la red sigue caída tras el reintento. La app sigue mostrando monturas durante un cold start de Render o una caída puntual.
18. **PWA + service worker (2026-11-09):**
    *   **Manifiesto instalable:** `public/manifest.webmanifest` con `display: standalone`, `start_url`/`scope` en `/`, iconos 192/512 y maskable en `public/icons/`, y atajos a `/scanner` y `/catalogo`.
    *   **Service worker:** `public/sw.js` sirve la navegación con red-primero y respaldo al `index.html` cacheado; `/assets/*` (hash inmutable) va caché-primero; imágenes, try-on, GLB y manifiesto van caché-primero con refresco en segundo plano. No intercepta la API ni los CDN.
    *   **Registro:** `lib/pwa.js` registra `/sw.js` solo en producción; en dev se desactiva para no interferir con el HMR. Si una versión nueva toma el control y la pestaña ya tenía SW, recarga una sola vez para no mezclar assets.
    *   **Deploy:** `vercel.json` sirve `/sw.js` con `Cache-Control: max-age=0` y `Service-Worker-Allowed: /`; el CSP existente ya permite `worker-src 'self' blob:`.
    *   **Verificación:** `npm run validate:pwa` valida manifiesto, iconos y SW; `npm run test:pwa` hace build, comprueba el registro y recarga la app sin red con `vite preview`.
19. **Variedad y galería del informe (2026-11-10):**
    *   **Diversidad por forma:** `lib/frameRanking.js` centraliza el orden por score, el filtro de catálogo y la deduplicación. `pickTopFrames` elige primero una montura por forma; si las dos mejores comparten forma, la segunda pasa a la mejor de otra forma. Si no hay formas suficientes, completa por score. Así las dos fotos montadas del informe no repiten tipo de montura ni asset 2D.
    *   **Galería de 10 monturas:** la sección 3 del informe (`mode="scan"`) muestra las 10 primeras recomendaciones con foto de producto independiente, nombre, forma, material, color, score y veredicto. No se montan sobre la foto del cliente y no entran en la imagen ni en el JSON como datos biométricos.
    *   **Miniaturas:** `public/frames/thumbs/<forma>.jpg` (480×360, ~10 kB) se generan con `scripts/build_frame_thumbs.py` a partir de las fotos de 1200×896. El informe las usa con `loading="eager"` para que la impresión no salga con huecos y cae a `imagen_url` si falta una miniatura. En impresión la galería va a 5 columnas y 2 filas.
    *   **Límite de datos:** el catálogo actual tiene 64 monturas pero solo 8 fotos de producto (una por forma); las 10 tarjetas pueden repetir foto cuando coinciden varias monturas de la misma forma. Es una limitación del seed, no del render.
20. **Anclas oculares con iris (2026-11-11):**
    *   **Fuente única:** `components/tryon/landmarks.js` centraliza `FACE_IDX` y `eyeAnchors`. `lc`/`rc` son los centroides de iris (468–477) cuando la malla trae 478 puntos y la IPD de iris supera el 2 % del ancho; si faltan o son placeholder, cae al punto medio de las esquinas oculares. La asignación izquierda/derecha usa la x de la imagen, no la convención del modelo.
    *   **2D:** `measureGlasses` consume `eyeAnchors` y expone `anchor` (`"iris"`/`"corner"`), `irisL/R`, `cornerL/R`, `cornerIpdPx`, `cornerAng` y `bridge` en píxeles, además de las métricas previas.
    *   **3D:** `estimatePose` usa la misma ancla y corrige el roll con la relación de aspecto (`cw`/`ch`) para que coincida con el motor 2D; `render` protege una pose nula.
    *   **Regresión:** `landmarks.test.js` (8 casos) y `measureGlasses.test.js` (+2) cubren sin iris, iris degenerado, prioridad, orden por x, roll y puente. `scripts/verify_alignment.mjs` (`npm run test:alignment`, 19/19) valida 2D y 3D con casos sintéticos frontales, con roll y con/sin iris.
21. **Montaje del informe corregido (2026-11-12):**
    *   **Causa raíz:** no era el ancla ocular sino el asset. Solo `rectangular` y `rimless` son recortes 2D frontales; `aviador`, `cuadrado`, `oval`, `redondo`, `wayfarer` y `cat-eye` se recortaron de fotos de producto en 3/4 con las patillas extendidas. Al escalarlos sobre un rostro frontal quedaban torcidos y con la patilla cruzando la sien.
    *   **Selección de motor:** `PhotoTryOn.js` expone `hasFrontalPhotoAsset(frame)` con `FRONTAL_KEYS = new Set(["rectangular", "rimless"])`. `renderTryOnSnapshots` usa esta prioridad: **recorte 2D solo si es frontal → GLB 3D con la pose real de MediaPipe → vectorial de `GlassesOverlay.js`**. `drawPhotoTryOn` y `preloadPhotoTryOn` rechazan cualquier asset no frontal.
    *   **Pose 3D:** el informe lee `facialTransformationMatrixes[0].data` y lo pasa a `GlassesAR.render`, así el GLB respeta yaw/pitch/roll de la foto. `GlassesAR` se carga con `loadGlassesAR()` solo si alguna montura elegida no es frontal y se libera con `dispose()` en `finally`.
    *   **Cat-eye:** deja de depender de la excepción vectorial `VECTOR_ONLY_KEYS`; sigue la misma regla que el resto de formas 3/4. También se corrigió el wayfarer vectorial (barra superior y remaches) para el fallback.
    *   **Validación real:** sobre `piloto-rostros/casos/caso-01.jpg` con MediaPipe real, el recorte 2D frontal y el GLB 3D quedan centrados en las 8 formas. El pipeline exacto del informe generó F01 por 2D y F02 por 3D alineados.
    *   **Pruebas:** `PhotoTryOn.test.js` cubre las 4 reglas de frontalidad (acepta rectangular/rimless, rechaza las 6 formas 3/4, normaliza mayúsculas/`tryon_key` y tolera montura nula).
22. **Calibración fina del montaje 3D (2026-11-13):**
    *   **Causa raíz del giro:** MediaPipe entrega `facialTransformationMatrixes[0].data` en **orden fila (row-major)** y `THREE.Matrix4.fromArray` la interpreta en **orden columna**. Sin transponer, yaw/pitch/roll salían invertidos y la montura giraba hasta ~20° al revés en fotos con inclinación. `poseFromMatrix` ahora hace `new THREE.Matrix4().fromArray(data).transpose()`.
    *   **Centro óptico:** `buildGlbGroup` centraba la caja completa del GLB, incluidas patillas y tornillos, y eso desplazaba la montura hasta 0,48 IPD. Ahora centra por la caja de los cristales: `findLensMeshes` (materiales declarados en `lensMaterials`) + `mainLensMeshes` (descarta tornillos/bordes < 40 % del cristal más ancho) + `boxOfMeshes`. Si el GLB no declara cristales, cae a la caja completa.
    *   **Manifest:** los `y` de las 8 formas quedan en `0` porque el centro de los cristales ya coincide con la línea de los ojos; `aviador` declara `lensMaterials: ["lense"]`.
    *   **Patillas en el informe:** `GlassesAR` gana `clipBack`/`clipBackZ` (plano local `z = -0.15` aplicado con la pose). El informe (`tryOnSnapshot.js`) y el probador de foto (`usePhotoTryOn.js`) lo activan; la cámara en vivo lo mantiene apagado.
    *   **Medición:** sobre 8 rostros reales (`caso-01/03/05/08/12/15/18/20`) el centro de cristales queda en ±0,03 IPD de la línea de ojos y el ángulo <1° salvo `caso-08` (~4° con yaw ~27°, esperado).
    *   **Pruebas:** `pose.test.js` y `scripts/verify_pose.mjs` generan las matrices de prueba en row-major (transponiendo la salida de Three.js) para reflejar la entrada real de MediaPipe.
23. **Controles de lente en el probador (2026-11-13):**
    *   **Panel flotante:** `components/scanner/LensControls.jsx` se monta sobre el preview del paso 2 y del probador (4.ª card), tanto en cámara como en foto. Tiene exactamente tres controles: color, intensidad y opacidad; paleta fija de 8 tonos + selector de color nativo.
    *   **Presets por tipo:** `components/tryon/lensStyle.js` es la fuente única de la paleta (`LENS_COLORS`), los presets internos (`PRESETS`) y los helpers `lensPreset`, `normalizeLensStyle`, `mixLensColor`, `shadeLensColor`, `lensRgba`, `lensGradient` y `lensStyleKey`. Al elegir un tipo de lente, el preset fija color/intensidad/opacidad; después el usuario puede ajustarlos.
    *   **Mezcla:** la intensidad interpola el color neutro `#f2f6ff` con el color elegido y la opacidad controla la transparencia del cristal (tipo transitions). El tipo no se reconstruye por tick: `Frame3D.setLensStyle` muta el material de los cristales ya cargados.
    *   **Motores:** el GLB 3D marca los cristales con `userData.isLens` y aplica el estilo al cargar y en caliente; el recorte 2D tiñe una silueta cacheada por asset+color y la compone con la opacidad; el vectorial usa `lensGradient`. En `rimless` (GLB sin malla de cristal) se prefiere 2D/vectorial.
    *   **Estado:** `Scanner.jsx` guarda `lensStyle` + `lensTouchedRef`, aplica presets al cambiar montura/tipo y lo pasa a `TryOnStudio` y a ambos hooks. `TryState`/`LensStyle` quedan en `src/types.d.ts`; sin cambios en contratos HTTP ni persistencia.
    *   **Pruebas:** `lensStyle.test.js` (14 casos) cubre presets, normalización, mezcla, opacidad y claves de caché.
24. **Preloaders, despertar de Render y modo ligero (2026-11-13):**
    *   **Arranque:** `index.html` incluye un preloader estático con el logo (CSS inline; sin scripts inline por la CSP) que `main.jsx` retira tras dos frames de React. `components/ui/AppPreloader.jsx` es el preloader reutilizable (overlay/página/inline) que usan el `Suspense` de `AppRoutes.jsx` y el home.
    *   **Despertar del backend:** `lib/api.js` expone `wakeBackend({ force })`: comparte una sola petición `GET /health` entre montajes/StrictMode, usa timeout de 60 s y recuerda el éxito 5 min. `components/layout/HomeBoot.jsx` lo dispara al entrar al home, muestra un overlay con logo (mín. 750 ms, máx. 2,8 s en esa versión; ampliado a 12 s en la entrada 28, botón “Continuar sin esperar”) y, si Render sigue arrancando, deja un aviso flotante con reintento. `pages/Scanner.jsx` también lo dispara al montar para enlaces directos a `/scanner`; si el home ya despertó el backend, resuelve desde caché sin petición nueva. No cambia contratos HTTP.
    *   **Modo ligero:** `lib/connection.js` detecta `saveData`, `effectiveType` (`slow-2g`/`2g`/`3g`), `downlink < 1,5 Mbps`, `rtt > 400 ms` y offline; `hooks/useConnectionQuality.js` lo hace reactivo y marca `data-connection="light"` en `<html>`. En ese modo se prioriza el 2D, se piden 640 px de cámara, se reducen fotos/canvas/JPEG, se omite el GLB del informe y no se precarga el chunk del escáner; el 3D manual sigue disponible. `index.css` apaga orbes, desenfoques y animaciones decorativas.
    *   **Precarga:** en red rápida, `HomeBoot` descarga el chunk de `Scanner` a los 1,5 s para adelantar la navegación.
25. **Materiales PBR y realismo del ajuste (2026-11-14):**
    *   **Perfiles por acabado:** `frameStyle.js` añade `FRAME_FINISH`, `frameFinish()` y `frameMaterialProfile()` con metalness, roughness, clearcoat, envMapIntensity y tintStrength para metal, mixto, carey, cristal, mate y acetato. `isDarkColor()` distingue tintes planos de negros.
    *   **Tintado del catálogo:** `GlassesGLB.applyFrameTint` usa `frameMaterials` del manifest y tiñe todos los armazones con el color real; conserva normal/roughness maps, reemplaza solo el mapa base casi negro (luminancia 8×8) y promueve acetato/carey/cristal a `MeshPhysicalMaterial` para el clearcoat. Los metales quedan en `MeshStandardMaterial`.
    *   **Iluminación compartida:** `studioEnvironment.js` configura `SRGBColorSpace`, ACES con exposición 0.95, PMREM de `RoomEnvironment` con `environmentIntensity` 0.65 y `addStudioLights()` (hemi 0.5, key neutra 1.25, fill 0.32, rim 0.5). Lo usan `Frame3D` y `renderGLB`; las lentes llevan clearcoat, ior 1.5 y envMap.
    *   **Colores de carey:** la familia se oscureció a `#4a240a` (oscuro/habana), `#5c3112` (carey) y `#8a5518` (claro/miel) para que el render 3D y el 2D se lean como carey real y no como naranja claro.
    *   **2D:** `PhotoTryOn` conserva brillos con `luminosity` en acetato/carey; en metal/cristal reconstruye el cuerpo con el color del catálogo (`screen` + `multiply`) y añade una veladura blanca limitada con `source-atop` para no teñir el fondo transparente. La sombra evita el doble oscurecimiento y el lente usa `multiply` + recuperación de reflejos.
    *   **Pruebas:** `frameStyle.test.js` cubre acabados, perfiles y hex; `npm test` → **110/110**.

26. **MediaPipe alineado, arranque en frío y GLB optimizados (2026-11-14):**
    *   **Versión única:** `lib/mediapipeConfig.js` expone `MEDIAPIPE_VERSION` (**1.0.1**, igual que `@mediapipe/tasks-vision`), `MEDIAPIPE_WASM_URL` y `MEDIAPIPE_MODEL_URL`. `faceLandmarker.js` y `useLiveCameraTryOn.js` dejaron de hardcodear `0.10.14`; `mediapipeConfig.test.js` falla si el paquete sube sin actualizar la constante.
    *   **Catálogo tras Render frío:** `Scanner.jsx` dispara `wakeBackend()` al montar y, si `listFrames()` falla por timeout, reintenta cuando la promesa del `/health` resuelve. El estado `backendOk` usa la misma promesa compartida.
    *   **Modo ligero manual:** `lib/lightweightPreference.js` guarda `gpv.lightweight` (`1`/`0`/null) con respaldo en memoria; `useConnectionQuality` combina la detección del navegador con la preferencia y `Navbar` ofrece un ciclo **Auto → Ligero → Completo**. Offline siempre gana sobre la preferencia.
    *   **Red de seguridad:** `components/ui/ErrorBoundary.jsx` envuelve `AppRoutes` en `main.jsx`; si un render falla muestra logo, mensaje y botones de recarga/inicio en vez de pantalla en blanco.
    *   **GLB:** `cuadrado` 2,43 → 0,50 MB (poda de 10 juegos de UV sin texturas), `oval` 1,54 → 0,86 MB (texturas planas/sólidas a factores) y `redondo` 1,06 → 0,49 MB (dedup + recompresión conservando normal/roughness). Solo cuantización `KHR_mesh_quantization`, sin Draco/meshopt; validado con `gltf-transform validate` y captura headless del preview.
    *   **Pruebas:** `npm test` → **118/118** (17 archivos).

27. **Accesibilidad y aviso de versión del PWA (2026-11-14):**
    *   **SW en espera:** `public/sw.js` ya no llama `skipWaiting()` en `install`; escucha `SKIP_WAITING` por `postMessage` y sube `VERSION` a `v3`. `lib/pwa.js` expone `isPwaUpdateReady()`, `onPwaUpdate()` y `applyPwaUpdate()`; la recarga por `controllerchange` solo ocurre tras confirmar.
    *   **Aviso:** `components/ui/UpdatePrompt.jsx` (montado en `main.jsx`) muestra "Nueva versión disponible" con **Actualizar** y **Ahora no**, sin bloquear la app. Verificado con un deploy simulado: el aviso aparece, la actualización recarga una vez y el aviso desaparece.
    *   **Probador accesible:** el canvas ampliable del paso 2 y del probador independiente es `role="button"`, `tabIndex=0`, con `aria-label` dinámico y Enter/Espacio; los `<video>` tienen etiqueta. `LensControls` cierra con Escape y devuelve el foco al toggle; toggle, muestras y sliders tienen `:focus-visible`.
    *   **Pruebas:** `npm test` → **118/118**; `test:pwa` → **1/1** con el SW en espera; `test:e2e` → **10/10**.

28. **Escaneo sin monturas, conexión, navegación y realismo (2026-11-19):**
    *   **Cámara del escaneo limpia:** `Scanner.jsx` calcula `liveTryOn = tryOn && !showOriginal && (phase === "catalog" || phase === "tryon")`; en `capture`/`captureFit` `tryState.on` es `false`, así que `useLiveCameraTryOn` dibuja solo los puntos faciales. El armazón 3D en vivo queda para el probador del paso 2 y la opción 4 (`TryOnStudio`).
    *   **Error de conexión:** `lib/api.js` usa `https://glassescanner-backend.onrender.com` como fallback de producción (antes `http://localhost:8000`, causa del error rojo en deploys sin `VITE_API_URL`). `analyzePhoto` reintenta una vez los fallos de red/timeout (seguro: `STORE_PHOTOS=false`). `runAnalysis` distingue `AbortError`, 5xx y red, guarda `lastFailed` y ofrece **↻ Reintentar análisis** sin volver a capturar; si `backendOk === false`, intenta `wakeBackend({ force: true, timeoutMs: 25000 })` antes de subir la foto.
    *   **Navegación:** al cambiar de fase se hace scroll al inicio (salvo informes), `ScanReport` bloquea el scroll del body, resetea su propio scroll, tiene toolbar sticky, cierra con Escape y un único **← Volver al resumen**; se añadieron transiciones suaves (`scannerPhaseIn`, `reportFadeIn`) que se desactivan con `prefers-reduced-motion`.
    *   **Micro-texturas PBR:** `components/tryon/surfaceTextures.js` genera una vez por acabado color/normal/roughness/clearcoat-normal procedurales: grano de acetato + veta de flujo, vetas de carey, cepillado metálico direccional, micro-grano mate y ondulación mínima del cristal. `applySurfaceDetail()` rellena solo los mapas ausentes (respeta las texturas horneadas de `oval`/`redondo`), fija `normalScale`, `clearcoatNormalScale`, `ior` 1.5, `specularIntensity`, sheen cálido en acetato/carey y anisotropía en metal. `Frame3D` y `GlassesGLB` construyen siempre `MeshPhysicalMaterial`; las lentes suben a ior 1.52, envMap 1.35 y clearcoat normal.
    *   **Estudio:** `studioEnvironment.js` sustituye el `RoomEnvironment` por una caja de estudio con softbox superior, laterales frío/cálido, frontal tenue y piso oscuro; PMREM + ACES con exposición 1.0 y `environmentIntensity` 0.8. El metal cepillado recibe reflejos alargados y el acetato no se lava.
    *   **Preloader del home:** `HomeBoot.jsx` muestra el overlay en cada carga completa (ya no una vez por sesión), con contador de segundos, mínimo 0,9 s, máximo 12 s, botón **Continuar sin esperar**, `GET /health` compartido y precarga de `GET /frames`; al terminar deja el aviso flotante "Servidor listo" y, si falla, el de reintento. En red rápida sigue precargando el chunk de `Scanner`.
    *   **Vista previa negra (StrictMode):** los object URLs de `preview`/`fitPreview` se revocaban en el cleanup del efecto; StrictMode simulaba el desmontaje y el `<img>` oculto quedaba sin cargar. Ahora se revoca la URL anterior cuando llega una nueva.
    *   **Pruebas:** `npm test` → **118/118**; `test:e2e` → **10/10** (el cierre del informe se actualizó a **← Volver al resumen**); flujo real verificado con Playwright + backend Render: subida → `/analyze` → `/recommend` → informe → catálogo 3D GLB.

29. **Confirmación del commit e informe entregado (2026-11-24):**
    *   El usuario confirmó los cambios del 19/11 en el commit `a91cb80` (12 archivos; mensaje «4566», pendiente de higiene según §5.7 de `AGENTS.md`). Working tree limpio; deploy lo decide el usuario.
    *   Se entregó el informe técnico completo como PDF A4 de 15 páginas en `../Informe-Fixes-Glassescanner-2026-11-19.pdf` (fuera del repo, no versionado): diagnóstico, cinco fixes con código, tabla de materiales, verificación, archivos modificados, riesgos evitados, pendientes y mensaje de commit sugerido.
    *   Sin cambios en contratos HTTP, Ley 1581 ni assets GLB. Sigue pendiente la validación en hardware real de la cámara en vivo.

30. **Realismo PBR (Plan A) y reemplazos parciales de GLB (2026-11-24):**
    *   Se reemplazaron `aviador.glb` (Khronos `SunglassesKhronos.glb`, CC-BY-4.0, commit `50d60c6`) y `oval.glb` (Innerscene `sunglasses-453a7394`, CC0-1.0, commit `30c18cd`), ampliando `validate_glb_manifest.mjs` para aceptar CC0-1.0 y añadiendo `ensureBoxUVs()` y preservación de `metalnessMap`/`roughnessMap` en `GlassesGLB.js`. Los otros 5 GLB quedaron diferidos por decisión del usuario.
    *   A nivel de código (pendiente de commit): `studioEnvironment.js` refuerza reflejos de bisel y separación trasera (`environmentIntensity` 0.95); `frameStyle.js` pule clearcoat/roughness/`envMapIntensity`; `surfaceTextures.js` regenera carey RGB con domain warping, metal cepillado con `repeat: 2` (anisotropía 0.72) y acetato laminar suave; `GlassesGLB.js` y `Frame3D.js` añaden recubrimiento AR (`iridescence`, `ior` 1.54, `envMapIntensity` 1.85), mezcla hacia blanco en carey para preservar vetas y realce IBL en piezas secundarias; `manifest.json` ajusta `aviador` (`["temples"]`) y `rimless` (`lensMaterials`).
    *   Sin cambios en contratos HTTP ni Ley 1581.

31. **Colocación, escala, pose y oclusión 3D/2D (2026-11-25):**
    *   **Texturas/UVs uniformes y carey saturado:** `GlassesGLB.ensureBoxUVs()` genera proyección triplanar proporcional en todas las mallas sin mapas horneados (resolviendo UVs comprimidas como `0.24×0.06` en `cat-eye` o estiradas en `rectangular`/`wayfarer`), y `surfaceTextures.js` aumenta contraste/frecuencia del carey procedural.
    *   **Escala y pivote 3D:** `buildGlbGroup()` escala por el ancho del frente óptico (`frontBox`) en lugar de las patillas abiertas (`oval`/`wayfarer`/`redondo` recuperan su ancho real), centra `z` en el plano óptico de los cristales y calcula `clipBackZ` seguro detrás de bisagras (sin mutilar `wayfarer`).
    *   **Pose en giros y cámara en vivo:** `Frame3D.estimatePose()` usa píxeles reales (`cw`, `ch`) y la punta nasal (`lm[1]`) para el `pitch` de respaldo; `render()` aplica `Euler(-pitch, -yaw, -roll, "YXZ")` (corrigiendo inversión de `yaw` y `pitch`), compensa el acortamiento por `cos(yaw)` y añade un oclusor craneal invisible (`colorWrite: false, depthWrite: true`) calibrado con `234`/`454` para ocultar la patilla lejana al girar. En vivo, `useLiveCameraTryOn` deduplica frames por `currentTime` y aplica suavizado adaptativo (`0.35..0.85`) sincronizado entre landmarks y `poseSmoothing`. `manifest.json` calibra `y` por forma (`oval` `-0.04`, `aviador` `-0.06`, `redondo` `-0.02`, `rimless` `+0.02`).
    *   **Motores 2D y CSS:** `PhotoTryOn.js` escala según `ancho_total_mm / ipd`, `GlassesOverlay.js` centra los lentes en `±(A+D)/2` a lo largo del eje ocular y `Scanner.css` añade `display: block` al canvas base para evitar desfase vertical de 4 px en foto.

32. **Refactor final: realismo, centrado, navegación, reporte y orientación 3D (2026-12-01):**
    *   **Realismo de materiales:** `surfaceTextures.js` a **512 px**, cepillado metálico curvado (sigue el arco del aro), rango de roughness más amplio y anisotropía 0.72 → 0.85; `GlassesGLB.js` reduce el lavado del carey (0.68/0.72 → 0.55/0.6); `studioEnvironment.js` baja `environmentIntensity` 0.95 → 0.85.
    *   **Centrado:** `estimatePose` añade `noseShift` (clamp ±5 %) y `render()` lo aplica para que el puente caiga sobre la nariz en rostros asimétricos.
    *   **Navegación:** `usePhotoTryOn` cachea la detección (landmarks + matriz) por `preview`, evitando re-ejecutar MediaPipe en cada cambio de montura/lente/opacidad.
    *   **Reporte y re-escaneo:** `runAnalysis` (rama `fit`) refresca `metrics`/`recs`/`detectedShape`/`scanMeta` para que hub y catálogo muestren los porcentajes recalculados; `tryOnSnapshot.MAX_SIDE` 1000 → 1280; la sección 4 del informe se etiqueta «recalculada con este escaneo».
    *   **Orientación en vivo:** suavizado exponencial de **posición y escala** (no solo rotación) en `Frame3D.render`; cámara en **modo espejo** (`.scanner__camwrap` video/overlays con `scaleX(-1)`, la captura sale sin espejar).
    *   Plan versionado en `PLAN_REFACTOR_FINAL.md`. Sin cambios en contratos HTTP, Ley 1581 ni assets GLB.

## Verificación técnica 2026-12-01 (refactor final)
*   `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **119/119** (17 archivos); `test:e2e` → **10/10**.
*   `build` → OK (`Scanner` 102.62 kB, `Frame3D` 25.23 kB diferido; ningún chunk > 500 kB).
*   `test:pose` → **16/16** (añadida la corrección por puente nasal); `test:alignment` → **19/19**; `validate:glb` → **8/8**; `validate:pwa` → OK.
*   Pendiente de hardware real: cámara en vivo en modo espejo y suavizado de posición/escala.

## Verificación técnica 2026-11-25 (colocación y encaje)
*   `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **119/119**; `validate:glb` → **8/8**; `test:pose` → **14/14**; `test:alignment` → **19/19**; `build` OK; `validate:pwa` OK; `test:e2e` → **10/10**.

## Verificación técnica 2026-11-24 (Plan A — realismo PBR)
*   `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **118/118**; `validate:glb` → **8/8**; `test:pose` → **14/14**; `test:alignment` → **19/19**; `build` OK (`Scanner` 101.40 kB, `Frame3D` 22.89 kB); `validate:pwa` OK.

## Verificación técnica 2026-11-24 (confirmación + entregable)
*   Working tree limpio; commit `a91cb80` verificado con `git show --stat` (12 archivos, 642 inserciones / 115 borrados).
*   Gate revalidado sin cambios: `lint`/`lint:eslint`/`lint:css`/`typecheck` → **0**; `npm test` **118/118**; `test:e2e` **10/10**; `build` OK; `test:pose` **14/14**; `test:alignment` **19/19**; `validate:glb` **8/8**; `validate:pwa` OK.
*   PDF revisado página por página (portada, índice, secciones de Fixes 1/4 y cierre), 15 páginas, encabezado/pie con numeración y logo incrustado.

## Verificación técnica 2026-11-19 (escaneo sin monturas + realismo)
*   Frontend `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **118/118** (17 archivos); `npm run test:e2e` → **10/10**.
*   `npm run build` → OK (`Scanner` 101.4 kB, `Frame3D` 21.24 kB diferido, Three.js en 47/248/352 kB; ningún chunk > 500 kB).
*   `test:pose` → **14/14**; `test:alignment` → **19/19**; `validate:glb` → **8/8**; `validate:pwa` → OK. `test:pwa` no se ejecutó esta ronda (sin cambios en SW/manifest).
*   Flujo real con Playwright + backend Render: home con overlay → subida de foto → `POST /analyze` (200) → `POST /recommend` (200) → informe → vuelta al resumen → catálogo con montura 3D GLB sobre la foto. Sin errores de consola salvo los avisos de MediaPipe/WebGL.
*   Validación visual: preloader del home con contador y salto; toolbar del informe sticky con **← Volver al resumen**; canvas de vista previa con la foto (858×1280) y armazón 3D; sin montura en las fases de captura por construcción (`tryState.on === false`).

## Verificación técnica 2026-11-14 (materiales PBR)
*   Frontend `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **118/118** (17 archivos); `test:pose` → **14/14**; `test:alignment` → **19/19**.
*   `npm run test:e2e` → **10/10**; `test:pwa` → **1/1**; `validate:glb` → **8/8**; `validate:pwa` → OK.
*   `npm run build` → OK (`Scanner` 99.4 kB, `Frame3D` 16.66 kB diferido, Three.js en 47/248/352 kB; ningún chunk > 500 kB).
*   GLB: `cuadrado` 0,50 MB · `oval` 0,86 MB · `redondo` 0,49 MB; comparación visual headless antes/después sin diferencias.
*   PWA: `test:pwa` → **1/1** con el SW en espera; ciclo de actualización verificado con deploy simulado (aviso → Actualizar → recarga → sin aviso).
*   Validación visual aislada: GLB de carey, dorado, negro, plateado y lentes claros/polarizados con brillos y sin artefactos; recorte 2D de carey y metal con reflejos y sin rectángulo de fondo.

## Verificación técnica 2026-11-13 (preloaders y modo ligero)
*   Frontend `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **104/104** (10 nuevos: 6 de `connection.test.js` y 4 de `wakeBackend`); `test:pose` → **14/14**; `test:alignment` → **19/19**.
*   `npm run test:e2e` → **10/10**; `test:pwa` → **1/1**; `validate:glb` → **8/8**; `validate:pwa` → OK.
*   `npm run build` → OK (`Scanner` 97.76 kB, `Frame3D` 14.00 kB diferido, Three.js en 45/246/352 kB).
*   `connection.test.js` cubre API ausente, save-data, 3G/2G/slow-2G, downlink/RTT y offline; `api.test.js` cubre deduplicación, caché/expiración de 5 min y reintento de `wakeBackend`.

## Verificación técnica 2026-11-13 (controles de lente)
*   Frontend `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **94/94** (14 nuevos de `lensStyle.test.js`); `test:pose` → **14/14**; `test:alignment` → **19/19**.
*   `npm run test:e2e` → **10/10**; `validate:glb` → **8/8**; `validate:pwa` → OK; `build` → OK (`Scanner` 96.66 kB, `Frame3D` 14.02 kB diferido).
*   Validación visual: GLB 3D (cambio rojo→verde en caliente), recorte 2D (rojo/verde con reflejos), vectorial (oscuro/medio/claro) y panel flotante sobre el montaje sin que lo recorte el zoom.

## Verificación técnica 2026-11-13
*   Frontend `npm run lint`, `lint:eslint`, `typecheck` → **0 hallazgos**.
*   `npm test` → **80/80**; `test:pose` → **14/14**; `test:alignment` → **19/19**.
*   `npm run test:e2e` → **10/10**; `validate:glb` → **8/8**; `build` → OK (`Scanner` 90.76 kB, `Frame3D` 13.31 kB diferido).
*   Validación visual del pipeline exacto (`renderTryOnSnapshots`) sobre `caso-01` (frontal), `caso-08` (3/4, yaw ~27°) y `caso-20`: 2D frontal y GLB 3D centrados; las 6 formas 3D conservan el aro completo y sin patillas sobre las mejillas.

## Verificación técnica 2026-12-04
*   **Solo GLB:** se retiraron el armazón procedural, el try-on vectorial, el motor de recortes 2D (`PhotoTryOn.js`), `public/tryon/` y el selector 2D/3D. El probador (foto y cámara en vivo), la sección «Vista previa + probador» y el informe usan únicamente modelos GLB.
*   **Informe verificado con MediaPipe real + WebGL:** la foto de prueba generó los dos montajes con `rectangular-cam2` y `redondo-small` (GLB visibles, sin sustitutos). `SkeletonUtils.clone` corrige los `SkinnedMesh` que salían vacíos y `redondo-small` queda con `rot [0,-90,0]`.
*   **Informe frontal:** los montajes conservan el `pitch`/`roll` de la foto pero fuerzan `yaw = 0`, así los lentes miran al frente aunque el rostro esté en 3/4. Verificado con una foto 3/4 real.
*   **Orientación inicial de modelos:** `redondo-small` `rot [0,-90,0]` (F19/F23/F24), `wayfarer-moscot` `[0,90,0]`, `rimless` `[0,-90,0]` (F57/F58/F60), `rimless-gold` `[0,-90,0]` (F61/F62/F64), `rimless-titanium` 0 (F59/F63); `redondo`/`redondo-black` ya son frontales. `oval-specs` frontal; F30 ya no usa el `oval.glb` viejo. Verificado en el probador con F19/F30/F44/F57/F59/F61.
*   **Catálogo de 22 GLB y color manual:** se retiraron los 6 modelos sin fuente y `FrameColorControls` permite recolorear el armazón en caliente; `Frame3D.setFrameColor` evita reconstruir el SkinnedMesh. Verificado con Dorado/Azul sobre F01.
*   **Vista previa + probador:** solo se ofrecen monturas con compatibilidad **>= 70 %**; el `FrameStrip`, el selector en vivo y la montura activa se filtran, y `applyFrameModels` descarta frames sin un modelo de los 22 GLB. Verificado con el E2E: F01 (88) visible, F02 (61) oculta.
*   **Controles manuales:** Tamaño, Altura, Lados, Girar, Inclinación y **Orientación** (yaw ±30°, hacia dónde miran los lentes), con reinicio al cambiar de montura.
*   Frontend `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **129/129**; `npm run test:e2e` → **10/10**; `npm run build` → OK (`Scanner` 97.2 kB; Three.js diferido).
*   `npm run test:pose` → **16/16**; `npm run test:alignment` → **19/19**; `npm run validate:glb` → **22 modelos** con avisos de licencia pendientes; `npm run validate:pwa` → OK.

## Verificación técnica 2026-11-12
*   Frontend `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **80/80** (4 de frontalidad en `PhotoTryOn.test.js`).
*   `npm run test:pose` → **14/14**; `npm run test:alignment` → **19/19**.
*   `npm run test:e2e` → **10/10**; `npm run validate:glb` → **8/8**; `npm run validate:pwa` → OK.
*   `npm run build` → OK (`Scanner` 90.73 kB, `Frame3D` 12.41 kB diferido, Three.js en 45/246/352 kB).
*   Validación visual real (MediaPipe Python + Chromium) sobre `piloto-rostros/casos/caso-01.jpg`: 2D frontal alineado en `rectangular`/`rimless`, GLB 3D frontal y centrado en las 8 formas.

## Verificación técnica 2026-11-11
*   Frontend `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **76/76** (8 de anclas y 2 de iris en `measureGlasses`).
*   `npm run test:pose` → **14/14**; `npm run test:alignment` → **19/19**.
*   `npm run test:e2e` → **10/10**; `npm run validate:glb` → **8/8**; `npm run validate:pwa` → OK.
*   `npm run build` → OK (`Scanner` 90.28 kB, `Frame3D` 12.41 kB diferido, Three.js en 45/246/352 kB).

## Verificación técnica 2026-11-10
*   Frontend `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **66/66** (10 de ranking/diversidad); `npm run test:e2e` → **10/10**.
*   `npm run build` → OK (`Scanner` 89.22 kB; miniaturas copiadas a `dist/frames/thumbs`).
*   `npm run test:pose` → **14/14**; `npm run validate:glb` → **8/8**; `npm run validate:pwa` → OK; `npm run test:pwa` → **1/1**.
*   Informe con 10 monturas sobre el catálogo real: 10 tarjetas, **0 miniaturas rotas** y captura de impresión a 5 columnas × 2 filas.

## Verificación técnica 2026-11-09
*   Frontend `npm run lint`, `lint:eslint`, `lint:css`, `typecheck` → **0 hallazgos**.
*   `npm test` → **60/60** (incluye 7 de resiliencia HTTP y 1 de registro PWA); `npm run test:e2e` → **10/10**.
*   `npm run build` → OK (`Scanner` 87.91 kB, `Three.js` diferido en chunks de 45/246/352 kB).
*   `npm run test:pose` → **14/14**; `npm run validate:glb` → **8/8**.
*   `npm run validate:pwa` → OK; `npm run test:pwa` → **1/1** (SW registrado y shell servido sin red).
*   Grilla de las 8 formas y montajes de dos cat-eye sobre `piloto-rostros/casos/caso-01.jpg`: cat-eye ya usa el vectorial, alineado y con tinte correcto (negro y rojo).

## Verificación técnica 2026-10-29
*   Frontend `npm run lint` → **0 warnings**.
*   Frontend `npm run build` → OK (`Scanner` 44.62 kB, `Frame3D` 12.33 kB diferido).
*   `npm run test:pose` → **14/14**.
*   `npm run validate:glb` → **8/8**.
*   Comparativa visual A/B sobre `piloto-rostros/casos/caso-01.jpg`: 3D alineado, patillas detrás de la sien y F04 visiblemente más ancha que F01.

## Deuda técnica resuelta
*   ✓ `temporal_est` dinámico derivado de landmarks en backend y frontend.
*   ✓ `[dbg...]` verbose revertido a mensaje limpio en 400 de `/analyze`.
*   ✓ `.gitignore` presente y activo en backend.
*   ✓ `api.js` completo con optica_id, feedback y CRUD.
*   ✓ Funnel de landing reparado hacia `/scanner` y `/catalogo`.
*   ✓ Soporte completo de 8 formas en el probador con GLB y 64 monturas en stock.
*   ✓ Fix del sesgo de forma por aspecto de imagen (distancias en píxeles + test de regresión).
*   ✓ Scoring con centrado óptico real (IPD) y contraste en 3 niveles; umbrales 80/60.
*   ✓ Feedback por caso con forma real vs. detectada, marco puesto y `va_bien`.
*   ✓ Clasificador de 7 formas: reglas primarias validadas contra los 7 arquetipos (`test_face_shape_validation.py`) y ML opt-in; el modelo proxy **no está validado** con ground truth real.
*   ✓ Anotador v2 con métricas, badges comparativos y accuracy en vivo.
*   ✓ Script de accuracy con comparación ML vs reglas vs ground truth.
*   ✓ Probador con GLB real y recortes 2D fotográficos frontales en `/scanner` y descarga HD; sin armazón procedural ni dibujo vectorial.
*   ✓ `Scanner.jsx` desacoplado en hooks, componentes y utilidades (1011 → 421 líneas).
*   ✓ Three.js/`Frame3D` fuera del chunk inicial y descargado solo al activar el 3D.
*   ✓ `frameColorHex` y la clasificación de tintes unificados en `frameStyle.js`.
*   ✓ Manifest GLB validado automáticamente (`npm run validate:glb`, 8/8).
*   ✓ Lint sin warnings tras separar el contexto de tema y `useTheme`.

## Próximos Pasos (Hoja de Ruta)
1.  **Definir alcance del rebranding** Grupo Prisma Visión (empresa vs. producto) y, si aplica, unificar nombre/colores/dominio en front, metadatos y consentimiento. *Pendiente por decisión del usuario.*
2.  **Ampliar el ground truth:** los 30 casos ya tienen `forma_real`, pero el reentrenamiento con ellos dio LOO 13 %. Recolectar **n≥60** casos reales de óptica (incluyendo `corazon` y `triangular`) antes de volver a entrenar. `va_bien` no aplica al lote de stock sin gafas.
3.  **Scoring:** recalibrado 2026-10-20 (provisional). Revisar con `RECALIBRACION.md` cuando haya `n≥30` de feedback; no mover pesos con la muestra actual.
4.  **Feedback:** circuito listo (`/scanner` → `/piloto` → `/feedback/stats`), pendiente recolectar casos reales y revisar `fit_rate` / `shape_accuracy`.
5.  Piloto real en óptica según `PILOTO_30.md`.
6.  **Validar los 8 GLB en móvil real** (iOS Safari / Android) y ajustar `rot`/`y` del manifest con fotos de prueba; el validador actual solo comprueba archivo, metadatos y licencia.
7.  **Higiene de repo:** commitear o ignorar `src/assets/data/`, usar mensajes descriptivos y añadir CI que ejecute lint, build, `test:pose`, `validate:glb` y pytest. El code-splitting ya está resuelto.
8.  **Reentrenar clasificador ML:** solo tras el punto 2 y con features nuevas (contorno de mandíbula, ángulo gonial, profundidad 3D); no volver a usar el proxy ni presentar accuracy no validada. Mientras tanto, la corrección manual en `/scanner` es el mecanismo principal.

