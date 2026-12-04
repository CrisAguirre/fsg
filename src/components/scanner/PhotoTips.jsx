// Recomendaciones para tomar una buena foto antes del primer escaneo (sin
// monturas). Se muestran en el paso 1 para subir la tasa de detección de rostro.
export default function PhotoTips() {
  const tips = [
    "Mira de frente, con la cara centrada y ocupando casi todo el encuadre.",
    "Luz frontal pareja; evita contraluz, sombras fuertes o flash directo.",
    "Sin gafas, gorra ni flequillo que tape los ojos o las cejas.",
    "A unos 40 cm de la cámara, con la cabeza recta y los hombros relajados.",
    "Quédate quieto y usa un fondo neutro sin objetos detrás.",
  ];
  return (
    <section className="scanner__tips glass" aria-label="Consejos para la foto">
      <h2>📸 Antes de la foto</h2>
      <ul>
        {tips.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </section>
  );
}
