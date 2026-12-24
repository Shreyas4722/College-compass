import { lazy, Suspense } from 'react'
import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import MapPage from './pages/MapPage'

const TourPage = lazy(() => import('./pages/TourPage'))
const FacultyPage = lazy(() => import('./pages/FacultyPage'))
const AboutPage = lazy(() => import('./pages/AboutPage'))
const AdminPage = lazy(() => import('./pages/AdminPage'))

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand" aria-label="College Compass"><img src="/icon.svg" alt="" width="28" height="28" /><span>College Compass</span></Link>
        <nav aria-label="Main">
          <NavLink to="/" end>Map</NavLink>
          <NavLink to="/tour">360° tour</NavLink>
          <NavLink to="/faculty">Faculty</NavLink>
          <NavLink to="/about">About</NavLink>
        </nav>
      </header>
      <Suspense fallback={<p className="notice">Loading…</p>}>
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/tour" element={<TourPage />} />
          <Route path="/faculty" element={<FacultyPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/admin" element={<AdminPage />} />
          {/* v1 addresses, and anything unknown */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </div>
  )
}
