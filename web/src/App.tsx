import { lazy, Suspense } from 'react'
import { HashRouter, NavLink, Route, Routes } from 'react-router'
import * as Tooltip from '@radix-ui/react-tooltip'
import Logo from './components/Logo'
import MapPage from './pages/MapPage'

// 첫 화면(지도) 외 페이지는 지연 로딩
const ComparePage = lazy(() => import('./pages/ComparePage'))
const ClusterPage = lazy(() => import('./pages/ClusterPage'))
const SourcesPage = lazy(() => import('./pages/SourcesPage'))

const NAV = [
  { to: '/', label: '강원 지도', end: true },
  { to: '/compare', label: '전국 비교' },
  { to: '/clusters', label: '지역 유형' },
  { to: '/sources', label: '데이터 출처' },
]

const navClass = ({ isActive }: { isActive: boolean }) =>
  'relative flex h-full shrink-0 items-center px-1 text-[14px] font-medium transition-colors ' +
  (isActive
    ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:rounded-full after:bg-accent'
    : 'text-muted hover:text-ink')

export default function App() {
  return (
    <HashRouter>
      <Tooltip.Provider>
        <a
          href="#main"
          onClick={(e) => {
            e.preventDefault()
            document.getElementById('main')?.focus()
          }}
          className="sr-only z-50 rounded-md bg-ink px-3 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
        >
          본문 바로가기
        </a>
        <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85">
          <div className="mx-auto flex max-w-[1280px] flex-col px-4 sm:px-6 md:h-16 md:flex-row md:items-stretch md:gap-10">
            <NavLink to="/" className="flex h-14 items-center gap-3 md:h-auto" aria-label="todoc 강원 건강지도 홈">
              <Logo />
              <span aria-hidden className="h-4 w-px bg-line-strong" />
              <span className="text-[14px] font-semibold text-ink-2">강원 건강지도</span>
            </NavLink>
            <nav aria-label="주요 메뉴" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
              <div className="flex h-11 gap-6 md:h-full md:gap-7">
                {NAV.map((n) => (
                  <NavLink key={n.to} to={n.to} end={n.end} className={navClass}>
                    {n.label}
                  </NavLink>
                ))}
              </div>
            </nav>
            <p className="ml-auto hidden items-center text-[12.5px] text-muted lg:flex">
              지역사회건강조사 2025 · 전국 229개 시군구
            </p>
          </div>
        </header>

        <main id="main" tabIndex={-1} className="mx-auto max-w-[1280px] px-4 pb-16 outline-none sm:px-6">
          <Suspense fallback={<p className="py-20 text-center text-muted">불러오는 중…</p>}>
            <Routes>
              <Route path="/" element={<MapPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/clusters" element={<ClusterPage />} />
              <Route path="/sources" element={<SourcesPage />} />
            </Routes>
          </Suspense>
        </main>

        <footer className="border-t border-line bg-surface">
          <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-4 py-6 text-[12.5px] leading-relaxed text-muted sm:px-6 md:flex-row md:justify-between">
            <p>
              자료: 질병관리청 지역사회건강조사(2025), 국세청 근로소득 연말정산(2024년 귀속), 행정안전부 주민등록연앙인구(2025)
            </p>
            <p>지역 단위 상관 분석 결과이며 인과관계나 개인의 건강 상태를 뜻하지 않습니다.</p>
          </div>
        </footer>
      </Tooltip.Provider>
    </HashRouter>
  )
}
