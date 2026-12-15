# Modelos 3D GLB (`public/glasses/`)

> **Stock GPV (remoto, Cloudflare R2).** Los 709 modelos del stock no están en
> esta carpeta ni en `manifest.json`. Se sirven desde el bucket R2 `gpv26`:
> `stock_catalog.json` (fichas ligeras para `/catalogo`), `stock_manifest.json`
> (manifiesto 3D con `lensContours`; `GlassesGLB` lo consulta solo si el id no
> está en `/glasses/manifest.json`) y `previews/<slug>.jpg` (miniaturas).
> Constantes y carga: `src/lib/stockCatalog.js`. Atribución en `LICENSES.md`.

El probador (cámara en vivo y foto), la vista previa del catálogo y los montajes
del informe usan **solo** estos GLB. No hay armazón procedural ni recortes 2D de
respaldo: si un modelo no carga, la UI avisa y no dibuja un sustituto.

## Catálogo

`manifest.json` es la fuente de verdad:

- Las **7 formas disponibles** (`rectangular`, `cuadrado`, `redondo`, `oval`,
  `aviador`, `wayfarer`, `rimless`) apuntan al modelo por defecto. `cat-eye`
  queda pendiente hasta cargar sus GLB.
- `models` contiene los **22 modelos** del inventario. Cada montura recibe un
  `modelo` determinista dentro del pool de su forma; el selector del probador
  permite forzar cualquiera de ellos.
- `oval` usa `models/oval-specs.glb`. El antiguo `oval.glb` (Innerscene) se
  retiró: no forma parte de los 22 archivos del inventario.
- Los modelos sin archivo fuente en el inventario se retiraron del manifest y
  del frontend (rectangular-white/adidas, cuadrado-hipster, cat-eye, cat-eye-9,
  cat-eye-alt).

## Campos principales

- `file`: ruta del GLB dentro de esta carpeta.
- `rot`: rotación en grados `[x, y, z]` para orientar el modelo hacia la cámara.
- `y`: desplazamiento vertical en unidades de IPD.
- `scale` / `targetWidth`: ajuste de tamaño; `targetWidth` tiene prioridad.
- `lensMaterials` / `lensOpacity`: nombres históricos de los materiales de
  cristal; la geometría del lente se retiró de los GLB y la app la genera con
  los controles de color/intensidad/opacidad.
- `lensContours`: contorno normalizado de la abertura real del marco (dos
  lentes). Si falta, la app usa una silueta de respaldo según la forma.
- `frameMaterials` / `frameColor`: materiales del marco que se recolorean.
- `source`, `title`, `author`, `author_url`, `source_url`, `license` y
  `modified`: atribución y trazabilidad.
- El **color del armazón** es independiente del GLB: el probador tiñe el marco
  con el color del catálogo o con el que elija el usuario (`FrameColorControls`).
  No hace falta cargar un GLB distinto por cada color.

`src/components/tryon/GlassesGLB.js` carga el manifest, cachea cada GLB y lo
normaliza en runtime (centrado, escala por ancho real/IPD y tintado). Los GLB con
armadura (`SkinnedMesh`) se clonan con `SkeletonUtils` para que el esqueleto
quede ligado al clon. `GlassesAR` aplica después la pose de la cabeza.

## Reglas

- **Solo se muestran modelos declarados en `models`.** Si una montura no tiene
  un GLB de los 22, no debe aparecer en el probador.
- Las variantes nuevas están marcadas como **atribución pendiente** en
  [`LICENSES.md`](./LICENSES.md). No publicar un GLB con licencia NC/ND/SA.
- Para agregar una montura: exportar el GLB, copiarlo a `models/`, declararlo en
  `manifest.json`, sumar la atribución a `LICENSES.md` y `/creditos-3d`, y
  ejecutar `npm run validate:glb`.
- Revisar visualmente la orientación (`rot`) antes de sumar un modelo al pool.
