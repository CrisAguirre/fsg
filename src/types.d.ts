// Contratos compartidos del probador virtual.
// Se declaran aquí para que `tsc --checkJs` valide los hooks y Scanner sin
// migrar el proyecto a TypeScript.

/** Montura tal como la devuelve `GET /frames`. */
export interface TryFrame {
  id: string;
  nombre: string;
  forma: string;
  /** Id del GLB en `manifest.models` (lo asigna el front, no el backend). */
  modelo?: string;
  marca?: string;
  precio_rango?: string;
  tipo_lente?: string;
  imagen_url?: string;
  /** Variaciones reales de color traídas del catálogo GPV. */
  colores_preset?: string[];
  [key: string]: unknown;
}

/** Métricas faciales de `POST /analyze`. */
export interface TryMetrics {
  face_detected?: boolean;
  ipd_mm_est?: number;
  ancho_total_mm?: number;
  face_shape?: string;
  symmetry_index?: number;
  temporal_est?: number;
  nose_bridge_mm_est?: number;
  eyebrow_in_frame_zone?: boolean;
  ratios?: {
    largo_ancho?: number;
    frente_pomulo?: number;
    mandibula_frente?: number;
  };
  warnings?: string[];
  [key: string]: unknown;
}

/** Recomendación de `POST /recommend`. */
export interface TryRec {
  frame_id: string;
  score: number;
  verdict: string;
  reasons: string[];
}

/** Estilo del lente configurable en el probador. */
export interface LensStyle {
  /** Color elegido en hex `#rrggbb`. */
  color: string;
  /** 0 = cristal neutro, 1 = color pleno. */
  intensity: number;
  /** 0 = casi transparente, 1 = oscuro tipo transitions. */
  opacity: number;
}

/**
 * Estado que Scanner publica para los motores de try-on.
 * Los hooks lo leen en cada frame, por eso vive en un ref.
 */
export interface TryState {
  on: boolean;
  forma: string;
  frame: TryFrame | null;
  metrics: TryMetrics | null;
  alpha: number;
  tint: string;
  lensStyle: LensStyle;
  /** Escala manual del armazón (1 = automática). */
  scale?: number;
  /** Rotación manual en el plano, en grados (positivo = sentido horario). */
  rotate?: number;
  /** Desplazamiento lateral manual, fracción de IPD (+ = derecha en pantalla). */
  offsetX?: number;
  /** Desplazamiento vertical manual, fracción de IPD (+ = arriba). */
  offsetY?: number;
  /** Cabeceo manual en grados (+ = parte superior hacia el usuario). */
  tilt?: number;
  /** Orientación lateral (yaw) en grados (+ = lentes hacia la derecha). */
  yaw?: number;
}
