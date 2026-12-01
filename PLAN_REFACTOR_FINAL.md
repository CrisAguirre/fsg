# Plan de refactorización final — Glassescanner

> Fecha: 2026-12-01 · Alcance: frontend `fsg` · Backend: sin cambios.
> Objetivo: cerrar los puntos débiles de realismo de materiales, centrado de
> monturas, navegación, reporte/re-escaneo y orientación 3D en cámara en vivo.
> Sin cambios en contratos HTTP (`POST /analyze`, `POST /recommend`, `GET /frames`,
> `POST /feedback`, CRUD de marcos), Ley 1581 ni assets GLB (licencias intactas).

## Decisiones de alcance (confirmadas)

1. **Cámara en vivo en modo espejo** (selfie): video + overlays espejados de forma
   consistente. La captura sigue saliendo sin espejar (el `drawImage` lee el frame
   crudo del `<video>`; el `transform` CSS no lo altera).
2. **Re-escaneo con montura refresca hub y catálogo**: el 2.º escaneo recalcula
   `/recommend` y actualiza también `recs`/`metrics` del resumen y del catálogo.
3. **Ejecución en un solo bloque**, con el gate completo al final, y este plan
   versionado en el repo.

## Eje A — Realismo de materiales

- `surfaceTextures.js`: texturas procedurales a **512 px**; cepillado metálico
  curvado (sigue el arco del aro) y rango de roughness más amplio para que la
  microvariación se lea; anisotropía de metal de 0.72 → 0.85.
- `GlassesGLB.js`: reduce el `lerp` blanco del carey (0.68/0.72 → 0.55/0.6) para
  no lavar el contraste de las vetas (sobre todo `oval`).
- `studioEnvironment.js`: `environmentIntensity` 0.95 → 0.85 (menos contraste duro).

## Eje B — Centrado de monturas

- `Frame3D.js` (`estimatePose`): nueva corrección horizontal `noseShift` que
  desplaza el armazón para que el puente caiga sobre la nariz cuando el rostro
  es asimétrico (clamp ±5 % del ancho).
- `scripts/verify_pose.mjs`: casos de nariz centrada y descentrada.

## Eje C — Navegación fluida

- `usePhotoTryOn.js`: cachear la detección (landmarks + matriz) por `preview`
  para no re-ejecutar MediaPipe en cada cambio de montura/lente/opacidad.

## Eje D — Reporte realista + re-escaneo

- `Scanner.jsx` (`runAnalysis`, rama `fit`): refresca `metrics`/`recs`/
  `detectedShape`/`scanMeta` para que el hub y el catálogo muestren los
  porcentajes recalculados.
- `tryOnSnapshot.js`: `MAX_SIDE` 1000 → 1280 (montajes más nítidos).
- `ScanReport.jsx`: etiqueta la sección 4 como «recalculada con este escaneo»
  en el informe de ajuste.

## Eje E — Orientación/posición 3D en cámara en vivo

- `Frame3D.js` (`render`): suavizado exponencial de **posición y escala** (no solo
  rotación) con el mismo `poseSmoothing`, para que la montura quede pegada al
  rostro sin bailar. Resetea el estado al cambiar de modelo o al limpiar.
- `Scanner.css`: regla de **espejo** para `.scanner__camwrap .scanner__video` y
  `.scanner__camwrap .scanner__overlay` (`transform: scaleX(-1)`).

## Gate de verificación

`lint` · `lint:eslint` · `lint:css` · `typecheck` · `npm test` · `build` ·
`test:pose` · `test:alignment` · `validate:glb` · `validate:pwa` · `test:e2e`.
Pendiente de hardware real: cámara en vivo (el E2E la mockea).
