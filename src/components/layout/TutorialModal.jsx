import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./TutorialModal.css";

/**
 * Definición ordenada del recorrido interactivo tipo spotlight.
 * Se muestran dinámicamente solo los pasos cuyo elemento objetivo esté
 * visible en la pantalla y el paso actual, garantizando que el recorte
 * luminoso siempre apunte a un botón o sección real.
 */
const TOUR_TARGETS = [
  {
    selector: '[data-tour="nav-brand"]',
    badge: "Menú superior",
    title: "Inicio · Grupo Prisma Visión",
    desc: "Pulsa el logo o el nombre de la óptica en cualquier momento para regresar al Escáner Facial (6 pasos).",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="nav-links"]',
    badge: "Menú superior",
    title: "Navegación principal",
    desc: "Accede al Catálogo (1 321 monturas 3D), la página de Información institucional o el Acceso opcional del personal.",
    preferred: "bottom",
    padding: 8,
    radius: 999,
  },
  {
    selector: '[data-tour="nav-menu"]',
    badge: "Menú móvil",
    title: "Menú desplegable",
    desc: "Abre los accesos a Escáner, Catálogo, Información y Acceso desde celular o tablet.",
    preferred: "bottom",
    padding: 6,
    radius: 999,
  },
  {
    selector: '[data-tour="nav-power"]',
    badge: "Menú superior",
    title: "Velocidad y calidad: Normal / Light",
    desc: "Elige Normal para máxima calidad 3D y texturas, o Light si tienes Internet lento o usas datos móviles.",
    preferred: "bottom",
    padding: 6,
    radius: 26,
  },
  {
    selector: '[data-tour="nav-manual"]',
    badge: "Menú superior",
    title: "Manual de Usuario en PDF",
    desc: "Descarga directamente el manual oficial en PDF membreteado con el logo y nombre de Grupo Prisma Visión.",
    preferred: "bottom",
    padding: 6,
    radius: 999,
  },
  {
    selector: '[data-tour="nav-theme"]',
    badge: "Menú superior",
    title: "Vista Diurna / Nocturna",
    desc: "Alterna entre modo claro y oscuro según la iluminación de la óptica o tu preferencia visual.",
    preferred: "bottom",
    padding: 6,
    radius: 999,
  },
  {
    selector: '[data-tour="step-reset"]',
    badge: "Cabecera de cada paso",
    title: "Reiniciar prueba",
    desc: "Siempre visible en la esquina superior de cada paso activo: borra la foto temporal de sesión y vuelve al Paso 1.",
    preferred: "bottom",
    padding: 7,
    radius: 22,
  },
  {
    selector: ".step-gallery__panel.is-active .step-gallery__header",
    badge: "Paso activo",
    title: "Encabezado del paso actual",
    desc: "Te indica en qué paso vas (1 al 6). Puedes regresar a pasos anteriores desbloqueados pulsando las pestañas laterales.",
    preferred: "bottom",
    padding: 4,
    radius: 14,
  },
  {
    selector: ".scanner__consent",
    badge: "Paso 1 · Consentimiento",
    title: "Autorización Ley 1581",
    desc: "Marca esta casilla para autorizar el análisis orientativo. Ninguna fotografía se almacena en el servidor.",
    preferred: "bottom",
    padding: 8,
    radius: 12,
  },
  {
    selector: '[data-tour="step1-accept"]',
    badge: "Paso 1 · Consentimiento",
    title: "Acepto y continuar",
    desc: "Una vez marcada la casilla, este botón se habilita y te lleva al Paso 2 para capturar o subir la foto.",
    preferred: "top",
    padding: 7,
    radius: 16,
  },
  {
    selector: '[data-tour="step1-skip"]',
    badge: "Paso 1 · Acceso rápido",
    title: "Probar monturas sin escanear",
    desc: "Salta directamente al Probador 3D libre (Paso 6) para probar armazones sin hacer análisis facial previo.",
    preferred: "top",
    padding: 7,
    radius: 16,
  },
  {
    selector: '[data-tour="step2-tips-btn"]',
    badge: "Paso 2 · Ayuda de foto",
    title: "Ver instrucciones",
    desc: "Despliega u oculta los 5 consejos rápidos de iluminación, distancia y encuadre sin quitar espacio a la cámara.",
    preferred: "bottom",
    padding: 6,
    radius: 999,
  },
  {
    selector: ".scanner__fitbar",
    badge: "Paso 5 · Prueba física",
    title: "Acciones del escaneo con montura",
    desc: "En una sola fila compacta puedes reutilizar la foto actual, cambiar la montura evaluada o abrir directamente el Probador 3D libre.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '.step-gallery__panel.is-active .scanner__tabs:not([data-tour="step6-tabs"])',
    badge: "Barra de acción",
    title: "Controles de cámara y foto",
    desc: "Desde aquí activas la cámara, capturas el rostro o subes una foto guardada, todo arriba y sin hacer scroll.",
    preferred: "bottom",
    padding: 6,
    radius: 14,
  },
  {
    selector: '.step-gallery__panel.is-active .scanner__camwrap:not(.tryon .scanner__camwrap)',
    badge: "Visor en vivo",
    title: "Área de cámara en tiempo real",
    desc: "Aquí aparece tu imagen junto al seguimiento facial y la montura 3D. Ubica el rostro de frente y con buena luz.",
    preferred: "top",
    padding: 6,
    radius: 14,
  },
  {
    selector: ".report-toolbar__actions",
    badge: "Paso 3 · Informe",
    title: "Descargar PDF y ver monturas",
    desc: "Pulsa «Descargar PDF» para imprimir o guardar el informe membreteado, o «Ver monturas →» para pasar al Paso 4 con el catálogo compatible.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="report-head"]',
    badge: "Informe · Encabezado",
    title: "Membrete, folio y fecha",
    desc: "Identifica el documento oficial de Grupo Prisma Visión con el número de folio único (GPV-…) y la fecha/hora exacta del escaneo.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="report-visual"]',
    badge: "Informe · Registro visual",
    title: "Foto original y montajes automáticos",
    desc: "Muestra la fotografía analizada junto con los 2 montajes 3D mejor valorados y su color real de catálogo. Si falla la red, permite reintentar.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="report-kpis"]',
    badge: "Informe · Indicadores",
    title: "4 indicadores clave (KPIs)",
    desc: "Resumen rápido de tu tipo de rostro, índice de simetría facial, mejor forma o ajuste global (%) y mejor tipo de lente o centrado óptico.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="report-sec-1"]',
    badge: "Informe · Sección 1",
    title: "Análisis morfométrico facial",
    desc: "Presenta el origen de la foto, forma detectada/confirmada y medidas estimadas: simetría, IPD, ancho temporal, puente nasal, largo/ancho y cejas.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="report-shape-edit"]',
    badge: "Informe · Sección 1",
    title: "Corregir forma del rostro",
    desc: "Si el asesor óptico lo considera necesario, puede ajustar manualmente la forma detectada y el informe recalcula todas las recomendaciones.",
    preferred: "bottom",
    padding: 6,
    radius: 10,
  },
  {
    selector: '[data-tour="report-sec-2"]',
    badge: "Informe · Sección 2",
    title: "Composición y tipo de rostro",
    desc: "Explica con proporciones biométricas por qué tu rostro corresponde a esa forma y qué geometrías de armazón te favorecen más.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="report-sec-3-scan"]',
    badge: "Informe · Sección 3",
    title: "Monturas mejor valoradas",
    desc: "Lista hasta las 10 monturas más compatibles del catálogo con su foto comercial, posición en el ranking, forma, material, color y puntaje.",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="report-sec-3-fit"]',
    badge: "Informe · Sección 3",
    title: "Montura evaluada (prueba física)",
    desc: "Detalla la referencia puesta en el segundo escaneo, sus medidas A/B/D, ajuste global (%), centrado óptico PD vs IPD y razones del motor experto.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="report-sec-4"]',
    badge: "Informe · Sección 4",
    title: "Compatibilidad por atributos",
    desc: "Gráficos comparativos de porcentaje por forma de montura, material, color y tipo de lente (monofocal, filtro azul, progresivo, bifocal, fotocromático, polarizado).",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="report-sec-5"]',
    badge: "Informe · Sección 5",
    title: "Observaciones del análisis",
    desc: "Muestra alertas o notas técnicas del escaneo (iluminación, ángulo o giro facial) para que el asesor decida si conviene repetir la captura.",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="report-foot"]',
    badge: "Informe · Pie",
    title: "Aviso orientativo y firma",
    desc: "Aclara que las medidas en 2D son orientativas (no reemplazan la toma presencial) e incluye el espacio de firma del asesor óptico.",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="step4-physical"]',
    badge: "Paso 4 · Monturas",
    title: "Probar con montura",
    desc: "Fija la referencia seleccionada y avanza al Paso 5 para realizar el escaneo físico con las gafas puestas.",
    preferred: "bottom",
    padding: 6,
    radius: 999,
  },
  {
    selector: '[data-tour="step4-save"]',
    badge: "Paso 4 · Monturas",
    title: "Guardar montaje (JPG / PDF)",
    desc: "Despliega las opciones para descargar el montaje actual como fotografía HD (JPG) o como archivo PDF directo membreteado sin ventanas emergentes.",
    preferred: "bottom",
    padding: 6,
    radius: 999,
  },
  {
    selector: '[data-tour="step4-back"]',
    badge: "Paso 4 · Monturas",
    title: "Volver al informe",
    desc: "Regresa al Paso 3 para revisar de nuevo el informe de análisis facial o descargar el PDF completo.",
    preferred: "bottom",
    padding: 6,
    radius: 999,
  },
  {
    selector: '[data-tour="step4-montage"]',
    badge: "Paso 4 · Visor 3D",
    title: "Vista previa con montura 3D",
    desc: "Renderiza el armazón GLB real sobre tu fotografía. Haz clic sobre la imagen en cualquier momento para ampliar o alejar el detalle.",
    preferred: "right",
    padding: 6,
    radius: 14,
  },
  {
    selector: '[data-tour="step5-next-tryon"]',
    badge: "Paso 5 · Siguiente",
    title: "Abrir probador 3D",
    desc: "Tras revisar el informe de ajuste con la montura puesta, avanza al Paso 6 para probar libremente cualquier armazón del catálogo.",
    preferred: "top",
    padding: 6,
    radius: 14,
  },
  {
    selector: '[data-tour="step6-head"]',
    badge: "Paso 6 · Probador 3D",
    title: "Encabezado y volver",
    desc: "Este servicio alterno te deja probar las 1 321 monturas sin necesidad de escaneo previo. Usa «← Volver» para regresar al resumen o captura.",
    preferred: "bottom",
    padding: 6,
    radius: 14,
  },
  {
    selector: '[data-tour="step6-tabs"]',
    badge: "Paso 6 · Controles superiores",
    title: "Cámara en vivo y foto",
    desc: "Alterna entre cámara en vivo (con botones «Activar cámara», «Capturar y probar en foto» y «Detener») o «Foto o captura», todo arriba sin scroll.",
    preferred: "bottom",
    padding: 6,
    radius: 14,
  },
  {
    selector: ".tryon .scanner__camwrap",
    badge: "Paso 6 · Cámara 3D",
    title: "Probador en tiempo real",
    desc: "Muestra la cámara con el seguimiento facial y el armazón 3D GLB superpuesto. Gira suavemente el rostro para evaluar el ajuste.",
    preferred: "right",
    padding: 6,
    radius: 14,
  },
  {
    selector: '[data-tour="step6-dropzone"]',
    badge: "Paso 6 · Subir foto",
    title: "Cargar fotografía del rostro",
    desc: "Sube una foto frontal (JPG, PNG o WebP). Se procesa localmente en tu navegador y nunca se envía al servidor.",
    preferred: "bottom",
    padding: 8,
    radius: 14,
  },
  {
    selector: '[data-tour="step6-photo-canvas"]',
    badge: "Paso 6 · Foto con 3D",
    title: "Vista previa del montaje",
    desc: "Aquí ves la montura 3D superpuesta sobre la foto cargada o capturada. Haz clic en la imagen para ampliar o alejar el detalle.",
    preferred: "right",
    padding: 6,
    radius: 14,
  },
  {
    selector: ".tryon-hud__dock",
    badge: "Controles flotantes",
    title: "Montura, Lente y Ajuste en tiempo real",
    desc: "HUD lateral izquierdo: despliega «Colores del catálogo», tipo/color de lente y ajuste fino (escala, posición, giro y transparencia) sin hacer scroll.",
    preferred: "right",
    padding: 8,
    radius: 14,
  },
  {
    selector: ".step-gallery__panel.is-active .scanner__strip-wrap",
    badge: "Paso 4 · Tira rápida",
    title: "Monturas compatibles",
    desc: "Desliza y toca cualquiera de las monturas con compatibilidad ≥ 70 % para cambiarlas instantáneamente sobre tu fotografía.",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="step4-detail"]',
    badge: "Paso 4 · Ficha y lentes",
    title: "Medidas técnicas y lentes",
    desc: "Muestra dimensiones A/B/D, material, color, puntaje del motor experto y botones de lentes (filtro azul, progresivo, fotocromático, etc.) para ver su tinte.",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="step4-tools"]',
    badge: "Paso 4 · Herramientas",
    title: "Comparar, detalle y evidencia",
    desc: "Activa/oculta el Probador, mantén «Comparar original» para ver el antes/después, haz zoom «Detalle», guarda en HD o descarga la «Evidencia» (JSON).",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="step4-fitchoose"]',
    badge: "Paso 4 · Confirmación",
    title: "Me la probé · Escanear con montura",
    desc: "Cuando el cliente ya tenga la montura física puesta, pulsa este botón para pasar directo al Paso 5 y medir su ajuste biométrico real.",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="step4-recs-header"]',
    badge: "Paso 4 · Listado",
    title: "Cabecera de recomendaciones",
    desc: "Resume el total de monturas evaluadas por el motor experto y ofrece el acceso rápido «Registrar en piloto →» para seguimiento clínico.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="step4-grid"]',
    badge: "Paso 4 · Cuadrícula",
    title: "Tarjetas recomendadas",
    desc: "Cada tarjeta muestra puntaje, compatibilidad y lentes sugeridos. Pulsa una montura o un tipo de lente para probarla al instante arriba.",
    preferred: "top",
    padding: 6,
    radius: 14,
  },
  {
    selector: '[data-tour="step4-more"]',
    badge: "Paso 4 · Paginación",
    title: "Ver todas las compatibles",
    desc: "Despliega la lista completa de monturas compatibles o vuelve a mostrar solo las 12 mejores para comparar rápido.",
    preferred: "top",
    padding: 6,
    radius: 999,
  },
  {
    selector: '[data-tour="step6-live-status"]',
    badge: "Paso 6 · Estado",
    title: "Indicador de seguimiento facial",
    desc: "Confirma si la cámara está apagada, buscando tu rostro o detectando puntos faciales en tiempo real para posicionar la montura.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="step6-photo-switch"]',
    badge: "Paso 6 · Foto",
    title: "Cambiar foto o usar cámara",
    desc: "Permite cargar otra fotografía desde el dispositivo o volver al modo de cámara en vivo en un clic.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: ".tryon__picker",
    badge: "Paso 6 · Selector",
    title: "Elegir montura del catálogo",
    desc: "Selecciona cualquier referencia desde la lista desplegable o deslizando las miniaturas para probarla al instante.",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: ".tryon__model",
    badge: "Paso 6 · Modelo GLB",
    title: "Cambiar modelo 3D",
    desc: "Deja «Automático» para usar el GLB propio de la montura o elige manualmente otro modelo 3D agrupado por forma.",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="step6-show-toggle"]',
    badge: "Paso 6 · Visibilidad",
    title: "Mostrar / ocultar montura",
    desc: "Marca o desmarca esta casilla para alternar rápidamente entre ver tu rostro solo o con el armazón 3D puesto.",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="step6-photo-tools"]',
    badge: "Paso 6 · Herramientas",
    title: "Comparar, detalle y guardar",
    desc: "Mantén «Comparar original», alterna el zoom «Detalle», descarga el montaje en alta resolución («Guardar HD») o su JSON de «Evidencia».",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="step6-detail"]',
    badge: "Paso 6 · Ficha y lentes",
    title: "Medidas técnicas y lentes",
    desc: "Muestra dimensiones A/B/D, material, color y botones de lentes compatibles según la geometría de la montura para previsualizar su tinte.",
    preferred: "top",
    padding: 6,
    radius: 12,
  },
  {
    selector: ".catalogo-controls",
    badge: "Catálogo",
    title: "Buscador y filtros del inventario",
    desc: "Filtra las 1 321 monturas por referencia, línea (incluye pestaña Demo), forma del aro, material, color, talla y público.",
    preferred: "bottom",
    padding: 6,
    radius: 14,
  },
  {
    selector: ".catalogo-grid",
    badge: "Catálogo",
    title: "Tarjetas de monturas 3D",
    desc: "Pulsa cualquier tarjeta para girar la montura en 3D 360°, revisar sus medidas y probarla en el escáner.",
    preferred: "top",
    padding: 6,
    radius: 14,
  },
];

function isElementVisible(el) {
  if (!el) return false;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
    return false;
  }
  const r = el.getBoundingClientRect();
  return r.width > 4 && r.height > 4;
}

function collectVisibleSteps() {
  const out = [];
  for (const step of TOUR_TARGETS) {
    const el = document.querySelector(step.selector);
    if (isElementVisible(el)) {
      out.push(step);
    }
  }
  return out;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function computeTooltipPosition(spot, tipW, tipH, preferred, vw, vh) {
  const gap = 14;
  const pad = 12;

  const canBottom = spot.y + spot.h + gap + tipH <= vh - pad;
  const canTop = spot.y - gap - tipH >= pad;
  const canRight = spot.x + spot.w + gap + tipW <= vw - pad;
  const canLeft = spot.x - gap - tipW >= pad;

  let side = preferred || "bottom";
  if (side === "right" && !canRight) side = canBottom ? "bottom" : canTop ? "top" : canLeft ? "left" : "bottom";
  if (side === "left" && !canLeft) side = canBottom ? "bottom" : canTop ? "top" : canRight ? "right" : "bottom";
  if (side === "bottom" && !canBottom) side = canTop ? "top" : canRight ? "right" : canLeft ? "left" : "bottom";
  if (side === "top" && !canTop) side = canBottom ? "bottom" : canRight ? "right" : canLeft ? "left" : "bottom";

  let left;
  let top;
  if (side === "right") {
    left = spot.x + spot.w + gap;
    top = spot.y + spot.h / 2 - tipH / 2;
  } else if (side === "left") {
    left = spot.x - gap - tipW;
    top = spot.y + spot.h / 2 - tipH / 2;
  } else if (side === "top") {
    left = spot.x + spot.w / 2 - tipW / 2;
    top = spot.y - gap - tipH;
  } else {
    left = spot.x + spot.w / 2 - tipW / 2;
    top = spot.y + spot.h + gap;
  }

  return {
    side,
    left: clamp(left, pad, Math.max(pad, vw - tipW - pad)),
    top: clamp(top, pad, Math.max(pad, vh - tipH - pad)),
  };
}

function TutorialSession({ onClose }) {
  const [steps] = useState(() => collectVisibleSteps());
  const [stepIdx, setStepIdx] = useState(0);
  const [spot, setSpot] = useState(null);
  const [vp, setVp] = useState(() => ({
    w: typeof window !== "undefined" ? window.innerWidth : 1280,
    h: typeof window !== "undefined" ? window.innerHeight : 720,
  }));
  const [tipPos, setTipPos] = useState({ left: 16, top: 16, side: "bottom" });
  const tipRef = useRef(null);

  const current = steps[stepIdx] ?? null;
  const total = steps.length;
  const isFirst = stepIdx === 0;
  const isLast = stepIdx >= total - 1;

  const handleClose = useCallback(() => {
    onClose?.();
  }, [onClose]);

  // Mide y desplaza suavemente al elemento resaltado.
  const measureCurrent = useCallback(() => {
    if (!current) return;
    const el = document.querySelector(current.selector);
    if (!el) {
      setSpot(null);
      return;
    }
    const r = el.getBoundingClientRect();
    const p = current.padding ?? 6;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    setVp({ w: vw, h: vh });

    const nav = el.closest(".navbar") ? null : document.querySelector(".navbar");
    const navBottom = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;
    const minTop = nav ? Math.max(2, navBottom + 4) : 2;

    const x = clamp(r.left - p, 2, vw - 4);
    const y = clamp(r.top - p, minTop, vh - 18);
    const w = clamp(r.width + p * 2, 16, vw - x - 2);
    const bottom = clamp(r.bottom + p, y + 16, vh - 2);
    const h = bottom - y;
    setSpot({ x, y, w, h, radius: current.radius ?? 12 });
  }, [current]);

  // Al cambiar de paso, asegurar que el elemento entre en vista antes de medir.
  useEffect(() => {
    if (!current) return;
    const el = document.querySelector(current.selector);
    if (el) {
      const r = el.getBoundingClientRect();
      const nav = el.closest(".navbar") ? null : document.querySelector(".navbar");
      const navBottom = nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0;
      const inView = r.top >= navBottom + 8 && r.bottom <= window.innerHeight - 8;
      if (!inView && window.getComputedStyle(el).position !== "fixed") {
        const block = r.height > window.innerHeight * 0.6 ? "start" : "center";
        el.scrollIntoView({ behavior: "smooth", block, inline: "nearest" });
      }
    }
    const raf = requestAnimationFrame(measureCurrent);
    const t1 = window.setTimeout(measureCurrent, 220);
    const t2 = window.setTimeout(measureCurrent, 460);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [current, measureCurrent]);

  // Recalcular ante resize o scroll de la ventana o del acordeón.
  useEffect(() => {
    const onChange = () => measureCurrent();
    window.addEventListener("resize", onChange);
    window.addEventListener("scroll", onChange, true);
    return () => {
      window.removeEventListener("resize", onChange);
      window.removeEventListener("scroll", onChange, true);
    };
  }, [measureCurrent]);

  // Posicionar la tarjeta tooltip sin salirse nunca del viewport.
  useLayoutEffect(() => {
    if (!spot || !tipRef.current) return;
    const tr = tipRef.current.getBoundingClientRect();
    const pos = computeTooltipPosition(spot, tr.width, tr.height, current?.preferred, vp.w, vp.h);
    setTipPos(pos);
  }, [spot, current, vp]);

  // Navegación por teclado: Esc cierra, flechas avanzan/retroceden.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") handleClose();
      else if (e.key === "ArrowRight") setStepIdx((i) => Math.min(total - 1, i + 1));
      else if (e.key === "ArrowLeft") setStepIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleClose, total]);

  if (!current) return null;

  return createPortal(
    <div className="tour-layer" role="presentation">
      {/* Máscara SVG oscura con recorte transparente sobre el botón/sección real */}
      <svg
        className="tour-mask"
        width={vp.w}
        height={vp.h}
        viewBox={`0 0 ${vp.w} ${vp.h}`}
        aria-hidden="true"
        onClick={handleClose}
      >
        <defs>
          <mask id="gpv-tour-spotlight-mask">
            <rect x="0" y="0" width={vp.w} height={vp.h} fill="#ffffff" />
            {spot ? (
              <rect
                x={spot.x}
                y={spot.y}
                width={spot.w}
                height={spot.h}
                rx={spot.radius}
                ry={spot.radius}
                fill="#000000"
              />
            ) : null}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={vp.w}
          height={vp.h}
          fill="rgba(6, 10, 18, 0.72)"
          mask="url(#gpv-tour-spotlight-mask)"
        />
      </svg>

      {/* Anillo luminoso que resalta el elemento activo */}
      {spot ? (
        <div
          className="tour-ring"
          aria-hidden="true"
          style={{
            left: `${spot.x}px`,
            top: `${spot.y}px`,
            width: `${spot.w}px`,
            height: `${spot.h}px`,
            borderRadius: `${spot.radius}px`,
          }}
        />
      ) : null}

      {/* Tarjeta explicativa anclada junto al elemento resaltado */}
      <div
        ref={tipRef}
        className={`tour-tooltip tour-tooltip--${tipPos.side}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-tooltip-title"
        style={{
          left: `${tipPos.left}px`,
          top: `${tipPos.top}px`,
        }}
      >
        <div className="tour-tooltip__head">
          <div>
            <span className="tour-tooltip__badge">{current.badge}</span>
            <h2 id="tour-tooltip-title">{current.title}</h2>
          </div>
          <button
            type="button"
            className="tour-tooltip__close"
            onClick={handleClose}
            aria-label="Cerrar tutorial"
          >
            ✕
          </button>
        </div>

        <p className="tour-tooltip__desc">{current.desc}</p>

        <div className="tour-tooltip__dots" aria-label={`Paso ${stepIdx + 1} de ${total}`}>
          {steps.map((st, idx) => (
            <button
              key={st.selector}
              type="button"
              className={`tour-tooltip__dot${idx === stepIdx ? " is-active" : ""}`}
              aria-label={`Ir al paso ${idx + 1}: ${st.title}`}
              aria-current={idx === stepIdx ? "step" : undefined}
              onClick={() => setStepIdx(idx)}
            />
          ))}
        </div>

        <div className="tour-tooltip__footer">
          <button
            type="button"
            className="btn btn--glass btn--sm"
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            disabled={isFirst}
          >
            ← Anterior
          </button>
          <span className="tour-tooltip__counter">
            {stepIdx + 1} / {total}
          </span>
          {isLast ? (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={handleClose}
            >
              Finalizar ✓
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => setStepIdx((i) => Math.min(total - 1, i + 1))}
            >
              Siguiente →
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function TutorialModal({ open, onClose }) {
  if (!open) return null;
  return <TutorialSession onClose={onClose} />;
}
