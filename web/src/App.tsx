import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import MapPage from './pages/MapPage'
import ComparePage from './pages/ComparePage'
import ClusterPage from './pages/ClusterPage'
import SourcesPage from './pages/SourcesPage'
import Logo from './components/Logo'

const linkClass = ({ isActive }: { isActive: boolean }) => 'link' + (isActive ? ' active' : '')

export default function App() {
  return (
    <HashRouter>
      <div className="shell">
        <nav className="nav">
          <NavLink to="/" className="brand" aria-label="todoc 강원 건강지도 홈">
            <Logo />
            <span className="brand-divider" aria-hidden />
            <span className="brand-name">강원 건강지도</span>
          </NavLink>
          <NavLink to="/" end className={linkClass}>강원 지도</NavLink>
          <NavLink to="/compare" className={linkClass}>전국 비교</NavLink>
          <NavLink to="/clusters" className={linkClass}>지역 유형</NavLink>
          <NavLink to="/sources" className={linkClass}>데이터 출처</NavLink>
        </nav>
        <main>
          <Routes>
            <Route path="/" element={<MapPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/clusters" element={<ClusterPage />} />
            <Route path="/sources" element={<SourcesPage />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  )
}
