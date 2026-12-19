import { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';
import FrameColorControls from '../components/scanner/FrameColorControls.jsx';
import { LENS_COLORS, lensPreset, normalizeLensStyle } from '../components/tryon/lensStyle.js';
import { listFrames, wakeBackend } from '../lib/api';
import { filterCatalogAvailableFrames, isDemoFrame } from '../lib/frameStock.js';
import { canonicalizeFrames } from '../lib/canonicalFrames.js';
import { loadStockCatalog, mergeCatalogFrames, stockFramesFromCatalog } from '../lib/stockCatalog.js';
import {
  COLOR_FAMILIES,
  FORMAS_CATALOGO,
  MATERIALES_CATALOGO,
  PRODUCT_LINES,
  PUBLICOS_CATALOGO,
  TALLAS_CATALOGO,
  buildCollectionOptions,
  countByProductLine,
  countByShape,
  filterCatalogFrames,
  getArchLabel,
  isKidsFrame,
  normalizeCollectionName,
} from '../lib/catalogFilters.js';
import './Catalogo.css';

const FramePreview3D = lazy(() => import('../components/catalog/FramePreview3D.jsx'));

// Monturas que se pintan por tanda; el resto se carga con «Ver más».
const PAGE_SIZE = 48;

export default function Catalogo() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [frames, setFrames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState('');
  const [linea, setLinea] = useState(() => {
    const f = (searchParams.get("forma") || "").toLowerCase();
    if (f === 'rimless') return 'al_aire';
    const l = (searchParams.get("linea") || "").toLowerCase();
    return l && PRODUCT_LINES.some((x) => x.id === l) ? l : 'todas';
  });
  const [forma, setForma] = useState(() => {
    const f = (searchParams.get("forma") || "").toLowerCase();
    return f && FORMAS_CATALOGO.some((x) => x.id === f) ? f : 'todas';
  });
  const [coleccion, setColeccion] = useState('todas');
  const [material, setMaterial] = useState('todos');
  const [color, setColor] = useState('todos');
  const [talla, setTalla] = useState('todas');
  const [publico, setPublico] = useState('todos');
  const [selectedFrame, setSelectedFrame] = useState(null);
  const [previewMode, setPreviewMode] = useState('3d');
  const [viewerColor, setViewerColor] = useState("");
  const [viewerTransparency, setViewerTransparency] = useState(0);
  const [viewerLensType, setViewerLensType] = useState('monofocal');
  const [viewerLensStyle, setViewerLensStyle] = useState(() => lensPreset('monofocal'));

  const resetViewerControls = () => {
    setViewerColor("");
    setViewerTransparency(0);
    setViewerLensType('monofocal');
    setViewerLensStyle(lensPreset('monofocal'));
  };

  const openFrameModal = (frame) => {
    setPreviewMode('3d');
    resetViewerControls();
    setSelectedFrame(frame);
  };

  // El modal se cierra con Escape además de con el botón y el fondo.
  useEffect(() => {
    if (!selectedFrame) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedFrame(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedFrame]);

  useEffect(() => {
    let active = true;
    // Calienta el backend en segundo plano si Render estaba en reposo para que
    // al pasar al escáner responda al instante.
    wakeBackend().catch(() => {});
    const officialReq = listFrames()
      .then((data) => canonicalizeFrames(filterCatalogAvailableFrames(data || [])))
      .catch(() => null);
    const stockReq = loadStockCatalog().then((data) => stockFramesFromCatalog(data));
    Promise.all([officialReq, stockReq]).then(([official, stock]) => {
      if (!active) return;
      if (official === null && stock.length === 0) {
        setLoadError("Sin conexión al catálogo. Revisa el backend.");
      }
      setFrames(mergeCatalogFrames(official || [], stock));
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const commercialFrames = useMemo(() => frames.filter((f) => !isDemoFrame(f)), [frames]);
  const demoFrames = useMemo(() => frames.filter(isDemoFrame), [frames]);
  const activePool = linea === 'demo' ? demoFrames : commercialFrames;

  const lineCounts = useMemo(() => countByProductLine(frames), [frames]);
  const shapeCounts = useMemo(() => countByShape(activePool), [activePool]);
  const collectionOptions = useMemo(() => buildCollectionOptions(activePool), [activePool]);
  const availableShapes = useMemo(
    () => FORMAS_CATALOGO.filter((s) => s.id === 'todas' || (shapeCounts[s.id] || 0) > 0),
    [shapeCounts],
  );

  const handleSelectLinea = (nextLinea) => {
    if ((nextLinea === 'demo') !== (linea === 'demo')) {
      setForma('todas');
      setColeccion('todas');
    }
    setLinea(nextLinea);
  };

  const filteredFrames = useMemo(
    () =>
      filterCatalogFrames(frames, {
        linea,
        forma,
        coleccion,
        material,
        color,
        talla,
        publico,
        search,
      }),
    [frames, linea, forma, coleccion, material, color, talla, publico, search],
  );

  // El límite de tarjetas visibles se reinicia al cambiar cualquier filtro sin
  // necesidad de un efecto: si la clave del filtro cambia, se usa PAGE_SIZE.
  const filterKey = `${search}|${linea}|${forma}|${coleccion}|${material}|${color}|${talla}|${publico}`;
  const [pageState, setPageState] = useState({ key: filterKey, count: PAGE_SIZE });
  const visibleCount = pageState.key === filterKey ? pageState.count : PAGE_SIZE;
  const visibleFrames = useMemo(
    () => filteredFrames.slice(0, visibleCount),
    [filteredFrames, visibleCount],
  );

  const showMoreFrames = () => {
    setPageState({ key: filterKey, count: visibleCount + PAGE_SIZE });
  };

  const resetFilters = () => {
    setSearch('');
    setLinea('todas');
    setForma('todas');
    setColeccion('todas');
    setMaterial('todos');
    setColor('todos');
    setTalla('todas');
    setPublico('todos');
  };

  const hasActiveFilters =
    linea !== 'todas' ||
    forma !== 'todas' ||
    coleccion !== 'todas' ||
    material !== 'todos' ||
    color !== 'todos' ||
    talla !== 'todas' ||
    publico !== 'todos' ||
    Boolean(search);

  const handleProbar = (frameId) => {
    navigate(`/scanner?frameId=${frameId}`);
  };

  return (
    <>
      <Navbar />

      <main className="catalogo-page container">
        {/* ── Header ─────────────────────────────────────────── */}
        <section className="catalogo-hero">
          <div className="catalogo-hero__badge glass">
            <span className="dot-pulse"></span>
            Stock Oficial · {loading ? "…" : `${commercialFrames.length} Modelos Disponibles${demoFrames.length ? ` · ${demoFrames.length} Demo` : ""}`}
          </div>
          <h1 className="catalogo-hero__title">
            Catálogo de <span className="text-gradient">Monturas y Lentes</span>
          </h1>
          <p className="catalogo-hero__subtitle">
            Explora nuestra colección calibrada para todo tipo de geometrías faciales.
            Selecciona cualquier modelo y pruébalo en tiempo real con nuestro escáner facial 3D.
          </p>
        </section>

        {/* ── Filtros y Búsqueda ─────────────────────────────── */}
        <section className="catalogo-controls glass--heavy">
          <div className="catalogo-search-row">
            <div className="catalogo-search-input-wrap">
              <span className="search-icon">🔍</span>
              <input
                type="text"
                className="catalogo-search-input"
                placeholder="Buscar por referencia, línea (DYD Retro, Diamond, Atena, Alfil, Ferrat...), color o material..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <button type="button" className="search-clear-btn" onClick={() => setSearch('')} aria-label="Limpiar búsqueda">✕</button>
              )}
            </div>

            <div className="catalogo-count-badge">
              Mostrando <b>{filteredFrames.length}</b> de {activePool.length} {linea === 'demo' ? 'monturas demo' : 'monturas'}
            </div>
          </div>

          {/* Líneas de producto basadas en el inventario real */}
          <div className="catalogo-filter-block">
            <span className="catalogo-filter-heading">Línea de producto</span>
            <div className="catalogo-lines-tabs" role="tablist" aria-label="Filtro por línea de producto">
              {PRODUCT_LINES.filter((item) => item.id === 'todas' || (lineCounts[item.id] || 0) > 0).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={linea === item.id}
                  className={`line-tab-btn ${item.id === 'demo' ? 'line-tab-btn--demo ' : ''}${linea === item.id ? 'active' : ''}`}
                  onClick={() => handleSelectLinea(item.id)}
                >
                  <span>{item.label}</span>
                  <span className="tab-count">{lineCounts[item.id] || 0}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Formas Tabs (solo formas presentes en inventario, incluye Hexagonal) */}
          <div className="catalogo-filter-block">
            <span className="catalogo-filter-heading">Forma del aro</span>
            <div className="catalogo-shapes-tabs" role="tablist" aria-label="Filtro por forma de montura">
              {availableShapes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={forma === item.id}
                  className={`shape-tab-btn ${forma === item.id ? 'active' : ''}`}
                  onClick={() => setForma(item.id)}
                >
                  <span>{item.label}</span>
                  <span className="tab-count">{shapeCounts[item.id] || 0}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Dropdowns basados en el inventario actual */}
          <div className="catalogo-dropdowns-grid">
            <div className="filter-group">
              <label htmlFor="filtro-coleccion">Colección / Marca</label>
              <select id="filtro-coleccion" value={coleccion} onChange={(e) => setColeccion(e.target.value)}>
                <option value="todas">Todas las colecciones ({collectionOptions.length})</option>
                {collectionOptions.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="filtro-material">Material</label>
              <select id="filtro-material" value={material} onChange={(e) => setMaterial(e.target.value)}>
                {MATERIALES_CATALOGO.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="filtro-color">Color / Acabado</label>
              <select id="filtro-color" value={color} onChange={(e) => setColor(e.target.value)}>
                {COLOR_FAMILIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="filtro-talla">Talla</label>
              <select id="filtro-talla" value={talla} onChange={(e) => setTalla(e.target.value)}>
                {TALLAS_CATALOGO.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="filtro-publico">Público</label>
              <select id="filtro-publico" value={publico} onChange={(e) => setPublico(e.target.value)}>
                {PUBLICOS_CATALOGO.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="catalogo-reset-row">
              <button type="button" className="btn btn--glass btn--sm" onClick={resetFilters}>
                ↺ Restablecer todos los filtros
              </button>
            </div>
          )}
        </section>

        {/* ── Grid de Monturas ─────────────────────────────────── */}
        {loadError && !loading && frames.length === 0 ? (
          <div className="catalogo-empty glass--heavy">
            <span className="empty-icon">📡</span>
            <h3>{loadError}</h3>
            <button className="btn btn--primary" onClick={() => window.location.reload()}>
              Reintentar
            </button>
          </div>
        ) : loading ? (
          <div className="catalogo-loading glass">
            <div className="dot-pulse"></div>
            <p>Cargando catálogo oficial de monturas...</p>
          </div>
        ) : filteredFrames.length === 0 ? (
          <div className="catalogo-empty glass--heavy">
            <span className="empty-icon">👓</span>
            <h3>No encontramos monturas con estos filtros</h3>
            <p>Prueba ajustando los criterios de búsqueda o limpiando los filtros seleccionados.</p>
            <button className="btn btn--primary" onClick={resetFilters}>
              Ver todas las monturas
            </button>
          </div>
        ) : (
          <section className="catalogo-grid">
            {visibleFrames.map((f) => (
              <article key={f.id} className="catalogo-card glass">
                <div className="catalogo-card__header">
                  <div className="card-badge-row">
                    <span className="badge-shape">{f.forma}</span>
                    <span className="badge-brand">{normalizeCollectionName(f)}</span>
                  </div>
                  <span className={`badge-tier ${isDemoFrame(f) ? 'tier--demo' : 'tier--medio'}`}>
                    {isDemoFrame(f) ? 'Demo' : isKidsFrame(f) ? 'Infantil' : getArchLabel(f)}
                  </span>
                </div>

                <div className="catalogo-card__visual">
                  <div className="frame-icon-display">
                    <img
                      src={f.imagen_url || `/frames/${f.forma}.jpg`}
                      alt={f.nombre}
                      className="catalogo-card__img"
                      loading="lazy"
                      onError={(e) => { e.currentTarget.style.display = "none"; }}
                    />
                    <span className="frame-id-tag">{f.stock ? f.referencia : f.id}</span>
                  </div>
                </div>

                <div className="catalogo-card__body">
                  <h3 className="card-frame-title">{f.nombre}</h3>

                  <div className="card-meta-tags">
                    <span className="meta-tag">{getArchLabel(f)}</span>
                    <span className="meta-tag">Talla {f.talla || 'M'}</span>
                    <span className="meta-tag">{f.material || 'acetato'}</span>
                    <span className="meta-tag meta-color">{f.color || 'Negro'}</span>
                    {isKidsFrame(f) && <span className="meta-tag">Infantil / Juvenil</span>}
                  </div>

                  {/* Medidas Técnicas Ópticas */}
                  <div className="card-measurements">
                    <div className="measure-item" title="Calibre / Ancho del lente">
                      <span className="measure-lbl">A (Lente)</span>
                      <span className="measure-num">{f.A_mm} mm</span>
                    </div>
                    <div className="measure-item" title="Altura del lente">
                      <span className="measure-lbl">B (Alto)</span>
                      <span className="measure-num">{f.B_mm} mm</span>
                    </div>
                    <div className="measure-item" title="Puente nasal">
                      <span className="measure-lbl">D (Puente)</span>
                      <span className="measure-num">{f.D_mm} mm</span>
                    </div>
                    <div className="measure-item" title="Ancho total frontal">
                      <span className="measure-lbl">Ancho Total</span>
                      <span className="measure-num highlight">{f.ancho_total_mm} mm</span>
                    </div>
                  </div>

                  {/* Compatibilidad de Lentes */}
                  {f.tipo_lente && f.tipo_lente.length > 0 && (
                    <div className="card-lentes-section">
                      <span className="lentes-title">Lentes compatibles:</span>
                      <div className="lentes-pills">
                        {f.tipo_lente.map((t) => (
                          <span key={t} className="lente-pill">{t}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="catalogo-card__footer">
                  <button
                    className={`btn ${isDemoFrame(f) ? 'btn--primary' : 'btn--glass'} btn--sm`}
                    onClick={() => openFrameModal(f)}
                  >
                    {isDemoFrame(f) ? 'Detalles / Visor 3D' : 'Detalles'}
                  </button>
                  {!isDemoFrame(f) && (
                    <button
                      className="btn btn--primary btn--sm"
                      onClick={() => handleProbar(f.id)}
                    >
                      Probar con Escáner ⚡
                    </button>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}

        {!loading && filteredFrames.length > visibleFrames.length && (
          <div className="catalogo-more">
            <button
              type="button"
              className="btn btn--glass"
              onClick={showMoreFrames}
            >
              Ver más monturas ({filteredFrames.length - visibleFrames.length} restantes)
            </button>
          </div>
        )}

        {/* ── Modal de Detalle de Montura ──────────────────────── */}
        {selectedFrame && (
          <div
            className="catalogo-modal-backdrop"
            role="presentation"
            onClick={(e) => { if (e.target === e.currentTarget) setSelectedFrame(null); }}
          >
            <div
              className="catalogo-modal glass--heavy"
              role="dialog"
              aria-modal="true"
              aria-labelledby="catalogo-modal-title"
            >
              <button className="modal-close-btn" onClick={() => setSelectedFrame(null)} aria-label="Cerrar detalle">✕</button>

              <div className="modal-header">
                <span className="badge-shape">{selectedFrame.forma}</span>
                <h2 id="catalogo-modal-title">{selectedFrame.nombre}</h2>
                <p className="modal-sub">
                  Código: <b>{selectedFrame.stock ? selectedFrame.referencia : selectedFrame.id}</b>
                  {' · '}Colección: <b>{normalizeCollectionName(selectedFrame)}</b>
                  {' · '}Diseño: <b>{getArchLabel(selectedFrame)}</b>
                </p>
              </div>

              <div className="modal-view-tabs" role="tablist" aria-label="Modo de vista previa">
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === '3d'}
                  className={`modal-view-tab ${previewMode === '3d' ? 'modal-view-tab--active' : ''}`}
                  onClick={() => setPreviewMode('3d')}
                >
                  Visor 3D
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewMode === 'foto'}
                  className={`modal-view-tab ${previewMode === 'foto' ? 'modal-view-tab--active' : ''}`}
                  onClick={() => setPreviewMode('foto')}
                >
                  Foto
                </button>
              </div>

              <div className={`modal-img-wrap ${previewMode === '3d' ? 'modal-img-wrap--3d' : ''}`}>
                {previewMode === '3d' ? (
                  <Suspense fallback={<div className="preview3d__status" role="status">Cargando visor 3D…</div>}>
                    <FramePreview3D
                      key={selectedFrame.id}
                      frame={selectedFrame}
                      frameColor={viewerColor}
                      transparency={viewerTransparency}
                      lensType={viewerLensType}
                      lensStyle={viewerLensStyle}
                      onError={() => setPreviewMode('foto')}
                    />
                  </Suspense>
                ) : (
                  <img
                    src={selectedFrame.imagen_url || `/frames/${selectedFrame.forma}.jpg`}
                    alt={selectedFrame.nombre}
                    className="modal-frame-img"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                  />
                )}
              </div>

              {previewMode === '3d' && (
                <div className="modal-3d-controls" role="group" aria-label="Personalizar vista 3D">
                  <FrameColorControls
                    value={viewerColor}
                    onChange={setViewerColor}
                    catalogColors={selectedFrame?.colores_preset}
                  />
                  <div className="modal-3d-row">
                    <label className="modal-3d-range" title="Transparencia cristal de la montura (0 a 100 %)">
                      <span>Transparencia</span>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={viewerTransparency}
                        onChange={(e) => setViewerTransparency(Number(e.target.value))}
                        aria-label="Transparencia de la montura"
                      />
                      <b>{viewerTransparency}%</b>
                    </label>
                    <label className="modal-3d-select-wrap">
                      <span>Lente</span>
                      <select
                        className="modal-3d-select"
                        value={viewerLensType}
                        onChange={(e) => {
                          const next = e.target.value;
                          setViewerLensType(next);
                          setViewerLensStyle(lensPreset(next));
                        }}
                        aria-label="Tipo de lente en visor 3D"
                      >
                        <option value="monofocal">Monofocal</option>
                        <option value="blue-cut">Blue-Cut</option>
                        <option value="fotocromático">Fotocromático</option>
                        <option value="polarizado">Polarizado</option>
                        <option value="bifocal">Bifocal</option>
                        <option value="progresivo">Progresivo</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      className="btn btn--glass btn--sm"
                      onClick={resetViewerControls}
                      title="Volver a negro y lente estándar"
                    >
                      ↺ Restablecer
                    </button>
                  </div>
                  <div className="modal-3d-row modal-3d-row--lens">
                    <div className="modal-3d-swatches" role="group" aria-label="Color del lente">
                      <span className="modal-3d-lbl">Color lente</span>
                      {LENS_COLORS.map((c) => {
                        const active = c.hex.toLowerCase() === viewerLensStyle.color.toLowerCase();
                        return (
                          <button
                            key={c.id}
                            type="button"
                            className={`modal-3d-swatch ${active ? 'modal-3d-swatch--active' : ''}`}
                            style={{ background: c.hex }}
                            onClick={() => setViewerLensStyle(normalizeLensStyle({ ...viewerLensStyle, color: c.hex }, viewerLensType))}
                            aria-label={`Color de lente ${c.label}`}
                            aria-pressed={active}
                            title={c.label}
                          />
                        );
                      })}
                      <input
                        type="color"
                        className="modal-3d-color-input"
                        value={viewerLensStyle.color}
                        onChange={(e) => setViewerLensStyle(normalizeLensStyle({ ...viewerLensStyle, color: e.target.value }, viewerLensType))}
                        aria-label="Color de lente personalizado"
                        title="Color de lente personalizado"
                      />
                    </div>
                    <label className="modal-3d-range" title="Intensidad del tinte del lente">
                      <span>Intensidad</span>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={viewerLensStyle.intensity}
                        onChange={(e) => setViewerLensStyle(normalizeLensStyle({ ...viewerLensStyle, intensity: Number(e.target.value) }, viewerLensType))}
                        aria-label="Intensidad del color del lente"
                      />
                      <b>{Math.round(viewerLensStyle.intensity * 100)}%</b>
                    </label>
                    <label className="modal-3d-range" title="Opacidad del lente">
                      <span>Opacidad</span>
                      <input
                        type="range"
                        min="0.02"
                        max="0.95"
                        step="0.01"
                        value={viewerLensStyle.opacity}
                        onChange={(e) => setViewerLensStyle(normalizeLensStyle({ ...viewerLensStyle, opacity: Number(e.target.value) }, viewerLensType))}
                        aria-label="Opacidad del lente"
                      />
                      <b>{Math.round(viewerLensStyle.opacity * 100)}%</b>
                    </label>
                  </div>
                </div>
              )}

              <div className="modal-specs-grid">
                <div className="modal-spec-card">
                  <span className="spec-label">Ancho Total Montura</span>
                  <span className="spec-val">{selectedFrame.ancho_total_mm} mm</span>
                </div>
                <div className="modal-spec-card">
                  <span className="spec-label">Calibre Lente (A)</span>
                  <span className="spec-val">{selectedFrame.A_mm} mm</span>
                </div>
                <div className="modal-spec-card">
                  <span className="spec-label">Altura Lente (B)</span>
                  <span className="spec-val">{selectedFrame.B_mm} mm</span>
                </div>
                <div className="modal-spec-card">
                  <span className="spec-label">Puente Nasal (D)</span>
                  <span className="spec-val">{selectedFrame.D_mm} mm</span>
                </div>
                <div className="modal-spec-card">
                  <span className="spec-label">Largo de Patilla</span>
                  <span className="spec-val">{selectedFrame.patilla_mm || 140} mm</span>
                </div>
                <div className="modal-spec-card">
                  <span className="spec-label">Material y Acabado</span>
                  <span className="spec-val">{selectedFrame.material} · {selectedFrame.color}</span>
                </div>
              </div>

              {selectedFrame.tipo_lente && (
                <div className="modal-lentes">
                  <h4>Tipos de Lente Soportados Técnicamente:</h4>
                  <div className="lentes-pills">
                    {selectedFrame.tipo_lente.map((t) => (
                      <span key={t} className="lente-pill-lg">{t}</span>
                    ))}
                  </div>
                </div>
              )}

              <div className="modal-actions">
                {isDemoFrame(selectedFrame) ? (
                  <button
                    type="button"
                    className="btn btn--glass"
                    onClick={() => setSelectedFrame(null)}
                  >
                    Modelo Demo de demostración · Cerrar visor
                  </button>
                ) : (
                  <button
                    className="btn btn--primary"
                    onClick={() => handleProbar(selectedFrame.id)}
                  >
                    Probar este modelo en mi rostro con el Escáner 3D
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </>
  );
}
