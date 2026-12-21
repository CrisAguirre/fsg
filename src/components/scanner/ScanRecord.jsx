import { formaLabel } from "../../lib/faceLabels.js";

const mm = (value) => `${Number(value ?? 0).toFixed(1)} mm`;
const num = (value, digits = 2) => Number(value ?? 0).toFixed(digits);

/**
 * Registro visible del escaneo: forma de cara, métricas y recomendación.
 * Se genera en el cliente y se puede descargar como JSON (no se envía a ningún
 * servidor ni se guarda la foto).
 *
 * @param {{
 *   metrics: import("../../types").TryMetrics | null,
 *   detectedShape?: string,
 *   scanMeta: { at: string, source: string } | null,
 *   top?: import("../../types").TryRec | null,
 *   frame?: import("../../types").TryFrame | null,
 * }} props
 */
export default function ScanRecord({ metrics, detectedShape, scanMeta, top, frame }) {
  if (!metrics || !scanMeta) return null;

  const rows = [
    ["Fecha y hora", new Date(scanMeta.at).toLocaleString("es-CO")],
    ["Origen", scanMeta.source],
    ["Forma detectada", formaLabel(detectedShape || metrics.face_shape)],
    ["Forma confirmada", formaLabel(metrics.face_shape)],
    ["Índice de simetría", `${Number(metrics.symmetry_index ?? 0).toFixed(0)} %`],
    ["IPD estimada", mm(metrics.ipd_mm_est)],
    ["Ancho temporal estimado", mm(metrics.temporal_est)],
    ["Puente nasal estimado", mm(metrics.nose_bridge_mm_est)],
    ["Largo / ancho", num(metrics.ratios?.largo_ancho)],
    ["Frente / pómulo", num(metrics.ratios?.frente_pomulo)],
    ["Mandíbula / frente", num(metrics.ratios?.mandibula_frente)],
    [
      "Zona de cejas",
      metrics.eyebrow_in_frame_zone ? "Despejada ✓" : "Requiere atención",
    ],
  ];

  return (
    <section className="glass scanner__record" aria-labelledby="scan-record-title">
      <div className="scanner__record-head">
        <h3 id="scan-record-title">📋 Registro del escaneo</h3>
      </div>
      <dl className="scanner__record-grid">
        {rows.map(([label, value]) => (
          <div key={label} className="scanner__record-item">
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {top && (
        <p className="scanner__sub">
          Top recomendación: <b>{frame?.nombre ?? top.frame_id}</b> · {top.score} pts ·{" "}
          {top.verdict}
        </p>
      )}
    </section>
  );
}
