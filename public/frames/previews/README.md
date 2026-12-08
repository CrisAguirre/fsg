# Previews de monturas

Renders de los **22 GLB** de `public/glasses/models` (y los GLB de la raíz de
`public/glasses`). Sustituyen las fotos genéricas por forma en el catálogo, el
paso 2, el probador y el informe.

- Vista 3/4, 900 × 600, fondo neutro oscuro y patas abiertas.
- Generados con `renderGLB` sobre el modelo real de cada frame canónico.
- Si se reemplaza o reorienta un GLB, hay que regenerar su preview para que la
  foto y el modelo sigan coincidiendo.

El mapeo frame → modelo vive en `src/lib/canonicalFrames.js`.
