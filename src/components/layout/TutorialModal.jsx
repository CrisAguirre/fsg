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
    selector: ".step-gallery__panel.is-active .scanner__tabs",
    badge: "Barra de acción",
    title: "Controles de cámara y foto",
    desc: "Desde aquí activas la cámara, capturas el rostro o subes una foto guardada, todo arriba y sin hacer scroll.",
    preferred: "bottom",
    padding: 6,
    radius: 14,
  },
  {
    selector: ".step-gallery__panel.is-active .scanner__camwrap",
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
    desc: "Guarda el informe membreteado en PDF o avanza al Paso 4 con las monturas recomendadas para tu rostro.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: '[data-tour="step4-physical"]',
    badge: "Paso 4 · Monturas",
    title: "Probar con montura",
    desc: "Fija la referencia seleccionada y abre el Paso 5 para hacer el escaneo físico con las gafas puestas.",
    preferred: "bottom",
    padding: 6,
    radius: 999,
  },
  {
    selector: '[data-tour="step4-save"]',
    badge: "Paso 4 · Monturas",
    title: "Guardar montaje (JPG / PDF)",
    desc: "Descarga el montaje actual como fotografía HD (JPG) o como archivo PDF directo membreteado sin ventanas emergentes.",
    preferred: "bottom",
    padding: 6,
    radius: 999,
  },
  {
    selector: '[data-tour="step4-live"]',
    badge: "Paso 4 · Monturas",
    title: "Probar en vivo",
    desc: "Alterna entre el montaje sobre fotografía fija y la cámara frontal en tiempo real.",
    preferred: "bottom",
    padding: 6,
    radius: 999,
  },
  {
    selector: ".scanner__fitbar",
    badge: "Paso 5 · Prueba física",
    title: "Acciones del escaneo con montura",
    desc: "Reutiliza la foto actual, cambia la montura elegida o abre el Probador 3D libre en una sola fila compacta.",
    preferred: "bottom",
    padding: 6,
    radius: 12,
  },
  {
    selector: ".tryon-hud__dock",
    badge: "Controles flotantes",
    title: "Montura, Lente y Ajuste en tiempo real",
    desc: "Despliega «Colores del catálogo», tipo/color de lente y ajuste fino de tamaño y posición sin desplazarte hacia abajo.",
    preferred: "right",
    padding: 8,
    radius: 14,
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

    const x = clamp(r.left - p, 2, vw - 4);
    const y = clamp(r.top - p, 2, vh - 4);
    const w = clamp(r.width + p * 2, 16, vw - x - 2);
    const h = clamp(r.height + p * 2, 16, vh - y - 2);
    setSpot({ x, y, w, h, radius: current.radius ?? 12 });
  }, [current]);

  // Al cambiar de paso, asegurar que el elemento entre en vista antes de medir.
  useEffect(() => {
    if (!current) return;
    const el = document.querySelector(current.selector);
    if (el) {
      const r = el.getBoundingClientRect();
      const inView = r.top >= 0 && r.bottom <= window.innerHeight;
      if (!inView && window.getComputedStyle(el).position !== "fixed") {
        el.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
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
