import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import AppPreloader from './components/ui/AppPreloader.jsx'

// Rutas pesadas (Three.js/MediaPipe) fuera del bundle inicial.
const Scanner = lazy(() => import('./pages/Scanner.jsx'))
const Landing = lazy(() => import('./pages/Landing.jsx'))
const Catalogo = lazy(() => import('./pages/Catalogo.jsx'))
const AdminFrames = lazy(() => import('./pages/AdminFrames.jsx'))
const Piloto = lazy(() => import('./pages/Piloto.jsx'))
const Creditos3D = lazy(() => import('./pages/Creditos3D.jsx'))

export default function AppRoutes() {
  return (
    <Suspense fallback={<AppPreloader variant="page" label="Cargando Glassescanner" detail="Preparando la vista…" />}>
      <Routes>
        {/* El home es directamente el escáner funcional. La landing informativa
            vive en /informacion y se enlaza desde el navbar. */}
        <Route path="/" element={<Scanner />} />
        <Route path="/scanner" element={<Scanner />} />
        <Route path="/informacion" element={<Landing />} />
        <Route path="/catalogo" element={<Catalogo />} />
        <Route path="/admin/frames" element={<AdminFrames />} />
        <Route path="/piloto" element={<Piloto />} />
        <Route path="/creditos-3d" element={<Creditos3D />} />
      </Routes>
    </Suspense>
  )
}
