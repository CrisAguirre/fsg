import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import "./TutorialModal.css";

const TUTORIAL_STEPS = [
  {
    badge: "Inicio · Barra superior",
    title: "Conoce el menú y sus controles",
    summary:
      "Estos botones están siempre visibles arriba para navegar y ajustar la aplicación sin perder tu progreso.",
    items: [
      { btn: "Normal / Light", desc: "Elige Normal para máxima calidad 3D y texturas, o Light si usas datos móviles o Internet lento." },
      { btn: "?", desc: "Abre este tutorial paso a paso cuando lo necesites." },
      { btn: "Icono documento", desc: "Descarga el Manual Oficial en PDF membreteado de Grupo Prisma Visión." },
      { btn: "Sol / Luna", desc: "Cambia entre Vista Diurna (clara) y Vista Nocturna (oscura)." },
      { btn: "↺ Reiniciar prueba", desc: "Visible en cada paso activo para borrar la foto temporal y volver al Paso 1." },
    ],
  },
  {
    badge: "Paso 1 de 6",
    title: "Consentimiento informado",
    summary:
      "Antes de escanear, confirma la autorización orientativa de tu imagen (ninguna foto se almacena en el servidor).",
    items: [
      { btn: "Casilla de aceptación", desc: "Activa el tratamiento temporal de la imagen según Ley 1581/2012." },
      { btn: "Acepto y continuar", desc: "Desbloquea el Paso 2 para capturar o subir tu foto." },
      { btn: "Probar monturas sin escanear", desc: "Abre directamente el Probador 3D libre (Paso 6) sin análisis facial." },
    ],
  },
  {
    badge: "Paso 2 de 6",
    title: "Cámara y foto (sin monturas)",
    summary:
      "Toma o sube una fotografía frontal bien iluminada para medir las proporciones de tu rostro.",
    items: [
      { btn: "Ver instrucciones ▾", desc: "Junto a Reiniciar prueba, despliega los 5 consejos de luz y encuadre." },
      { btn: "Activar cámara", desc: "Enciende la cámara frontal; luego se deshabilita y aparece Capturar rostro en esa misma barra." },
      { btn: "Capturar rostro", desc: "Toma la foto y lanza automáticamente el análisis facial." },
      { btn: "Subir foto", desc: "Permite elegir una foto JPG, PNG o WebP guardada en tu dispositivo." },
    ],
  },
  {
    badge: "Paso 3 de 6",
    title: "Informe morfométrico",
    summary:
      "Revisa la forma facial detectada, medidas clave (IPD, puente, ancho temporal) y tus 2 montajes 3D automáticos.",
    items: [
      { btn: "Forma confirmada", desc: "Puedes confirmar o ajustar manualmente la forma de rostro antes de elegir monturas." },
      { btn: "⬇ Descargar PDF", desc: "Abre el diálogo de impresión para guardar el informe membreteado como PDF." },
      { btn: "Ver monturas →", desc: "Pasa al Paso 4 con el inventario ordenado por porcentaje de compatibilidad." },
    ],
  },
  {
    badge: "Paso 4 de 6",
    title: "Monturas recomendadas y montaje 3D",
    summary:
      "Explora las referencias compatibles, compara los montajes y guarda la imagen o ficha en PDF.",
    items: [
      { btn: "Probar con montura", desc: "Fija la referencia elegida y avanza al Paso 5 (prueba física)." },
      { btn: "⬇ Guardar montaje ▾", desc: "Descarga el montaje actual como Fotografía (JPG) o PDF directo sin ventanas emergentes." },
      { btn: "🎥 Probar en vivo", desc: "Alterna entre la foto fija y la cámara frontal en tiempo real." },
      { btn: "◐ Comparar / 🔍 Detalle", desc: "Alterna la foto original sin montura o amplía el zoom sobre los ojos." },
    ],
  },
  {
    badge: "HUD lateral izquierdo",
    title: "Controles en tiempo real (Pasos 4, 5 y 6)",
    summary:
      "Ubicados al lado izquierdo a altura media para ver cada cambio sobre el rostro sin hacer scroll.",
    items: [
      { btn: "Montura", desc: "Muestra «Colores del catálogo» (variaciones reales de esa referencia) y paleta libre adicional." },
      { btn: "Lente", desc: "Cambia tipo (Claro, Blue-cut, Fotocromático, Polarizado, Sol), color, intensidad y transparencia." },
      { btn: "Ajuste", desc: "Calibra escala, posición X/Y, rotación, inclinación y giro; incluye botón para restablecer." },
      { btn: "3D ON / OFF", desc: "En el Paso 5 oculta o muestra temporalmente el armazón 3D sobre la cámara." },
    ],
  },
  {
    badge: "Pasos 5 y 6 + Catálogo",
    title: "Prueba física, probador libre y catálogo",
    summary:
      "Cierra la asesoría validando el calce con la montura real o explorando las 1 321 referencias disponibles.",
    items: [
      { btn: "⚡ Escanear con foto actual", desc: "Paso 5: evalúa el ajuste biométrico reutilizando tu foto reciente." },
      { btn: "Activar / Capturar / Detener", desc: "Paso 6: botones ubicados en la barra superior para probar monturas libremente." },
      { btn: "Catálogo (/catalogo)", desc: "Filtra por forma, material, color, talla o pestaña Demo (23) y gira cualquier montura en 360°." },
    ],
  },
];

export default function TutorialModal({ open, onClose }) {
  const [stepIdx, setStepIdx] = useState(0);
  const total = TUTORIAL_STEPS.length;
  const current = TUTORIAL_STEPS[stepIdx];
  const isFirst = stepIdx === 0;
  const isLast = stepIdx === total - 1;

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
      else if (e.key === "ArrowRight") setStepIdx((i) => Math.min(total - 1, i + 1));
      else if (e.key === "ArrowLeft") setStepIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, total]);

  const handleClose = () => {
    setStepIdx(0);
    onClose?.();
  };

  if (!open) return null;

  return createPortal(
    <div
      className="tutorial-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        className="tutorial-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tutorial-modal-title"
      >
        <div className="tutorial-modal__head">
          <div>
            <span className="tutorial-modal__badge">{current.badge}</span>
            <h2 id="tutorial-modal-title">{current.title}</h2>
          </div>
          <button
            type="button"
            className="tutorial-modal__close"
            onClick={handleClose}
            aria-label="Cerrar tutorial"
          >
            ✕
          </button>
        </div>

        <p className="tutorial-modal__summary">{current.summary}</p>

        <ul className="tutorial-modal__list">
          {current.items.map((item) => (
            <li key={item.btn} className="tutorial-modal__item">
              <span className="tutorial-modal__pill">{item.btn}</span>
              <span className="tutorial-modal__desc">{item.desc}</span>
            </li>
          ))}
        </ul>

        <div className="tutorial-modal__dots" aria-label={`Paso ${stepIdx + 1} de ${total}`}>
          {TUTORIAL_STEPS.map((st, idx) => (
            <button
              key={st.title}
              type="button"
              className={`tutorial-modal__dot${idx === stepIdx ? " is-active" : ""}`}
              aria-label={`Ir al paso ${idx + 1}: ${st.title}`}
              aria-current={idx === stepIdx ? "step" : undefined}
              onClick={() => setStepIdx(idx)}
            />
          ))}
        </div>

        <div className="tutorial-modal__footer">
          <button
            type="button"
            className="btn btn--glass btn--sm"
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            disabled={isFirst}
          >
            ← Anterior
          </button>
          <span className="tutorial-modal__counter">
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
