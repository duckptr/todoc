import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router'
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
  'relative z-10 flex h-9 shrink-0 items-center rounded-md px-2.5 text-[14px] font-medium transition-colors duration-200 active:scale-[0.97] ' +
  (isActive ? 'text-ink' : 'text-muted hover:bg-subtle hover:text-ink')

/** 탭 내비게이션: 활성 탭 아래 표시줄이 탭 사이를 미끄러지듯 이동 */
function TopNav() {
  const { pathname } = useLocation()
  const wrap = useRef<HTMLDivElement>(null)
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const el = wrap.current?.querySelector<HTMLElement>('a[aria-current="page"]')
      if (el) setBar({ left: el.offsetLeft, width: el.offsetWidth })
    }
    measure()
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    return () => window.removeEventListener('resize', measure)
  }, [pathname])

  return (
    <nav aria-label="주요 메뉴" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <div ref={wrap} className="relative flex h-12 items-center gap-1 md:h-full md:gap-2">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={navClass}>
            {n.label}
          </NavLink>
        ))}
        {bar && (
          <span
            aria-hidden
            className="absolute bottom-0 h-[2px] rounded-full bg-accent transition-[left,width] duration-300 ease-[var(--ease-soft)]"
            style={{ left: bar.left + 6, width: bar.width - 12 }}
          />
        )}
      </div>
    </nav>
  )
}

/** 스크롤하면 헤더에 그림자가 생겨 본문과 층이 구분된다 */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 4)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return scrolled
}

function Shell() {
  const location = useLocation()
  const scrolled = useScrolled()

  // 페이지 이동 시 맨 위로
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [location.pathname])

  return (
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
      <header
        className={
          'sticky top-0 z-40 border-b bg-surface/90 backdrop-blur-md transition-[box-shadow,border-color] duration-300 ' +
          (scrolled ? 'border-transparent shadow-[0_1px_0_rgb(15_29_43/0.06),0_8px_24px_-12px_rgb(15_29_43/0.18)]' : 'border-line')
        }
      >
        <div className="mx-auto flex max-w-[1280px] flex-col px-4 sm:px-6 md:h-16 md:flex-row md:items-stretch md:gap-8">
          <NavLink
            to="/"
            className="group flex h-14 items-center gap-3 md:h-auto"
            aria-label="todoc 강원 건강지도 홈"
          >
            <span className="transition-transform duration-300 ease-[var(--ease-soft)] group-hover:-translate-y-px">
              <Logo />
            </span>
            <span aria-hidden className="h-4 w-px bg-line-strong" />
            <span className="text-[14px] font-semibold text-ink-2">강원 건강지도</span>
          </NavLink>
          <TopNav />
          <p className="ml-auto hidden items-center text-[12.5px] text-muted lg:flex">
            지역사회건강조사 2025 · 전국 229개 시군구
          </p>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="mx-auto max-w-[1280px] px-4 pb-16 outline-none sm:px-6">
        <Suspense fallback={<p className="py-20 text-center text-muted">불러오는 중…</p>}>
          {/* key가 바뀌면 새 페이지가 아래에서 살짝 떠오르며 나타난다 */}
          <div key={location.pathname} className="animate-page-in">
            <Routes location={location}>
              <Route path="/" element={<MapPage />} />
              <Route path="/compare" element={<ComparePage />} />
              <Route path="/clusters" element={<ClusterPage />} />
              <Route path="/sources" element={<SourcesPage />} />
            </Routes>
          </div>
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
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
