// Home funcional del escaneo facial (la landing informativa vive en /informacion):
//   1. Consentimiento inline → captura (sin monturas) → análisis
//   2. Cards: informe del rostro | monturas recomendadas (probador 3D) |
//      escaneo obligatorio con montura | probador virtual (servicio alterno)
//   3. Escaneo obligatorio con la montura puesta → informe de ajuste
// La 4.ª card es opcional e independiente: abre `TryOnStudio` sin exigir análisis.
// La lógica pesada vive en hooks (cámara, MediaPipe, 3D) y en `lib/` (porcentajes,
// compatibilidad). Aquí solo se compone el flujo.
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../components/layout/Navbar.jsx";
import Footer from "../components/layout/Footer.jsx";
import HomeBoot from "../components/layout/HomeBoot.jsx";
import { analyzePhoto, recommend, listFrames, health, API_URL, wakeBackend } from "../lib/api.js";
import { filterAvailableFrames, filterAvailableRecs, filterRecsForFrames } from "../lib/frameStock.js";
import { canonicalizeFrames } from "../lib/canonicalFrames.js";
import { normalizeImageFile } from "../lib/imageUtils.js";
import { calibrateSelfieMetrics, selectCompatibleRecs } from "../lib/selfieCalibration.js";
import { lensCompatibility } from "../lib/lensCompatibility.js";
import { loadFramesWithModels } from "../lib/glbModels.js";
import { enrichFramesWithStock, loadStockCatalog, stockFramesFromCatalog } from "../lib/stockCatalog.js";
import { useReportTryOn } from "../hooks/useReportTryOn.js";
import TryOnDetail from "../components/scanner/TryOnDetail.jsx";
import RecommendationCard from "../components/scanner/RecommendationCard.jsx";
import FrameStrip from "../components/scanner/FrameStrip.jsx";
import TryOnControlsOverlay from "../components/scanner/TryOnControlsOverlay.jsx";
import ModelPicker from "../components/scanner/ModelPicker.jsx";
import ScanCapture from "../components/scanner/ScanCapture.jsx";
import PhotoTips from "../components/scanner/PhotoTips.jsx";
import ScanReport from "../components/scanner/ScanReport.jsx";
import StepGallery from "../components/scanner/StepGallery.jsx";
import TryOnStudio from "../components/scanner/TryOnStudio.jsx";
import { lensPreset, normalizeLensStyle } from "../components/tryon/lensStyle.js";
import { withFrameColor } from "../components/tryon/frameStyle.js";
import { useConnectionQuality } from "../hooks/useConnectionQuality.js";
import { useLiveCameraTryOn } from "../hooks/useLiveCameraTryOn.js";
import { usePhotoTryOn } from "../hooks/usePhotoTryOn.js";
import "./Scanner.css";

const RECS_PREVIEW = 12;
// En «Vista previa + probador» solo se ofrecen monturas con compatibilidad
// de 70 % o más; por debajo no se muestran.
const MIN_TRYON_SCORE = 70;

const sourceLabel = (tab) => (tab === "camara" ? "Cámara en vivo" : "Foto subida");

async function prepareCatalogFrames(list) {
  const canonical = canonicalizeFrames(filterAvailableFrames(list));
  const [enrichedModels, stockRaw] = await Promise.all([
    loadFramesWithModels(canonical),
    loadStockCatalog().catch(() => null),
  ]);
  const stockList = stockFramesFromCatalog(stockRaw);
  return enrichFramesWithStock(enrichedModels, stockList);
}

export default function Scanner() {
  const [searchParams] = useSearchParams();
  const initialFrame = searchParams.get("frameId");
  const initialFrameRef = useRef(initialFrame);
  const { lightweight, label: connectionLabel } = useConnectionQuality();
  /** @type {import("react").MutableRefObject<File | null>} */
  const lastScanFileRef = useRef(null);

  // Fase del asistente. El home arranca directamente en la captura con el
  // consentimiento inline; la landing informativa vive en /informacion.
  const [phase, setPhase] = useState("capture"); // capture|hub|report|catalog|captureFit|fitReport|tryon
  const [panel, setPanel] = useState(1); // panel activo de la galería (1..6)
  const [maxPanel, setMaxPanel] = useState(1); // máximo panel desbloqueado
  const [consent, setConsent] = useState(false);
  const [tab, setTab] = useState("camara"); // camara | subir

  // Escaneo 1 (diagnóstico, sin monturas).
  const [preview, setPreview] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [detectedShape, setDetectedShape] = useState("");
  const [scanMeta, setScanMeta] = useState(null);
  const [recs, setRecs] = useState([]);

  // Escaneo 2 (con la montura física puesta).
  const [fitPreview, setFitPreview] = useState(null);
  const [fitMetrics, setFitMetrics] = useState(null);
  const [fitMeta, setFitMeta] = useState(null);
  const [fitRecs, setFitRecs] = useState([]);
  const [fitFrameId, setFitFrameId] = useState("");
  const [fitRec, setFitRec] = useState(null);

  const [frames, setFrames] = useState([]);
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");
  const [lastFailed, setLastFailed] = useState(null);
  const [backendOk, setBackendOk] = useState(null);

  // Probador 3D (transparencia 0..100 % codificada como opacidad 1..0).
  const [tryOpacity, setTryOpacity] = useState(1);
  const tryTransparency = Math.round((1 - tryOpacity) * 100);
  const setTryTransparency = (pct) => setTryOpacity(Number((1 - pct / 100).toFixed(2)));
  const [tryLens, setTryLens] = useState("monofocal");
  const [lensStyle, setLensStyle] = useState(() => lensPreset("monofocal"));
  const lensTouchedRef = useRef(false);
  // Ajuste manual de la montura: Tamaño (escala), Altura/Lados (posición en
  // fracción de IPD), Girar (rotación en el plano) e Inclinación (cabeceo).
  const [tryScale, setTryScale] = useState(1);
  const [tryRotate, setTryRotate] = useState(0);
  const [tryOffsetX, setTryOffsetX] = useState(0);
  const [tryOffsetY, setTryOffsetY] = useState(0);
  const [tryTilt, setTryTilt] = useState(0);
  const [tryYaw, setTryYaw] = useState(0);
  const resetFrameAdjust = () => {
    setTryScale(1);
    setTryRotate(0);
    setTryOffsetX(0);
    setTryOffsetY(0);
    setTryTilt(0);
    setTryYaw(0);
    setTryOpacity(1);
  };
  const [showOriginal, setShowOriginal] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [tryOn, setTryOn] = useState(true);
  const [showAllRecs, setShowAllRecs] = useState(false);
  const [tryId, setTryId] = useState(initialFrame || "F01");
  // Modelo 3D forzado desde el selector del probador: { id, forma } | null.
  // null = usa el modelo que le toca a la montura (rotación automática).
  const [tryModel, setTryModel] = useState(null);
  // "" = color principal original del catálogo (V3 nativo).
  const [tryFrameColor, setTryFrameColor] = useState("");
  const [liveOn, setLiveOn] = useState(false);
  const [saveMenuOpen, setSaveMenuOpen] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);

  const [prevInitialFrame, setPrevInitialFrame] = useState(initialFrame);
  if (initialFrame !== prevInitialFrame) {
    setPrevInitialFrame(initialFrame);
    if (initialFrame) setTryId(initialFrame);
  }

  // Monturas que se pueden ofrecer en «Vista previa + probador»: 70 % o más
  // (con respaldo mínimo de 4 opciones viables si un selfie extremo ajusta justo).
  const compatibleRecs = useMemo(
    () => selectCompatibleRecs(recs, frames, MIN_TRYON_SCORE, 4),
    [recs, frames],
  );
  const compatibleFrameIds = useMemo(
    () => new Set(compatibleRecs.map((rec) => rec.frame_id)),
    [compatibleRecs],
  );
  const compatibleFrames = useMemo(
    () => frames.filter((frame) => compatibleFrameIds.has(frame.id)),
    [frames, compatibleFrameIds],
  );
  // En «Vista previa + probador», si la montura activa no llega al 70 % se usa
  // la mejor compatible sin mutar `tryId` (así el hub conserva su selección).
  const selectedTryId = (
    phase === "catalog"
    && compatibleRecs.length > 0
    && !compatibleFrameIds.has(tryId)
  )
    ? compatibleRecs[0].frame_id
    : tryId;

  // Al cambiar de montura se reinicia el ajuste manual (estado derivado durante
  // el render, no en un efecto).
  const [prevTryId, setPrevTryId] = useState(selectedTryId);
  if (selectedTryId !== prevTryId) {
    setPrevTryId(selectedTryId);
    setTryScale(1);
    setTryRotate(0);
    setTryOffsetX(0);
    setTryOffsetY(0);
    setTryTilt(0);
    setTryYaw(0);
    setTryFrameColor("");
    setTryModel(null);
  }

  const baseTryFrame = frames.find((x) => x.id === selectedTryId) ?? frames[0] ?? null;
  const tryFrame = useMemo(() => (
    baseTryFrame && tryModel
      ? { ...baseTryFrame, modelo: tryModel.id, forma: tryModel.forma }
      : baseTryFrame
  ), [baseTryFrame, tryModel]);
  const tryFrameColored = useMemo(
    () => withFrameColor(tryFrame, tryFrameColor),
    [tryFrame, tryFrameColor],
  );
  const framesForTryOn = useMemo(() => (
    tryFrameColored
      ? frames.map((f) => (f.id === selectedTryId ? tryFrameColored : f))
      : frames
  ), [frames, selectedTryId, tryFrameColored]);
  const fitFrame = frames.find((x) => x.id === fitFrameId) ?? null;
  const tryLensRef = useRef(tryLens);
  useEffect(() => {
    tryLensRef.current = tryLens;
  }, [tryLens]);

  // El tipo de lente fija los tres controles como preset; desde ahí el usuario
  // puede ajustarlos y su elección se conserva hasta que cambie de tipo.
  const handleLensStyle = (next) => {
    lensTouchedRef.current = true;
    setLensStyle(normalizeLensStyle(next, tryLens));
  };
  const handleSelectLens = (tipo) => {
    lensTouchedRef.current = false;
    setTryLens(tipo);
    setLensStyle(lensPreset(tipo));
  };

  // Al cambiar de montura se monta su lente ideal (no pelea con la elección manual).
  useEffect(() => {
    if (!tryFrame) return;
    const rec = recs.find((r) => r.frame_id === tryFrame.id) ?? null;
    const lenses = lensCompatibility(tryFrame, rec?.score ?? null);
    if (lenses.length > 0 && lenses[0].tipo !== tryLensRef.current) {
      setTryLens(lenses[0].tipo);
      if (!lensTouchedRef.current) setLensStyle(lensPreset(lenses[0].tipo));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTryId, frames, recs]);

  /** @type {import("../types").TryState} */
  const initialTryRef = { on: true, forma: "rectangular", frame: null, metrics: null, alpha: 1, tint: "monofocal", lensStyle: lensPreset("monofocal"), scale: 1, rotate: 0, offsetX: 0, offsetY: 0, tilt: 0, yaw: 0 };
  const tryRef = useRef(initialTryRef);
  // El primer escaneo facial (paso 2) solo captura la foto sin montura.
  // El armazón 3D y los controles flotantes se activan en paso 4 (monturas),
  // paso 5 (escaneo con montura, como guía opcional) y paso 6 (TryOnStudio).
  const liveTryOn = tryOn && !showOriginal
    && (phase === "catalog" || phase === "captureFit" || phase === "tryon")
    && (phase !== "catalog" || compatibleRecs.length > 0);
  const tryState = { on: liveTryOn, forma: tryFrame?.forma ?? "rectangular", frame: tryFrameColored ?? null, metrics, alpha: tryOpacity, tint: tryLens, lensStyle, scale: tryScale, rotate: tryRotate, offsetX: tryOffsetX, offsetY: tryOffsetY, tilt: tryTilt, yaw: tryYaw };
  useEffect(() => {
    tryRef.current = tryState;
  });

  // Al cambiar de pantalla el foco visual debe volver arriba: sin esto, al
  // cerrar un informe o volver al resumen el usuario quedaba a mitad de página.
  useEffect(() => {
    if (phase === "report" || phase === "fitReport") return;
    const reduce = typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }, [phase]);

  const {
    videoRef,
    overlayRef,
    threeLiveRef,
    livePts,
    cameraOn,
    arOk,
    setArOk,
    startCamera,
    stopCamera,
  } = useLiveCameraTryOn({ tryRef, onError: setError, lightweight });

  const {
    photoCanvasRef,
    photoImgRef,
    threePhotoRef,
    fitInfo,
    photoWarn,
    downloadHD,
    downloadMontagePdf,
    resetPhotoTryOn,
  } = usePhotoTryOn({
    preview: phase === "catalog" ? preview : null,
    tryRef,
    tryId: selectedTryId,
    tryOn: phase === "catalog" ? tryOn && compatibleRecs.length > 0 : tryOn,
    metrics,
    tryOpacity,
    tryLens,
    lensStyle,
    showOriginal,
    frames: framesForTryOn,
    setArOk,
    lightweight,
    closeOnUnmount: true,
    scale: tryScale,
    rotate: tryRotate,
    offsetX: tryOffsetX,
    offsetY: tryOffsetY,
    tilt: tryTilt,
    yaw: tryYaw,
  });

  // Montajes del informe (foto original + dos mejores monturas). Se generan al
  // abrir el informe y se descartan al cerrarlo.
  const {
    images: reportTryOns,
    loading: reportTryOnLoading,
    error: reportTryOnError,
    retryable: reportTryOnRetryable,
    generate: generateReportTryOns,
    reset: resetReportTryOn,
  } = useReportTryOn({ lightweight });
  const reportForRef = useRef(null);

  useEffect(() => {
    let alive = true;

    const applyFrames = async (list) => {
      // Solo las monturas con stock real y GLB disponible; se enriquecen con
      // `colores_preset`, `arch` y metadatos del catálogo de R2.
      const enriched = await prepareCatalogFrames(list);
      if (!alive) return;
      setFrames(enriched);
      const wanted = initialFrameRef.current || "F01";
      if (enriched.length > 0 && !enriched.some((f) => f.id === wanted)) {
        setTryId(enriched[0].id);
      }
    };

    // Entrada directa a /scanner (enlace compartido): la misma promesa del home
    // despierta Render con timeout largo. Si el home ya lo hizo, resuelve desde
    // caché sin petición nueva.
    const wake = wakeBackend();
    wake
      .then(() => {
        if (alive) setBackendOk(true);
      })
      .catch(() => {
        if (alive) setBackendOk(false);
      });

    listFrames()
      .then((list) => {
        applyFrames(list);
      })
      .catch(async () => {
        // Render en frío: el catálogo puede agotar su timeout antes de que el
        // backend termine de arrancar. Se reintenta al resolverse `wake`.
        try {
          await wake;
          if (!alive) return;
          const list = await listFrames();
          applyFrames(list);
          setBackendOk(true);
          setError("");
        } catch {
          if (!alive) return;
          setBackendOk(false);
          setError(
            `No se pudo cargar el catálogo de monturas desde ${API_URL}. Revisa tu conexión o que el servidor de análisis esté activo.`,
          );
        }
      });

    return () => {
      alive = false;
    };
  }, []);

  // Keep-alive silencioso cada 10 min solo mientras la pestaña está visible:
  // evita que Render Free apague el contenedor (15 min de inactividad) en medio
  // de una consulta mientras el cliente se prueba monturas 3D.
  useEffect(() => {
    const KEEP_ALIVE_MS = 10 * 60 * 1000;
    const timer = setInterval(() => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      health({ timeoutMs: 10000, retries: 0 }).catch(() => {});
    }, KEEP_ALIVE_MS);
    return () => clearInterval(timer);
  }, []);

  // Liberar object URLs: se revoca la anterior cuando llega una nueva, nunca en
  // el cleanup del efecto. StrictMode simula un desmontaje al montar y revocar
  // ahí dejaba la URL muerta antes de que el <img> oculto la cargara (preview
  // negro en desarrollo).
  const previousPreviewRef = useRef(null);
  useEffect(() => {
    const previous = previousPreviewRef.current;
    if (previous && previous !== preview) URL.revokeObjectURL(previous);
    previousPreviewRef.current = preview;
  }, [preview]);
  const previousFitPreviewRef = useRef(null);
  useEffect(() => {
    const previous = previousFitPreviewRef.current;
    if (previous && previous !== fitPreview) URL.revokeObjectURL(previous);
    previousFitPreviewRef.current = fitPreview;
  }, [fitPreview]);

  useEffect(() => {
    if (phase === "captureFit" && tab === "camara") {
      startCamera();
    }
  }, [phase, tab, startCamera]);

  useEffect(() => {
    if (phase !== "catalog") return;
    if (liveOn) {
      startCamera();
    } else {
      stopCamera();
    }
  }, [phase, liveOn, startCamera, stopCamera]);

  // Al desbloquear un panel, el foco visual vuelve al inicio de la galería.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    const content = document.querySelector(".step-gallery__content");
    if (content) content.scrollTop = 0;
  }, [panel]);

  const PANEL_BY_PHASE = {
    capture: 2,
    hub: 3,
    report: 3,
    catalog: 4,
    captureFit: 5,
    fitReport: 5,
    tryon: 6,
  };

  function go(next) {
    if (["hub", "report", "fitReport", "tryon"].includes(next)) stopCamera();
    if (next === "report" || next === "fitReport") setLiveOn(false);
    setError("");
    setPhase(next);
    const nextPanel = PANEL_BY_PHASE[next];
    if (nextPanel) {
      setPanel(nextPanel);
      const unlock = next === "catalog" ? 5 : nextPanel;
      setMaxPanel((current) => Math.max(current, unlock));
    }
  }

  useEffect(() => {
    if (panel !== 3 || !preview || !metrics) return;
    if (reportForRef.current === preview) return;
    reportForRef.current = preview;
    generateReportTryOns({ photoUrl: preview, frames, recs, metrics });
  }, [panel, preview, metrics, frames, recs, generateReportTryOns]);

  function acceptConsent() {
    setConsent(true);
    setPhase("capture");
    setPanel(2);
    setMaxPanel((current) => Math.max(current, 2));
  }

  function selectPanel(next) {
    if (next > maxPanel) return;
    setPanel(next);
    if (next <= 2) setPhase("capture");
    else if (next === 3) setPhase(metrics ? "hub" : "capture");
    else if (next === 4) setPhase("catalog");
    else if (next === 5) {
      setFitFrameId((current) => current || tryId);
      setPhase("captureFit");
    } else if (next === 6) setPhase("tryon");
  }

  /** Reintenta los montajes sin cerrar el informe (CDN lento o fallo puntual). */
  function retryReportTryOns() {
    generateReportTryOns({ photoUrl: preview, frames, recs, metrics });
  }

  /** El catálogo pudo fallar al cargar (CORS, arranque de Render): reintentar. */
  async function ensureCatalog() {
    if (frames.length > 0) return frames;
    try {
      const list = await prepareCatalogFrames(await listFrames());
      setFrames(list);
      if (list.length > 0 && !list.some((f) => f.id === tryId)) setTryId(list[0].id);
      return list;
    } catch {
      return frames;
    }
  }

  /** Reintento manual desde el probador virtual (servicio alterno). */
  async function reloadFrames() {
    try {
      const list = await prepareCatalogFrames(await listFrames());
      setFrames(list);
      if (list.length > 0 && !list.some((f) => f.id === tryId)) setTryId(list[0].id);
      setBackendOk(true);
      return list;
    } catch {
      setBackendOk(false);
      return [];
    }
  }

  function capture(mode) {
    const v = videoRef.current;
    if (!v || !v.videoWidth) {
      if (tab === "camara") {
        setError("Iniciando cámara… espera un momento e intenta de nuevo.");
        startCamera();
      } else {
        setError("Cámara aún no lista. Espera 1 s e intenta de nuevo.");
      }
      return;
    }
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    c.toBlob(
      (b) => {
        if (!b) {
          setError("No se pudo capturar. Intenta de nuevo.");
          return;
        }
        const captured = new File([b], `captura-${mode}.jpg`, { type: "image/jpeg" });
        lastScanFileRef.current = captured;
        if (mode === "fit") {
          setFitPreview(URL.createObjectURL(b));
        } else {
          setPreview(URL.createObjectURL(b));
          setMetrics(null);
          setRecs([]);
          setScanMeta(null);
        }
        stopCamera();
        if (consent) runAnalysis(captured, mode);
      },
      "image/jpeg",
      lightweight ? 0.76 : 0.88,
    );
  }

  async function onUpload(e, mode) {
    const f = e.target.files?.[0];
    if (!f) return;
    setError("");
    setLoading("Cargando y optimizando imagen…");
    let chosen = null;
    try {
      const normalized = await normalizeImageFile(
        f,
        lightweight
          ? { maxDim: 960, minDim: 800, quality: 0.78 }
          : { maxDim: 1280, minDim: 960, quality: 0.9 },
      );
      chosen = normalized.file;
      lastScanFileRef.current = chosen;
      if (mode === "fit") {
        setFitPreview(normalized.previewUrl);
      } else {
        setPreview(normalized.previewUrl);
        setMetrics(null);
        setRecs([]);
        setScanMeta(null);
      }
    } catch {
      chosen = f;
      lastScanFileRef.current = chosen;
      const url = URL.createObjectURL(f);
      if (mode === "fit") {
        setFitPreview(url);
      } else {
        setPreview(url);
      }
    } finally {
      setLoading("");
      if (e.target) e.target.value = "";
    }
    if (consent && chosen) runAnalysis(chosen, mode);
  }

  function saveLastScan(m, sorted, detected = detectedShape) {
    try {
      const top = sorted?.[0];
      sessionStorage.setItem("gs_last_scan", JSON.stringify({
        face_shape: m.face_shape,
        face_shape_detected: detected || m.face_shape,
        frame_id: top?.frame_id ?? null,
        verdict: top?.verdict ?? null,
        score: top?.score ?? null,
        metrics: {
          temporal_est: m.temporal_est,
          ipd_mm_est: m.ipd_mm_est,
          nose_bridge_mm_est: m.nose_bridge_mm_est,
        },
        at: new Date().toISOString(),
      }));
    } catch { /* sessionStorage puede fallar en modo privado */ }
  }

  async function changeShape(shape) {
    if (!metrics || shape === metrics.face_shape) return;
    const m = { ...metrics, face_shape: shape };
    const prev = metrics;
    setMetrics(m);
    setError("");
    setLoading("Recalculando con la forma corregida…");
    try {
      const r = await recommend(m, null);
      const sorted = filterRecsForFrames(
        filterAvailableRecs(r.sort((a, b) => b.score - a.score)),
        frames,
      );
      setRecs(sorted);
      saveLastScan(m, sorted);
    } catch {
      setMetrics(prev);
      setError("No se pudo recalcular con la forma corregida. Revisa la conexión.");
    } finally {
      setLoading("");
    }
  }

  async function runAnalysis(target, mode = "scan", targetFrameId = null) {
    if (!consent) {
      setError("Debes aceptar el tratamiento de datos biométricos (Ley 1581) para continuar.");
      return;
    }
    if (!target) {
      setError(tab === "camara" ? "Captura primero con la cámara." : "Selecciona primero una foto de tu rostro.");
      return;
    }
    setError("");
    setLastFailed(null);
    setLoading("Analizando proporciones faciales…");
    if (mode === "scan") {
      setMetrics(null);
      setRecs([]);
      setShowAllRecs(false);
    }
    try {
      // Si Render estaba dormido o la primera comprobación falló, se intenta
      // despertarlo antes de subir la foto. Así el error rojo solo aparece
      // cuando de verdad no hay conexión.
      if (backendOk === false) {
        setLoading("Despertando el servidor de análisis (puede tardar unos segundos)…");
        try {
          await wakeBackend({ force: true, timeoutMs: 55000 });
          setBackendOk(true);
        } catch {
          /* el análisis mostrará el error definitivo */
        }
        setLoading("Analizando proporciones faciales…");
      }
      const rawMetrics = await analyzePhoto(target);
      if (!rawMetrics || !rawMetrics.face_detected) {
        throw new Error(rawMetrics?.warnings?.[0] || "No se detectó un rostro frontal claro. Asegúrate de mirar de frente y tener buena luz.");
      }
      const m = calibrateSelfieMetrics(rawMetrics);
      const catalog = await ensureCatalog();
      setLoading("Calculando compatibilidades con el stock…");
      const r = await recommend(m, null);
      const sorted = filterRecsForFrames(
        filterAvailableRecs(r.sort((a, b) => b.score - a.score)),
        catalog,
      );
      if (mode === "fit") {
        const effectiveId = targetFrameId || fitFrameId || tryId || recs[0]?.frame_id || frames[0]?.id || "";
        if (effectiveId && !fitFrameId) setFitFrameId(effectiveId);
        setFitMetrics(m);
        setFitRecs(sorted);
        setFitRec(sorted.find((x) => x.frame_id === effectiveId) ?? sorted[0] ?? null);
        setFitMeta({ at: new Date().toISOString(), source: sourceLabel(tab) });
        // El re-escaneo recalcula /recommend: refresca también los porcentajes
        // del hub y del catálogo para que reflejen este análisis (no el primero).
        setMetrics(m);
        setDetectedShape(m.face_shape);
        setRecs(sorted);
        setScanMeta({ at: new Date().toISOString(), source: sourceLabel(tab) });
        saveLastScan(m, sorted, m.face_shape);
        setPhase("fitReport");
        setPanel(5);
        setMaxPanel((current) => Math.max(current, 5));
      } else {
        setMetrics(m);
        setDetectedShape(m.face_shape);
        setScanMeta({ at: new Date().toISOString(), source: sourceLabel(tab) });
        setRecs(sorted);
        if (!initialFrameRef.current && sorted.length > 0) {
          setTryId(sorted[0].frame_id);
        }
        saveLastScan(m, sorted, m.face_shape);
        setPhase("hub");
        setPanel(3);
        setMaxPanel((current) => Math.max(current, 3));
      }
    } catch (e) {
      const status = Number(e?.status) || 0;
      const netErr = e instanceof TypeError || /failed to fetch|load failed|networkerror/i.test(e.message || "");
      const msg = e.name === "AbortError"
        ? "El servidor tardó en responder. Vuelve a intentar."
        : status >= 500
          ? `El servidor de análisis respondió con un error temporal (${status}). Vuelve a intentar en unos segundos.`
          : netErr
            ? "No se pudo conectar con el servidor de análisis. Revisa tu conexión y vuelve a intentar."
            : (e.message || "Error al analizar la imagen.");
      setError(msg);
      setLastFailed({ target, mode, targetFrameId });
      if (netErr || status >= 500) setBackendOk(false);
    } finally {
      setLoading("");
    }
  }

  /** Repite el último análisis fallido sin volver a capturar la foto. */
  function retryAnalysis() {
    if (!lastFailed?.target) return;
    runAnalysis(lastFailed.target, lastFailed.mode, lastFailed.targetFrameId);
  }

  async function handleScanFit(customFile = null) {
    const targetId = fitFrameId || tryId || recs[0]?.frame_id || frames[0]?.id || "";
    if (targetId && !fitFrameId) {
      setFitFrameId(targetId);
    }
    const file = customFile || lastScanFileRef.current;
    if (file) {
      await runAnalysis(file, "fit", targetId);
    } else {
      go("captureFit");
    }
  }

  function erasePhoto() {
    lastScanFileRef.current = null;
    if (preview) URL.revokeObjectURL(preview);
    if (fitPreview) URL.revokeObjectURL(fitPreview);
    setPreview(null); setMetrics(null); setRecs([]); setError(""); setZoomed(false); setShowOriginal(false);
    setDetectedShape("");
    setScanMeta(null);
    setFitPreview(null); setFitMetrics(null); setFitMeta(null); setFitRecs([]); setFitRec(null);
    setFitFrameId("");
    resetPhotoTryOn();
    resetReportTryOn();
    reportForRef.current = null;
    try { sessionStorage.removeItem("gs_last_scan"); } catch { /* noop */ }
    fetch(`${API_URL}/analyze/photo`, { method: "DELETE" }).catch(() => { });
    setConsent(false);
    setTipsOpen(false);
    setPhase("capture");
    setPanel(1);
    setMaxPanel(1);
  }

  function downloadEvidence() {
    try {
      const t = tryRef.current;
      const ev = {
        fecha: new Date().toISOString(),
        modelo: t.frame ? { id: t.frame.id, nombre: t.frame.nombre, forma: t.frame.forma, material: t.frame.material, color: t.frame.color, A_mm: t.frame.A_mm, B_mm: t.frame.B_mm, D_mm: t.frame.D_mm, ancho_total_mm: t.frame.ancho_total_mm } : null,
        lente_montado: tryLens,
        opacidad: tryOpacity,
        modo3D: fitInfo?.mode3D === true,
        metricas: metrics ? { face_shape: metrics.face_shape, symmetry_index: metrics.symmetry_index, ipd_mm_est: metrics.ipd_mm_est, temporal_est: metrics.temporal_est, nose_bridge_mm_est: metrics.nose_bridge_mm_est } : null,
        montaje: fitInfo,
        top3: recs.slice(0, 3).map((r) => ({ frame_id: r.frame_id, score: r.score, verdict: r.verdict })),
      };
      const blob = new Blob([JSON.stringify(ev, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `evidencia-${selectedTryId || "montura"}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch { /* noop */ }
  }

  return (
    <>
      <HomeBoot />
      <Navbar />
      <div className="container scanner">
        {lightweight ? (
          <p className="scanner__sub">
            <span className="tag tag--highlight">Modo ligero</span>{" "}
            {connectionLabel}: se reducen las fotos y el canvas para ahorrar datos.
          </p>
        ) : null}

        <StepGallery
          active={panel}
          maxPanel={maxPanel}
          onSelect={selectPanel}
          headerAction={
            <>
              {panel === 2 ? (
                <button
                  type="button"
                  className="btn btn--glass btn--sm"
                  data-tour="step2-tips-btn"
                  aria-expanded={tipsOpen}
                  aria-controls="photo-tips-list"
                  onClick={() => setTipsOpen((v) => !v)}
                >
                  {tipsOpen ? "Ocultar instrucciones ▴" : "Ver instrucciones ▾"}
                </button>
              ) : null}
              <button type="button" className="btn btn--glass btn--sm" data-tour="step-reset" onClick={erasePhoto}>
                ↺ Reiniciar prueba
              </button>
            </>
          }
        >
          {panel === 1 && (
            <>
              <header className="scanner__hero">
                <h1>Escáner Facial <span className="text-gradient">Grupo Prisma Visión</span></h1>
                <p className="scanner__sub scanner__hero-copy">
                  Todo empieza aquí: acepta el consentimiento y activa la cámara o sube
                  una foto. En esta misma pantalla verás tu análisis facial, las
                  monturas recomendadas, el probador 3D y el informe descargable.
                  También puedes explorar todas las monturas desde el menú Catálogo.
                  La foto se procesa solo para este análisis y no se almacena en el
                  servidor.
                </p>
                <p className="scanner__hero-note">
                  <span aria-hidden="true">🎨</span>
                  Podrás cambiar el color del marco y del lente en tiempo real al ver
                  el montaje o al abrir la cámara del probador 3D.
                </p>
              </header>
              <section className="glass scanner__panel scanner__consent-panel">
                <h3>Consentimiento informado</h3>
                <label className="scanner__consent">
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                  />
                  Acepto el tratamiento de mi imagen para el análisis facial y el
                  probador virtual (dato sensible, Ley 1581/2012). La foto se procesa
                  para este análisis y no se almacena en el servidor; el resultado es
                  orientativo.
                </label>
                <div className="scanner__row">
                  <button
                    type="button"
                    className="btn btn--primary"
                    data-tour="step1-accept"
                    disabled={!consent}
                    onClick={acceptConsent}
                  >
                    Acepto y continuar
                  </button>
                  <button type="button" className="btn btn--glass" data-tour="step1-skip" onClick={() => go("tryon")}>
                    🕶️ Probar monturas sin escanear
                  </button>
                </div>
              </section>
            </>
          )}

          {panel === 2 && (
            <>
              {tipsOpen ? <PhotoTips id="photo-tips-list" /> : null}
            <ScanCapture
              tab={tab}
              onTab={(t) => { setTab(t); if (t === "subir") stopCamera(); }}
              videoRef={videoRef}
              overlayRef={overlayRef}
              threeLiveRef={threeLiveRef}
              livePts={livePts}
              cameraOn={cameraOn}
              consentOk={consent}
              onStartCamera={startCamera}
              onCapture={() => capture("scan")}
              onUpload={(e) => onUpload(e, "scan")}
              hint="Escaneo del rostro sin monturas: centra tu cara de frente y con buena luz."
            />
          </>
        )}

        {panel === 5 && phase === "captureFit" && (
          <>
            <div className="glass scanner__fitbar">
              <div className="scanner__fitbar-info">
                <b>Escaneo con montura</b>
                <p>
                  Ponte <b>{fitFrame?.nombre ?? tryFrame?.nombre ?? "la montura"}</b> y mira de frente. La foto se usa para medir el ajuste biométrico.
                </p>
              </div>
              <div className="scanner__row scanner__fitbar-actions">
                {lastScanFileRef.current && (
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => handleScanFit(lastScanFileRef.current)}
                  >
                    ⚡ Escanear con foto actual
                  </button>
                )}
                <button type="button" className="btn btn--glass btn--sm" onClick={() => go("catalog")}>
                  Cambiar montura
                </button>
                <button
                  type="button"
                  className="btn btn--glass btn--sm"
                  onClick={() => {
                    setMaxPanel((current) => Math.max(current, 6));
                    go("tryon");
                  }}
                >
                  Abrir probador 3D
                </button>
              </div>
            </div>
            <ScanCapture
              tab={tab}
              onTab={(t) => { setTab(t); if (t === "subir") stopCamera(); }}
              videoRef={videoRef}
              overlayRef={overlayRef}
              threeLiveRef={threeLiveRef}
              livePts={livePts}
              cameraOn={cameraOn}
              consentOk={consent}
              onStartCamera={startCamera}
              onCapture={() => capture("fit")}
              onUpload={(e) => onUpload(e, "fit")}
              hint="Con la montura puesta, de frente: el sistema medirá centrado, apoyo y compatibilidad."
              captureLabel="Escanear con montura"
              camOverlay={(
                <TryOnControlsOverlay
                  frameColor={tryFrameColor}
                  onFrameColor={setTryFrameColor}
                  catalogColors={tryFrame?.colores_preset}
                  lensStyle={lensStyle}
                  tryLens={tryLens}
                  onLensStyle={handleLensStyle}
                  scale={tryScale}
                  onScale={setTryScale}
                  rotate={tryRotate}
                  onRotate={setTryRotate}
                  offsetX={tryOffsetX}
                  onOffsetX={setTryOffsetX}
                  offsetY={tryOffsetY}
                  onOffsetY={setTryOffsetY}
                  tilt={tryTilt}
                  onTilt={setTryTilt}
                  yaw={tryYaw}
                  onYaw={setTryYaw}
                  transparency={tryTransparency}
                  onTransparency={setTryTransparency}
                  onResetAdjust={resetFrameAdjust}
                  disabled={!tryOn}
                  showTryToggle
                  tryOn={tryOn}
                  onTryOn={setTryOn}
                />
              )}
            />
          </>
        )}

        {panel === 3 && phase === "hub" && (
          <>
            <ScanReport
              mode="scan"
              inline
              metrics={metrics}
              detectedShape={detectedShape}
              recs={recs}
              frames={frames}
              scanMeta={scanMeta}
              photoUrl={preview}
              tryOns={reportTryOns}
              tryOnLoading={reportTryOnLoading}
              tryOnError={reportTryOnError}
              tryOnRetryable={reportTryOnRetryable}
              onRetryTryOns={retryReportTryOns}
              onChangeShape={changeShape}
              loading={Boolean(loading)}
              onViewFrames={() => {
                setTryOn(true);
                go("catalog");
              }}
            />
          </>
        )}

        {panel === 6 && phase === "tryon" && (
          <TryOnStudio
            frames={frames}
            tryRef={tryRef}
            tryId={tryId}
            onTryId={setTryId}
            tryModel={tryModel}
            onModelChange={setTryModel}
            tryOpacity={tryOpacity}
            onOpacity={setTryOpacity}
            tryLens={tryLens}
            onLens={handleSelectLens}
            lensStyle={lensStyle}
            onLensStyle={handleLensStyle}
            lightweight={lightweight}
            showOriginal={showOriginal}
            onShowOriginal={setShowOriginal}
            tryOn={tryOn}
            onTryOn={setTryOn}
            tryScale={tryScale}
            onScale={setTryScale}
            tryRotate={tryRotate}
            onRotate={setTryRotate}
            tryOffsetX={tryOffsetX}
            onOffsetX={setTryOffsetX}
            tryOffsetY={tryOffsetY}
            onOffsetY={setTryOffsetY}
            tryTilt={tryTilt}
            onTilt={setTryTilt}
            tryYaw={tryYaw}
            onYaw={setTryYaw}
            frameColor={tryFrameColor}
            onFrameColor={setTryFrameColor}
            onResetAdjust={resetFrameAdjust}
            metrics={metrics}
            consent={consent}
            onConsent={setConsent}
            onClose={() => go(metrics ? "hub" : "capture")}
            onReload={reloadFrames}
          />
        )}

        {panel === 5 && phase === "fitReport" && (
          <>
            <ScanReport
              mode="fit"
              inline
              metrics={fitMetrics}
              detectedShape={fitMetrics?.face_shape}
              recs={fitRecs}
              frames={frames}
              scanMeta={fitMeta}
              frame={fitFrame || frames.find((x) => x.id === (fitRec?.frame_id || tryId)) || null}
              fitRec={fitRec}
            />
            <div className="scanner__row scanner__report-next">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setMaxPanel((current) => Math.max(current, 6));
                  go("tryon");
                }}
              >
                Abrir probador 3D →
              </button>
            </div>
          </>
        )}

        {panel === 4 && phase === "catalog" && (
          <>
            <div className="glass scanner__panel">
              <div className="scanner__row" style={{ justifyContent: "space-between" }}>
                <b>Monturas recomendadas ({recs.length})</b>
                <div className="scanner__row">
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    data-tour="step4-physical"
                    onClick={() => {
                      setSaveMenuOpen(false);
                      setFitFrameId((current) => current || tryId);
                      setMaxPanel((current) => Math.max(current, 5));
                      go("captureFit");
                    }}
                  >
                    Probar con montura
                  </button>
                  {preview ? (
                    <div className="scanner__save-wrap" data-tour="step4-save">
                      <button
                        type="button"
                        className="btn btn--glass btn--sm"
                        aria-expanded={saveMenuOpen}
                        aria-haspopup="menu"
                        onClick={() => setSaveMenuOpen((v) => !v)}
                        disabled={!fitInfo}
                        title="Guardar montaje actual como fotografía o PDF"
                      >
                        ⬇ Guardar montaje ▾
                      </button>
                      {saveMenuOpen ? (
                        <div className="scanner__save-menu glass" role="menu">
                          <button
                            type="button"
                            role="menuitem"
                            className="scanner__save-item"
                            onClick={() => {
                              setSaveMenuOpen(false);
                              downloadHD();
                            }}
                          >
                            📷 Guardar como fotografía (JPG)
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            className="scanner__save-item"
                            onClick={() => {
                              setSaveMenuOpen(false);
                              downloadMontagePdf();
                            }}
                          >
                            📄 Guardar como PDF
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  <button type="button" className="btn btn--glass btn--sm" onClick={() => go("hub")}>
                    ← Volver
                  </button>
                  <button type="button" className="btn btn--glass btn--sm" data-tour="step4-live" onClick={() => setLiveOn((v) => !v)}>
                    {liveOn ? "✕ Cerrar cámara" : "🎥 Probar en vivo"}
                  </button>
                </div>
              </div>

              {liveOn && (
                <>
                  <div className="scanner__montage">
                    <div className={`scanner__camwrap ${cameraOn ? "scanner__camwrap--live" : ""}`}>
                      <video ref={videoRef} playsInline muted className="scanner__video" aria-label="Vista de la cámara en vivo" />
                      <canvas ref={overlayRef} className="scanner__overlay" aria-hidden="true" />
                      <canvas ref={threeLiveRef} className="scanner__overlay scanner__overlay--3d" aria-hidden="true" />
                    </div>
                    <TryOnControlsOverlay
                      frameColor={tryFrameColor}
                      onFrameColor={setTryFrameColor}
                      catalogColors={tryFrame?.colores_preset}
                      lensStyle={lensStyle}
                      tryLens={tryLens}
                      onLensStyle={handleLensStyle}
                      scale={tryScale}
                      onScale={setTryScale}
                      rotate={tryRotate}
                      onRotate={setTryRotate}
                      offsetX={tryOffsetX}
                      onOffsetX={setTryOffsetX}
                      offsetY={tryOffsetY}
                      onOffsetY={setTryOffsetY}
                      tilt={tryTilt}
                      onTilt={setTryTilt}
                      yaw={tryYaw}
                      onYaw={setTryYaw}
                      transparency={tryTransparency}
                      onTransparency={setTryTransparency}
                      onResetAdjust={resetFrameAdjust}
                      disabled={!tryOn}
                    />
                  </div>
                  <div className={`scanner__live ${livePts > 0 ? "scanner__live--ok" : ""}`} role="status" aria-live="polite">
                    <span className="scanner__live-dot" aria-hidden="true" />
                    {!cameraOn
                      ? "Cámara apagada · pulsa «Activar cámara»"
                      : livePts > 0
                        ? `Escaneo en vivo · ${livePts} puntos faciales detectados`
                        : "Escaneo en vivo · buscando tu rostro"}
                  </div>
                  <div className="scanner__row">
                    <button type="button" className="btn btn--glass" onClick={startCamera}>Activar cámara</button>
                    <span className="tag tag--price">3D real · GLB</span>
                  </div>
                  {compatibleFrames.length > 0 ? (
                    <label className="scanner__live-select">
                      Montura en vivo
                      <select value={selectedTryId} onChange={(e) => setTryId(e.target.value)} aria-label="Montura para cámara en vivo" className="scanner__select">
                        {compatibleFrames.map((f) => (
                          <option key={f.id} value={f.id}>{f.nombre} · {f.forma}</option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <p className="scanner__warning">
                      No hay monturas con compatibilidad de 70 % o más para probar en vivo.
                    </p>
                  )}
                  <ModelPicker
                    value={tryModel?.id ?? ""}
                    forma={tryFrame?.forma || ""}
                    onChange={setTryModel}
                  />
                </>
              )}

              {preview && (
                <>
                  <h3>Vista previa + probador {arOk ? <span className="tag tag--price">3D real · GLB</span> : <span className="tag">3D no disponible</span>}</h3>
                  <img ref={photoImgRef} src={preview} alt="rostro para análisis" className="scanner__preview" style={{ display: "none" }} />
                  <div className="scanner__montage">
                    <div className={`scanner__zoomwrap ${zoomed ? "zoomed" : ""}`}>
                      <canvas
                        ref={photoCanvasRef}
                        className="scanner__preview"
                        role="button"
                        tabIndex={0}
                        aria-label={
                          zoomed
                            ? "Vista previa ampliada. Activa para alejar"
                            : "Vista previa con la montura. Activa para ampliar el detalle"
                        }
                        onClick={() => setZoomed((z) => !z)}
                        onKeyDown={(event) => {
                          if (event.key !== "Enter" && event.key !== " ") return;
                          event.preventDefault();
                          setZoomed((z) => !z);
                        }}
                        title={zoomed ? "Clic para alejar" : "Clic para ampliar detalle"}
                      />
                      <canvas ref={threePhotoRef} className="scanner__overlay scanner__overlay--3d" aria-hidden="true" />
                    </div>
                    <TryOnControlsOverlay
                      frameColor={tryFrameColor}
                      onFrameColor={setTryFrameColor}
                      catalogColors={tryFrame?.colores_preset}
                      lensStyle={lensStyle}
                      tryLens={tryLens}
                      onLensStyle={handleLensStyle}
                      scale={tryScale}
                      onScale={setTryScale}
                      rotate={tryRotate}
                      onRotate={setTryRotate}
                      offsetX={tryOffsetX}
                      onOffsetX={setTryOffsetX}
                      offsetY={tryOffsetY}
                      onOffsetY={setTryOffsetY}
                      tilt={tryTilt}
                      onTilt={setTryTilt}
                      yaw={tryYaw}
                      onYaw={setTryYaw}
                      transparency={tryTransparency}
                      onTransparency={setTryTransparency}
                      onResetAdjust={resetFrameAdjust}
                      disabled={!tryOn}
                    />
                  </div>
                  {photoWarn && <p className="scanner__warning">⚠ {photoWarn}</p>}
                  {compatibleRecs.length > 0 ? (
                    <FrameStrip
                      recs={compatibleRecs}
                      frames={frames}
                      tryId={selectedTryId}
                      onSelect={(id) => { setTryId(id); setTryOn(true); }}
                    />
                  ) : (
                    <p className="scanner__warning">
                      No hay monturas con compatibilidad de 70 % o más para este rostro.
                    </p>
                  )}
                  <small className="scanner__sub">
                    Modelos 3D con licencias abiertas · <Link to="/creditos-3d">autores y atribuciones</Link>
                  </small>
                  {fitInfo && (
                    <small className="scanner__sub">
                      Montaje 3D GLB: IPD {fitInfo.ipdPx}px · ángulo {fitInfo.angDeg}°
                      {fitInfo.lensW ? ` · lente ${fitInfo.lensW}×${fitInfo.lensH}px` : ""}
                      {` · escala marco ${fitInfo.fitScale}×`}
                      {fitInfo.yaw != null ? ` · giro ${fitInfo.yaw}°` : ""}
                      {metrics ? ` · sien-sien ${Number(metrics.temporal_est ?? 0).toFixed(1)}mm (est.)` : ""}
                    </small>
                  )}
                  {compatibleRecs.length > 0 && (
                    <TryOnDetail
                      frame={tryFrameColored}
                      recs={recs}
                      tryId={selectedTryId}
                      metrics={metrics}
                      tryLens={tryLens}
                      onSelectLens={handleSelectLens}
                    />
                  )}
                  <div className="scanner__row">
                    <label style={{ display: "flex", gap: ".4rem", alignItems: "center" }}>
                      <input type="checkbox" checked={tryOn} onChange={(e) => setTryOn(e.target.checked)} />
                      Probador
                    </label>
                    <button type="button" className="btn btn--glass" onPointerDown={() => setShowOriginal(true)} onPointerUp={() => setShowOriginal(false)} onPointerLeave={() => setShowOriginal(false)} title="Mantén presionado para ver tu foto sin montura">
                      ◐ Comparar original
                    </button>
                    <button type="button" className="btn btn--glass" onClick={() => setZoomed((z) => !z)} title="Alternar zoom detalle">
                      {zoomed ? "🔍 Alejar" : "🔍 Detalle"}
                    </button>
                    <button type="button" className="btn btn--glass" onClick={downloadHD} disabled={!fitInfo} title="Descarga en resolución original">
                      ⬇ Guardar HD
                    </button>
                    <button type="button" className="btn btn--glass" onClick={downloadEvidence} disabled={!fitInfo} title="Descarga foto + JSON con pose y medidas estimadas">
                      🧾 Evidencia
                    </button>
                  </div>

                  <div className="scanner__fitchoose">
                    <div>
                      <b>¿Ya te probaste esta montura?</b>
                      <small>Póntela físicamente y continúa al escaneo con montura (paso 3, obligatorio).</small>
                    </div>
                    <button
                      type="button"
                      className="btn btn--primary"
                      onClick={() => { setFitFrameId(selectedTryId); go("captureFit"); }}
                    >
                      ✅ Me la probé · Escanear con montura
                    </button>
                  </div>
                </>
              )}
            </div>

            <div className="scanner__recs-header">
              <div>
                <h2>Monturas <span className="text-gradient">Recomendadas</span> ({recs.length})</h2>
                <p className="scanner__sub">Compatibilidad evaluada por el motor experto según proporción facial, centrado óptico, contraste geométrico y apoyo nasal.</p>
              </div>
              <Link className="btn btn--glass" to="/piloto" title="Lleva la forma y el top-1 de este análisis al registro del piloto">
                📋 Registrar en piloto →
              </Link>
            </div>
            <div className="scanner__grid">
              {(showAllRecs ? recs : recs.slice(0, RECS_PREVIEW)).map((r) => {
                const f = frames.find((x) => x.id === r.frame_id);
                return (
                  <RecommendationCard
                    key={r.frame_id}
                    rec={r}
                    frame={f}
                    isSelected={tryId === r.frame_id}
                    onSelect={(lens) => {
                      setTryId(r.frame_id);
                      if (lens) handleSelectLens(lens);
                      setTryOn(true);
                      photoCanvasRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                    }}
                  />
                );
              })}
            </div>
            {recs.length > RECS_PREVIEW && (
              <div className="scanner__recs-more">
                <button type="button" className="btn btn--glass" onClick={() => setShowAllRecs((v) => !v)}>
                  {showAllRecs ? "Ver solo las 12 mejores" : `Ver las ${recs.length} monturas compatibles`}
                </button>
              </div>
            )}
          </>
        )}
        </StepGallery>

        {phase !== "tryon" && loading && <p className="scanner__loading" role="status">{loading}</p>}
        {phase !== "tryon" && error && (
          <div className="scanner__errorbox" role="alert">
            <p className="scanner__error">{error}</p>
            {lastFailed?.target ? (
              <button type="button" className="btn btn--glass btn--sm" onClick={retryAnalysis}>
                ↻ Reintentar análisis
              </button>
            ) : null}
          </div>
        )}

      </div>
      <Footer />
    </>
  );
}
