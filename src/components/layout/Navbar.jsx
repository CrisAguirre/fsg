import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '../../context/useTheme';
import { useConnectionQuality } from '../../hooks/useConnectionQuality.js';
import { getAuthUser } from '../../lib/auth.js';
import TutorialModal from './TutorialModal.jsx';
import './Navbar.css';

const POWER_MODES = [
  {
    id: 'normal',
    label: 'Normal',
    pref: false,
    title: 'Modo normal: calidad 3D y texturas al 100 %',
  },
  {
    id: 'light',
    label: 'Light',
    pref: true,
    title: 'Modo ligero para conexiones lentas: menor consumo de datos y batería',
  },
];

function PowerIcon({ id }) {
  if (id === 'light') {
    return (
      <svg className="power-toggle__icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 20v-4" />
        <path d="M12 20v-7" opacity="0.35" />
        <path d="M18 20v-11" opacity="0.2" />
      </svg>
    );
  }
  return (
    <svg className="power-toggle__icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />
    </svg>
  );
}

function Navbar() {
  const { toggleTheme, isDark, logo } = useTheme();
  const { lightweight, setLightweight } = useConnectionQuality();
  const { pathname } = useLocation();
  const [authUser] = useState(() => getAuthUser());
  const [menuState, setMenuState] = useState({ open: false, path: pathname });
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const navRef = useRef(null);
  const mode = lightweight ? 'light' : 'normal';
  const menuOpen = menuState.open && menuState.path === pathname;

  const toggleMenu = () => {
    setMenuState((prev) => ({
      open: !(prev.open && prev.path === pathname),
      path: pathname,
    }));
  };

  const closeMenu = () => setMenuState({ open: false, path: pathname });

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuState({ open: false, path: pathname });
    };
    const onPointerDown = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setMenuState({ open: false, path: pathname });
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen, pathname]);

  const navItems = [
    { to: '/', label: 'Escáner' },
    { to: '/catalogo', label: 'Catálogo' },
    { to: '/informacion', label: 'Información' },
    { to: '/login', label: authUser ? 'Sesión' : 'Acceso' },
  ];

  return (
    <nav className="navbar" id="navbar" ref={navRef}>
      <div className="navbar__inner container">
        <Link to="/" className="navbar__brand" data-tour="nav-brand" aria-label="Grupo Prisma Visión — Escáner Facial" onClick={closeMenu}>
          <div className="navbar__logo-box">
            <img
              src={logo}
              alt="Grupo Prisma Visión"
              className="navbar__logo"
            />
          </div>
          <div className="navbar__titles">
            <span className="navbar__corp-name">GRUPO PRISMA VISIÓN</span>
            <span className="navbar__product-name text-gradient">Escáner Facial</span>
          </div>
        </Link>

        <ul className="navbar__links" data-tour="nav-links">
          {navItems.filter((item) => item.to !== '/').map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className={pathname === item.to ? 'navbar__link--active' : ''}
                aria-current={pathname === item.to ? 'page' : undefined}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="navbar__actions">
          {/* Toggle animado de potencia/datos: Normal · Light */}
          <div
            className={`power-toggle power-toggle--${mode}`}
            data-tour="nav-power"
            role="group"
            aria-label="Modo de potencia"
          >
            <span className="power-toggle__thumb" aria-hidden="true" />
            {POWER_MODES.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`power-toggle__btn ${active ? 'power-toggle__btn--active' : ''}`}
                  onClick={() => setLightweight(item.pref)}
                  aria-pressed={active}
                  title={item.title}
                  aria-label={`${item.label}: ${item.title}`}
                >
                  <PowerIcon id={item.id} />
                  <span className="power-toggle__label">{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Botón de tutorial paso a paso (?) */}
          <button
            type="button"
            className="theme-toggle-btn theme-toggle-btn--icon nav-icon-btn"
            data-tour="nav-tutorial"
            onClick={() => setTutorialOpen(true)}
            title="Abrir tutorial paso a paso"
            aria-label="Abrir tutorial paso a paso"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </button>

          {/* Botón de descarga del Manual PDF membreteado */}
          <a
            href="/manual-grupo-prisma-vision.pdf"
            download="Manual-Uso-Grupo-Prisma-Vision.pdf"
            className="theme-toggle-btn theme-toggle-btn--icon nav-icon-btn"
            data-tour="nav-manual"
            title="Descargar Manual de Usuario en PDF"
            aria-label="Descargar Manual de Usuario en PDF"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="14" y2="17" />
            </svg>
          </a>

          {/* Botón de cambio de tema: Vista Diurna / Nocturna (solo icono) */}
          <button
            type="button"
            className="theme-toggle-btn theme-toggle-btn--icon"
            data-tour="nav-theme"
            onClick={toggleTheme}
            title={isDark ? "Cambiar a Vista Diurna" : "Cambiar a Vista Nocturna"}
            aria-label={isDark ? "Cambiar a Vista Diurna" : "Cambiar a Vista Nocturna"}
          >
            {isDark ? (
              <svg className="theme-toggle-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            ) : (
              <svg className="theme-toggle-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>

          {/* Botón desplegable del menú en vista tablet y móvil */}
          <button
            type="button"
            className={`navbar__menu-btn ${menuOpen ? 'navbar__menu-btn--open' : ''}`}
            data-tour="nav-menu"
            onClick={toggleMenu}
            aria-expanded={menuOpen}
            aria-controls="navbar-mobile-menu"
            aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            title={menuOpen ? 'Cerrar menú' : 'Menú'}
          >
            {menuOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Menú desplegable para tablet y móvil */}
      <div
        id="navbar-mobile-menu"
        className={`navbar__mobile-menu ${menuOpen ? 'navbar__mobile-menu--open' : ''}`}
        hidden={!menuOpen}
      >
        <ul className="navbar__mobile-links container">
          {navItems.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className={`navbar__mobile-link ${pathname === item.to ? 'navbar__mobile-link--active' : ''}`}
                aria-current={pathname === item.to ? 'page' : undefined}
                onClick={closeMenu}
              >
                <span>{item.label}</span>
                <span className="navbar__mobile-arrow" aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <TutorialModal open={tutorialOpen} onClose={() => setTutorialOpen(false)} />
    </nav>
  );
}

export default Navbar;
