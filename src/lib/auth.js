// Sesión opcional del piloto. El token vive en sessionStorage (se borra al
// cerrar la pestaña) y no bloquea ninguna función pública de la app.
const TOKEN_KEY = "gpv.auth.token";
const USER_KEY = "gpv.auth.user";

export function getAuthToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function getAuthUser() {
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(data) {
  try {
    if (data?.access_token) sessionStorage.setItem(TOKEN_KEY, data.access_token);
    if (data?.user) sessionStorage.setItem(USER_KEY, JSON.stringify(data.user));
  } catch {
    /* sessionStorage puede fallar en modo privado */
  }
}

export function clearAuthSession() {
  try {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  } catch {
    /* noop */
  }
}
