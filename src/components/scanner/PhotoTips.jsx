import { useId, useState } from "react";

// Recomendaciones para tomar una buena foto antes del primer escaneo (sin
// monturas). Inicia plegado para que la cámara, botones y aviso HTTPS quepan
// sin scroll en escritorio y Full HD.
export default function PhotoTips() {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const tips = [
    "Mira de frente, con la cara centrada y ocupando casi todo el encuadre.",
    "Luz frontal pareja; evita contraluz, sombras fuertes o flash directo.",
    "Sin gafas, gorra ni flequillo que tape los ojos o las cejas.",
    "A unos 40 cm de la cámara, con la cabeza recta y los hombros relajados.",
    "Quédate quieto y usa un fondo neutro sin objetos detrás.",
  ];
  return (
    <section className={`scanner__tips glass${open ? " is-open" : ""}`} aria-label="Consejos para la foto">
      <div className="scanner__tips-head">
        <h2>📸 Antes de la foto</h2>
        <button
          type="button"
          className="btn btn--glass btn--sm scanner__tips-toggle"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Ocultar instrucciones ▴" : "Ver instrucciones ▾"}
        </button>
      </div>
      {open ? (
        <ul id={listId}>
          {tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
