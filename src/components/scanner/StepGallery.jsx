import "./StepGallery.css";

const STEPS = [
  { n: 1, title: "Consentimiento", image: "/frames/previews/rectangular.jpg?v=2026-12-07-3q" },
  { n: 2, title: "Cámara y foto", image: "/frames/previews/aviador.jpg?v=2026-12-07-3q" },
  { n: 3, title: "Informe", image: "/frames/previews/redondo.jpg?v=2026-12-07-3q" },
  { n: 4, title: "Monturas", image: "/frames/previews/wayfarer.jpg?v=2026-12-07-3q" },
  { n: 5, title: "Prueba física", image: "/frames/previews/rimless-gold.jpg?v=2026-12-07-3q" },
  { n: 6, title: "Probador 3D", image: "/frames/previews/oval-specs.jpg?v=2026-12-07-3q" },
];

/**
 * Galería acordeón de 7 pasos. El panel activo se expande y contiene el flujo
 * real; los pasos bloqueados quedan como pestañas con candado.
 */
export default function StepGallery({
  active = 1,
  maxPanel = 1,
  onSelect,
  headerAction = null,
  children,
}) {
  return (
    <div className="step-gallery-shell">
      <button
        type="button"
        className="step-gallery__arrow step-gallery__arrow--prev"
        onClick={() => onSelect?.(Math.max(1, active - 1))}
        disabled={active <= 1}
        aria-label="Paso anterior"
      >
        ‹
      </button>
      <section className="step-gallery" aria-label="Pasos del escaneo">
        {STEPS.map((step) => {
        const isActive = step.n === active;
        const locked = step.n > maxPanel;
        return (
          <article
            key={step.n}
            className={`step-gallery__panel${isActive ? " is-active" : ""}${locked ? " is-locked" : ""}`}
          >
            {isActive ? (
              <div className="step-gallery__active">
                <header className="step-gallery__header">
                  <div className="step-gallery__header-title">
                    <span className="step-gallery__eyebrow">Paso {step.n} de {STEPS.length}</span>
                    <h2>{step.title}</h2>
                  </div>
                  {headerAction ? (
                    <div className="step-gallery__header-action">{headerAction}</div>
                  ) : null}
                </header>
                <div className="step-gallery__content">{children}</div>
              </div>
            ) : (
              <button
                type="button"
                className="step-gallery__tab"
                disabled={locked}
                onClick={() => onSelect?.(step.n)}
                aria-label={`${locked ? "Bloqueado" : "Abrir"} paso ${step.n}: ${step.title}`}
              >
                <img src={step.image} alt="" loading="lazy" />
                <span className="step-gallery__shade" aria-hidden="true" />
                <span className="step-gallery__num">{step.n}</span>
                <span className="step-gallery__label">{step.title}</span>
                <span className="step-gallery__lock" aria-hidden="true">
                  {locked ? "🔒" : "→"}
                </span>
              </button>
            )}
          </article>
        );
        })}
      </section>
      <button
        type="button"
        className="step-gallery__arrow step-gallery__arrow--next"
        onClick={() => onSelect?.(Math.min(maxPanel, active + 1))}
        disabled={active >= maxPanel}
        aria-label="Paso siguiente"
      >
        ›
      </button>
    </div>
  );
}
