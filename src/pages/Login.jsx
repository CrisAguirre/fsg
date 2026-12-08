import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Navbar from "../components/layout/Navbar.jsx";
import Footer from "../components/layout/Footer.jsx";
import { authLogin, authLogout } from "../lib/api.js";
import {
  clearAuthSession,
  getAuthToken,
  getAuthUser,
  saveAuthSession,
} from "../lib/auth.js";
import "./Login.css";

export default function Login() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(() => getAuthUser());
  const token = getAuthToken();

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const session = await authLogin(username.trim(), password);
      saveAuthSession(session);
      setUser(session.user);
      navigate("/", { replace: true });
    } catch (err) {
      const status = /** @type {Error & {status?: number}} */ (err)?.status;
      setError(
        status === 401
          ? "Usuario o contraseña incorrectos."
          : "No se pudo conectar con el servidor. Inténtalo de nuevo.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try {
      if (token) await authLogout(token);
    } catch {
      /* la sesión local se borra igual */
    }
    clearAuthSession();
    setUser(null);
    setPassword("");
    setError("");
  }

  return (
    <>
      <Navbar />
      <main className="container login">
        <section className="glass login__card">
          <span className="login__eyebrow">Acceso opcional</span>
          <h1 className="login__title">Iniciar sesión</h1>
          <p className="login__lead">
            Acceso reservado para el equipo administrativo. El escáner, el catálogo
            y el probador siguen disponibles sin iniciar sesión.
          </p>

          {token && user ? (
            <div className="login__session">
              <p>
                Sesión activa como <b>{user.username}</b>
                {user.role ? ` · ${user.role}` : ""}.
              </p>
              <div className="login__actions">
                <Link className="btn btn--primary" to="/">
                  Ir al escáner
                </Link>
                <button type="button" className="btn btn--glass" onClick={logout}>
                  Cerrar sesión
                </button>
              </div>
            </div>
          ) : (
            <form className="login__form" onSubmit={submit}>
              <label>
                Usuario
                <input
                  type="text"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                  autoComplete="username"
                  placeholder="admin"
                  required
                />
              </label>
              <label>
                Contraseña
                <input
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>
              {error ? <p className="login__error" role="alert">{error}</p> : null}
              <button type="submit" className="btn btn--primary" disabled={loading}>
                {loading ? "Entrando…" : "Entrar"}
              </button>
            </form>
          )}

          <Link className="login__back" to="/">
            ← Volver al inicio
          </Link>
        </section>
      </main>
      <Footer />
    </>
  );
}
