// Recomendaciones para tomar una buena foto antes del primer escaneo (sin
// monturas). Se muestran únicamente cuando el usuario pulsa «Ver instrucciones»
// en la cabecera del paso 2.
export default function PhotoTips({ id = "photo-tips-list" }) {
  const tips = [
    "Mira de frente, con la cara centrada y ocupando casi todo el encuadre.",
    "Luz frontal pareja; evita contraluz, sombras fuertes o flash directo.",
    "Sin gafas, gorra ni flequillo que tape los ojos o las cejas.",
    "A unos 40 cm de la cámara, con la cabeza recta y los hombros relajados.",
    "Quédate quieto y usa un fondo neutro sin objetos detrás.",
  ];
  return (
    <section id={id} className="scanner__tips glass" aria-label="Instrucciones para la foto">
      <ul>
        {tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </section>
  );
}
