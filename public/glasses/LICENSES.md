# Atribuciones de los modelos 3D

> ⚠️ **ATRIBUCIÓN PENDIENTE** — Las variantes nuevas se integraron a pedido del
> responsable del producto y aún **no tienen licencia confirmada**. Falta
> registrar autor, fuente y licencia (CC0 / CC-BY-4.0) de cada una.
> `validate:glb` fallará hasta completarlo.

Los modelos se distribuyen bajo licencias abiertas ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
o [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)). Se normalizan
en tiempo de ejecución (centrado, rotación, escala por IPD y ajuste de
materiales); la geometría original no se edita en disco.

| Forma | Modelo (id) | Archivo local | Obra original | Autor | Licencia | Peso |
|---|---|---|---|---|---|---|
| Rectangular | `rectangular` | `rectangular.glb` | `black_rectangular_eyeglasses.glb` | Pendiente de atribución | PENDIENTE | 13.21 MB |
| Rectangular | `rectangular-metal` | `models/rectangular-metal.glb` | `black_rectangular_metal-frame_eyeglasses.glb` | Pendiente de atribución | PENDIENTE | 8.04 MB |
| Rectangular | `rectangular-cam` | `models/rectangular-cam.glb` | `pervert_glasses.glb` | Pendiente de atribución | PENDIENTE | 2.25 MB |
| Rectangular | `rectangular-cam2` | `models/rectangular-cam2.glb` | `pervert_glasses_4.glb` | Pendiente de atribución | PENDIENTE | 3.22 MB |
| Rectangular | `rectangular-safety` | `models/rectangular-safety.glb` | `safety_glasses_gross.glb` | Pendiente de atribución | PENDIENTE | 8.57 MB |
| Cuadrado | `cuadrado` | `cuadrado.glb` | `square+plain_glasses.glb` | Pendiente de atribución | PENDIENTE | 1.72 MB |
| Cuadrado | `cuadrado-black` | `models/cuadrado-black.glb` | `black_square_eyeglasses.glb` | Pendiente de atribución | PENDIENTE | 3.46 MB |
| Redondo | `redondo` | `redondo.glb` | `ray_ban_circle_glasses.glb` | Pendiente de atribución | PENDIENTE | 3.76 MB |
| Redondo | `redondo-black` | `models/redondo-black.glb` | `black_round_eyeglasses.glb` | Pendiente de atribución | PENDIENTE | 8.18 MB |
| Redondo | `redondo-small` | `models/redondo-small.glb` | `glasses_circle_small.glb` | Pendiente de atribución | PENDIENTE | 6.55 MB |
| Oval | `oval-specs` | `models/oval-specs.glb` | `eyeglass_specs2.glb` | Pendiente de atribución | PENDIENTE | 4.25 MB |
| Aviador | `aviador` | `aviador.glb` | `aviator_glasses.glb` | Pendiente de atribución | PENDIENTE | 7.54 MB |
| Aviador | `aviador-red` | `models/aviador-red.glb` | `gafas_aviator_red.glb` | Pendiente de atribución | PENDIENTE | 16.04 MB |
| Aviador | `aviador-orange` | `models/aviador-orange.glb` | `gafas_polaoid_orange.glb` | Pendiente de atribución | PENDIENTE | 4.23 MB |
| Wayfarer | `wayfarer` | `wayfarer.glb` | `glasses_-_moscot_zev-tt_se.glb` | Pendiente de atribución | PENDIENTE | 2.30 MB |
| Wayfarer | `wayfarer-moscot` | `models/wayfarer-moscot.glb` | `eyewear_moscot_d_black.glb` | Pendiente de atribución | PENDIENTE | 5.39 MB |
| Wayfarer | `wayfarer-orange` | `models/wayfarer-orange.glb` | `gafas_rayban_classicgross_orange.glb` | Pendiente de atribución | PENDIENTE | 4.58 MB |
| Wayfarer | `wayfarer-plastic` | `models/wayfarer-plastic.glb` | `plastic_sunglasses.glb` | Pendiente de atribución | PENDIENTE | 0.83 MB |
| Wayfarer | `wayfarer-rims` | `models/wayfarer-rims.glb` | `wayfarer_sunglasses_eyeglasses_rims.glb` | Pendiente de atribución | PENDIENTE | 1.98 MB |
| Cat-Eye | `cat-eye-metal-rose` | `models/cat-eye-metal-rose.glb` | Modelado original (F52) | Grupo Prisma Visión | CC-BY-4.0 | 0.32 MB |
| Cat-Eye | `tg-629-pasta` | `models/tg-629-pasta.glb` | Modelado original (TG 629 Pasta / F53) | Grupo Prisma Visión | CC-BY-4.0 | 0.08 MB |
| Rimless | `rimless` | `rimless.glb` | `eyeglasses_specs.glb` | Pendiente de atribución | PENDIENTE | 14.42 MB |
| Rimless | `rimless-gold` | `models/rimless-gold.glb` | `eyeglasses_specs_gold.glb` | Pendiente de atribución | PENDIENTE | 15.45 MB |
| Rimless | `rimless-titanium` | `models/rimless-titanium.glb` | `titanium_plain_frame_glass (1).glb` | Pendiente de atribución | PENDIENTE | 4.38 MB |

La página `/creditos-3d` de la aplicación muestra la atribución al usuario final.

## Stock GPV (catálogo externo en Cloudflare R2)

Los modelos de stock GPV (Lotes 1 a 8: 709 monturas) **no** viven en
`public/glasses/models/` ni en `manifest.json`. Se publican en el bucket R2
`gpv26` (`https://pub-9fd7d31949dc4d839bbb290539c36b49.r2.dev`) y se listan en
`stock_catalog.json` (fichas) y `stock_manifest.json` (visor 3D).

- **Origen:** modelado procedural propio (Blender 5.3 headless) a partir de las
  láminas del cliente en `Stock GPV/`.
- **Autor:** Grupo Prisma Visión.
- **Licencia:** stock propietario del cliente (GPV Stock); exhibición y prueba
  virtual dentro de la app. No es un banco de modelos abierto.
- **Miniaturas:** `previews/<slug>.jpg` renderizadas del mismo GLB.
