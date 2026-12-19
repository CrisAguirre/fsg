// En desarrollo se pasa por el proxy de Vite (/api -> backend remoto) para que
// el navegador no bloquee las llamadas por CORS. En producción se usa la URL
// absoluta configurada en `.env` y, si falta, el backend real de Render: antes
// caía a `http://localhost:8000`, lo que producía el error "No se pudo conectar
// con el servidor de análisis" en cualquier deploy sin la variable configurada.
const DEFAULT_PROD_API = "https://glassescanner-backend.onrender.com";
const API_URL = import.meta.env.DEV
  ? import.meta.env.VITE_API_URL_DEV || "/api"
  : import.meta.env.VITE_API_URL || DEFAULT_PROD_API;

// Red inestable / Render en frío: los GET se reintentan con espera corta.
// Las mutaciones no se reintentan solas (evita duplicar análisis o feedback).
const GET_TIMEOUT_MS = 12000;
const MUTATION_TIMEOUT_MS = 20000;
const ANALYZE_TIMEOUT_MS = 45000;
const RETRY_DELAYS_MS = [500, 1500];

function isRetryableStatus(status) {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

// Códigos transitorios del proxy de Render mientras el contenedor sale de reposo.
function isColdStartStatus(status) {
  return status === 502 || status === 503 || status === 504;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(url, opts, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Petición JSON con timeout. Los GET reintentan ante red caída, timeout o 5xx;
 * las mutaciones fallan rápido para no duplicar efectos en el backend.
 * @param {string} path
 * @param {RequestInit} opts
 * @param {{timeoutMs?: number, retries?: number}} [config]
 */
async function req(path, opts = {}, { timeoutMs, retries = 0 } = {}) {
  const method = String(opts.method || "GET").toUpperCase();
  const maxRetries = method === "GET" ? retries : 0;
  const effectiveTimeout = timeoutMs ?? (method === "GET" ? GET_TIMEOUT_MS : MUTATION_TIMEOUT_MS);
  let attempt = 0;
  for (;;) {
    try {
      const r = await fetchWithTimeout(`${API_URL}${path}`, opts, effectiveTimeout);
      if (!r.ok) {
        const t = await r.text().catch(() => "");
        /** @type {Error & {status?: number}} */
        const error = new Error(`API ${r.status}: ${t.slice(0, 200)}`);
        error.status = r.status;
        if (attempt < maxRetries && isRetryableStatus(r.status)) {
          await sleep(RETRY_DELAYS_MS[attempt] ?? 1500);
          attempt += 1;
          continue;
        }
        throw error;
      }
      return r.json();
    } catch (error) {
      // Sin status = red caída, timeout o respuesta no-JSON: se puede reintentar.
      const retryable = !(error && typeof error === "object" && "status" in error);
      if (attempt < maxRetries && retryable) {
        await sleep(RETRY_DELAYS_MS[attempt] ?? 1500);
        attempt += 1;
        continue;
      }
      throw error;
    }
  }
}

/** @param {{ timeoutMs?: number, retries?: number }} [config] */
export const health = (config = {}) => req("/health", {}, { retries: 1, ...config });

// Render entra en frío tras un periodo sin tráfico. El home llama a
// `wakeBackend()` al montar para que el análisis no espere el arranque. La
// promesa se comparte entre StrictMode/montajes y el resultado se recuerda unos
// minutos; si falla, se libera para permitir un reintento manual.
const WAKE_TIMEOUT_MS = 60000;
const WAKE_CACHE_MS = 5 * 60 * 1000;
let wakePromise = null;
let wakeAt = 0;

/**
 * Despierta el backend con un timeout largo (Render puede tardar decenas de
 * segundos en arrancar tras 15 min de inactividad). Reintenta automáticamente
 * ante respuestas 502/503/504 del proxy durante el arranque en frío, pero falla
 * rápido si el dispositivo no tiene red. No bloquea el home.
 * @param {{ force?: boolean, timeoutMs?: number, retryDelayMs?: number }} [options]
 */
export function wakeBackend({
  force = false,
  timeoutMs = WAKE_TIMEOUT_MS,
  retryDelayMs = 1500,
} = {}) {
  if (force) {
    wakePromise = null;
    wakeAt = 0;
  }
  if (wakeAt && Date.now() - wakeAt < WAKE_CACHE_MS) {
    return Promise.resolve({ ok: true, cached: true });
  }
  if (wakePromise) return wakePromise;

  const deadline = Date.now() + timeoutMs;
  const run = async () => {
    let attempt = 0;
    for (;;) {
      const remaining = Math.max(1000, deadline - Date.now());
      try {
        return await health({ timeoutMs: remaining, retries: 0 });
      } catch (error) {
        const status = Number(error?.status) || 0;
        const canRetry = isColdStartStatus(status) && Date.now() + retryDelayMs < deadline;
        if (!canRetry) throw error;
        const delay = Math.min(retryDelayMs * (attempt + 1), 3500);
        attempt += 1;
        await sleep(delay);
      }
    }
  };

  wakePromise = run()
    .then((data) => {
      wakeAt = Date.now();
      // El éxito se recuerda con `wakeAt`; liberar la promesa permite volver a
      // despertar al backend cuando expire la caché de 5 minutos.
      wakePromise = null;
      return data;
    })
    .catch((error) => {
      wakePromise = null;
      throw error;
    });
  return wakePromise;
}

/** Solo para pruebas: olvida el estado compartido del despertar. */
export function resetBackendWake() {
  wakePromise = null;
  wakeAt = 0;
}

// Último catálogo bueno en localStorage: si Render está en frío o la red falla,
// la app sigue mostrando monturas en vez de quedarse vacía.
const FRAMES_CACHE_KEY = "gpv.frames.v1";

function readFramesCache(optica_id) {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(FRAMES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if ((parsed?.optica_id ?? null) !== (optica_id ?? null)) return null;
    return Array.isArray(parsed?.frames) && parsed.frames.length > 0 ? parsed.frames : null;
  } catch {
    return null;
  }
}

function writeFramesCache(optica_id, frames) {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(
      FRAMES_CACHE_KEY,
      JSON.stringify({ optica_id: optica_id ?? null, frames, savedAt: Date.now() }),
    );
  } catch {
    // Storage lleno, modo privado o bloqueado: no es fatal.
  }
}

export async function listFrames(optica_id = null) {
  const qs = optica_id ? `?optica_id=${encodeURIComponent(optica_id)}` : "";
  try {
    const frames = await req(`/frames${qs}`, {}, { retries: 1 });
    if (Array.isArray(frames) && frames.length > 0) writeFramesCache(optica_id, frames);
    return frames;
  } catch (error) {
    const cached = readFramesCache(optica_id);
    if (cached) return cached;
    throw error;
  }
}

export async function analyzePhoto(fileOrBlob) {
  const fd = new FormData();
  fd.append("photo", fileOrBlob, "rostro.jpg");
  let attempt = 0;
  for (;;) {
    try {
      const r = await fetchWithTimeout(
        `${API_URL}/analyze`,
        { method: "POST", body: fd },
        ANALYZE_TIMEOUT_MS,
      );
      if (!r.ok) {
        const errText = await r.text().catch(() => "");
        /** @type {Error & {status?: number}} */
        const error = new Error(`analyze ${r.status}: ${errText.slice(0, 200)}`);
        error.status = r.status;
        throw error;
      }
      return await r.json();
    } catch (error) {
      // Un fallo de red, timeout o 502/503/504 transitorio (Render saliendo de
      // reposo) se reintenta una vez: /analyze no persiste la foto (STORE_PHOTOS=false).
      const hasStatus = Boolean(error && typeof error === "object" && "status" in error);
      const status = hasStatus ? Number(error.status) || 0 : 0;
      const retryable = !hasStatus || isColdStartStatus(status);
      if (attempt < 1 && retryable) {
        attempt += 1;
        await sleep(900);
        continue;
      }
      throw error;
    }
  }
}

export const deletePhoto = () => req("/analyze/photo", { method: "DELETE" });

export const recommend = (metrics, frame_ids = null, optica_id = null) =>
  req("/recommend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ metrics, frame_ids, optica_id }),
  });

export const sendFeedback = (data) =>
  req("/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

export const authLogin = (username, password) =>
  req("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

export const authMe = (token) =>
  req("/auth/me", { headers: { Authorization: `Bearer ${token}` } });

export const authLogout = (token) =>
  req("/auth/logout", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });

export { API_URL };

