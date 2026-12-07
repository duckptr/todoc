import { lazy, Suspense, useEffect, useState } from 'react'
import { HashRouter, NavLink, Route, Routes, useLocation } from 'react-router'
import * as Tooltip from '@radix-ui/react-tooltip'
import { ChartNoAxesCombined, ChartScatter, ChevronRight, Database, Layers3, MapPinned, PanelLeftClose, PanelLeftOpen, ShieldCheck, type LucideIcon } from 'lucide-react'
import Logo from './components/Logo'
import MapPage from './pages/MapPage'
import { gangwon, meta } from './data'

// 첫 화면(지도) 외 페이지는 지연 로딩
const ComparePage = lazy(() => import('./pages/ComparePage'))
const ClusterPage = lazy(() => import('./pages/ClusterPage'))
const AnalysisPage = lazy(() => import('./pages/AnalysisPage'))
const SourcesPage = lazy(() => import('./pages/SourcesPage'))

type NavItem = { to: string; label: string; desc: string; icon: LucideIcon; end?: boolean }
const NAV: NavItem[] = [
  { to: '/', label: '강원 지도', desc: '예측 대비 건강부담', icon: MapPinned, end: true },
  { to: '/compare', label: '전국 비교', desc: '소득과 건강지표', icon: ChartScatter },
  { to: '/clusters', label: '지역 유형', desc: 'K-means 군집', icon: Layers3 },
  { to: '/analysis', label: '분석 상세', desc: '모형 진단과 공간 분석', icon: ChartNoAxesCombined },
  { to: '/sources', label: '데이터 출처', desc: '방법과 한계', icon: Database },
]

/** 데스크톱 사이드바 */
function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside
      className={
        'relative z-40 hidden shrink-0 border-r border-line bg-white/80 backdrop-blur-xl transition-[width] duration-300 ease-[var(--ease-soft)] lg:block ' +
        (collapsed ? 'w-[76px]' : 'w-[248px]')
      }
    >
      <div className="sticky top-0 flex h-screen flex-col">
      <div className={'flex h-16 items-center ' + (collapsed ? 'justify-center px-2' : 'justify-between pl-5 pr-3')}>
        <NavLink to="/" aria-label="todoc 강원 건강지도 홈" className={collapsed ? 'hidden' : ''}>
          <Logo />
        </NavLink>
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
          aria-expanded={!collapsed}
          title={collapsed ? '사이드바 펼치기' : '사이드바 접기'}
          className="flex size-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-subtle hover:text-ink active:scale-95"
        >
          {collapsed ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
        </button>
      </div>

      <nav aria-label="주요 메뉴" className={'mt-2 flex-1 ' + (collapsed ? 'px-3' : 'px-3')}>
        <p className={'px-3 pb-2 text-[11px] font-semibold tracking-[0.08em] text-muted uppercase ' + (collapsed ? 'sr-only' : '')}>분석 대시보드</p>
        <ul className="space-y-1">
          {NAV.map(({ to, label, desc, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  (collapsed ? 'justify-center ' : '') +
                  'group relative flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-all duration-200 active:scale-[0.98] ' +
                  (isActive
                    ? 'bg-gradient-to-r from-brand-50 to-white text-brand-800 shadow-[0_0_0_1px_rgb(16_185_129/0.18),0_4px_12px_-6px_rgb(4_120_87/0.35)]'
                    : 'text-ink-2 hover:bg-subtle hover:text-ink')
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={
                        'icon-tile size-9 transition-colors duration-200 ' +
                        (isActive ? 'bg-brand-600 text-white' : 'bg-white text-muted ring-1 ring-line group-hover:text-brand-700')
                      }
                    >
                      <Icon size={18} strokeWidth={2} aria-hidden />
                    </span>
                    <span className={collapsed ? 'sr-only' : 'min-w-0 flex-1'}>
                      <span className="block text-[14px] font-semibold leading-tight">{label}</span>
                      <span className={'block text-[11.5px] ' + (isActive ? 'text-brand-700/80' : 'text-muted')}>{desc}</span>
                    </span>
                    <ChevronRight
                      size={16}
                      aria-hidden
                      className={
                        (collapsed ? 'hidden ' : '') +
                        'transition-all duration-200 ' +
                        (isActive ? 'text-brand-600' : 'translate-x-[-4px] text-transparent group-hover:translate-x-0 group-hover:text-muted')
                      }
                    />
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className={'p-4 ' + (collapsed ? 'hidden' : '')}>
        <div className="hero rounded-2xl p-4">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.06em] text-brand-200 uppercase">
            <Database size={13} aria-hidden /> 데이터셋
          </p>
          <p className="mt-2 text-[14px] font-semibold leading-snug">지역사회건강조사 2025</p>
          <dl className="num mt-3 grid grid-cols-2 gap-2 text-[11.5px]">
            <div className="rounded-lg bg-white/10 px-2.5 py-2">
              <dt className="text-brand-100/80">전국</dt>
              <dd className="whitespace-nowrap text-[15px] font-bold">{meta.n_regions}<span className="ml-0.5 text-[11px] font-semibold text-brand-100/80">시군구</span></dd>
            </div>
            <div className="rounded-lg bg-white/10 px-2.5 py-2">
              <dt className="text-brand-100/80">강원</dt>
              <dd className="whitespace-nowrap text-[15px] font-bold">{gangwon.length}<span className="ml-0.5 text-[11px] font-semibold text-brand-100/80">시군</span></dd>
            </div>
          </dl>
        </div>
        <p className="mt-3 px-1 text-[11px] leading-relaxed text-muted">
          지역 단위 상관 분석 결과이며 인과관계나 개인의 건강 상태를 뜻하지 않습니다.
        </p>
      </div>
      </div>
    </aside>
  )
}

/** 상단 바: 위치(브레드크럼)와 기준 정보. 모바일에서는 탭 내비게이션 포함 */
function TopBar({ scrolled }: { scrolled: boolean }) {
  const { pathname } = useLocation()
  const current = NAV.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to))) ?? NAV[0]
  return (
    <header
      className={
        'sticky top-0 z-30 border-b bg-white/75 backdrop-blur-xl transition-[box-shadow,border-color] duration-300 ' +
        (scrolled ? 'border-line shadow-[0_10px_30px_-18px_rgb(11_31_26/0.35)]' : 'border-transparent')
      }
    >
      <div className="flex h-16 items-center gap-4 px-4 sm:px-6 lg:px-8">
        <NavLink to="/" className="lg:hidden" aria-label="todoc 강원 건강지도 홈">
          <Logo compact />
        </NavLink>
        <p className="hidden items-center gap-1.5 text-[13px] text-muted lg:flex" aria-label="현재 위치">
          <span>대시보드</span>
          <ChevronRight size={14} aria-hidden />
          <span className="font-semibold text-ink">{current.label}</span>
        </p>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-medium text-ink-2 sm:inline-flex">
            <span className="size-1.5 rounded-full bg-brand-500" aria-hidden />
            2025 · 연령표준화율
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5 text-[12px] font-semibold text-brand-800 ring-1 ring-brand-200">
            <ShieldCheck size={14} aria-hidden />
            <span className="hidden sm:inline">분석 결과</span> 재현 검증
          </span>
        </div>
      </div>
      {/* 모바일 탭 */}
      <nav aria-label="주요 메뉴" className="overflow-x-auto px-3 pb-2 lg:hidden">
        <ul className="flex gap-1.5">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <li key={to} className="shrink-0">
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  'flex items-center gap-1.5 rounded-full px-2.5 py-2 text-[12px] sm:px-3.5 sm:text-[13px] font-semibold transition-colors active:scale-[0.97] ' +
                  (isActive ? 'bg-brand-600 text-white shadow-[0_6px_14px_-6px_rgb(4_120_87/0.7)]' : 'bg-white text-ink-2 ring-1 ring-line')
                }
              >
                <Icon size={15} aria-hidden className="hidden sm:block" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}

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

function useSidebar() {
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('todoc.sidebar') === 'collapsed')
  const toggle = () =>
    setCollapsed((c) => {
      localStorage.setItem('todoc.sidebar', c ? 'open' : 'collapsed')
      return !c
    })
  return { collapsed, toggle }
}

function Shell() {
  const location = useLocation()
  const scrolled = useScrolled()
  const sidebar = useSidebar()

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
      <div className="lg:flex">
      <Sidebar collapsed={sidebar.collapsed} onToggle={sidebar.toggle} />
      <div className="min-w-0 flex-1">
        <TopBar scrolled={scrolled} />
        <main id="main" tabIndex={-1} className="mx-auto max-w-[1440px] px-4 pb-16 outline-none sm:px-6 lg:px-8">
          <Suspense fallback={<p className="py-20 text-center text-muted">불러오는 중…</p>}>
            {/* key가 바뀌면 새 페이지가 아래에서 살짝 떠오르며 나타난다 */}
            <div key={location.pathname} className="animate-page-in">
              <Routes location={location}>
                <Route path="/" element={<MapPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/clusters" element={<ClusterPage />} />
                <Route path="/analysis" element={<AnalysisPage key={location.search} />} />
                <Route path="/sources" element={<SourcesPage />} />
              </Routes>
            </div>
          </Suspense>
        </main>
        <footer className="border-t border-line">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-1.5 px-4 py-6 text-[12px] leading-relaxed text-muted sm:px-6 md:flex-row md:justify-between lg:px-8">
            <p>
              자료: 질병관리청 지역사회건강조사(2025), 국세청 근로소득 연말정산(2024년 귀속), 행정안전부 주민등록연앙인구(2025)
            </p>
            <p>© todoc · 지역 단위 상관 분석 결과입니다</p>
          </div>
        </footer>
      </div>
      </div>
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
