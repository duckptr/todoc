import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as Tabs from '@radix-ui/react-tabs'
import { ArrowDownRight, ArrowUpRight, ListOrdered, MapPinned, Scale, Stethoscope, TableProperties, Users, Wallet } from 'lucide-react'
import MapStage from '../components/map/MapStage'
import { legendFor, type MapMode } from '../components/map/colors'
import RegionDrawer from '../components/RegionPanel'
import { Card, CardHeader } from '../components/ui/Card'
import Segmented from '../components/ui/Segmented'
import StatCard from '../components/ui/StatCard'
import InfoTip from '../components/ui/InfoTip'
import DivergingLegend from '../components/viz/DivergingLegend'
import ProgressRing from '../components/viz/ProgressRing'
import { INDICATORS, LABEL, byName, clusterName, clusters, gangwon, meta, type Indicator } from '../data'
import { fmt1, fmtMoney, fmtSigned, residColor } from '../scales'
import useDocumentTitle from '../lib/useDocumentTitle'

const COMPARE_ROWS = [...INDICATORS, 'income', 'aged_ratio'] as const

function useIsDesktop() {
  const q = '(min-width: 1024px)'
  const [v, setV] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const m = window.matchMedia(q)
    const on = () => setV(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return v
}

const tabTrigger =
  'group relative inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-[13.5px] font-semibold text-muted transition-[color,background-color,box-shadow] duration-200 hover:bg-white/70 hover:text-ink active:scale-[0.98] data-[state=active]:bg-white data-[state=active]:text-brand-800 data-[state=active]:shadow-[0_1px_2px_rgb(11_31_26/0.08),0_0_0_1px_rgb(16_185_129/0.25),0_6px_14px_-8px_rgb(4_120_87/0.4)]'

// 모바일 상단 고정 헤더(로고 + 페이지 이동) 높이 + 여백
const MOBILE_HEADER = 116

export default function MapPage() {
  useDocumentTitle('강원 지도')
  const [mode, setMode] = useState<MapMode>('resid')
  const [selected, setSelected] = useState<string | null>(null)
  const [tab, setTab] = useState('map')
  const isDesktop = useIsDesktop()
  const close = useCallback(() => setSelected(null), [])
  const mapCard = useRef<HTMLElement>(null)
  const mapBox = useRef<HTMLDivElement>(null)
  // 좁은 화면: Bottom Sheet가 아래를 덮으므로 지도를 화면 위쪽으로 올린다
  const selectOnMap = (name: string) => {
    setSelected(name)
    if (!window.matchMedia('(min-width: 1024px)').matches) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      mapBox.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    }
  }

  const worseCount = gangwon.filter((r) => r.burden_resid_z > 0).length
  const ranked = [...gangwon].sort((a, b) => b.burden_resid_z - a.burden_resid_z)
  const top = ranked[0]
  const bottom = ranked[ranked.length - 1]
  const predictorText = meta.has_aged_ratio ? '소득과 고령화 수준' : '소득 수준'
  const weakest = clusters.profiles.reduce((a, b) => (b.burden > a.burden ? b : a))
  const incomeDiff = meta.gangwon.income - meta.national.income.mean

  // 보건 프로그램(분석 산출물)을 지표별로 묶어 해당 시군을 나열
  const programGroups = useMemo(() => {
    const g = new Map<Indicator, { title: string; desc: string; regions: { name: string; reason: string }[] }>()
    for (const r of ranked) {
      for (const p of r.programs ?? []) {
        const cur = g.get(p.indicator) ?? { title: p.title, desc: p.desc, regions: [] }
        cur.regions.push({ name: r.sigungu, reason: p.reason })
        g.set(p.indicator, cur)
      }
    }
    return INDICATORS.filter((k) => g.has(k)).map((k) => ({ indicator: k, ...g.get(k)! }))
  }, [ranked])

  const modeItems = [{ value: 'resid' as MapMode, label: '예측 대비 건강부담' }, ...INDICATORS.map((k) => ({ value: k as MapMode, label: LABEL[k] }))]
  // Drawer(데스크톱 오른쪽 400px) 또는 Bottom Sheet(모바일 화면 58%)가 가리는 지도 영역
  const occlude = !selected
    ? undefined
    : isDesktop
      ? { right: 400 }
      : { bottom: Math.max(0, Math.round(MOBILE_HEADER + (mapBox.current?.offsetHeight ?? 440) - window.innerHeight * 0.42)) }

  return (
    <div className="pt-5 sm:pt-6">
      {/* ── 요약: 낮은 배너 + KPI 한 줄 ───────────────────────── */}
      <section aria-label="요약" className="stagger grid gap-3 2xl:grid-cols-[minmax(0,1.1fr)_minmax(0,2fr)]">
        <div className="hero flex items-center gap-4 rounded-2xl px-5 py-3.5 sm:px-6">
          <div className="hidden shrink-0 sm:block">
            <ProgressRing value={worseCount} total={gangwon.length} size={64} />
          </div>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-brand-200">
              <MapPinned size={13} aria-hidden /> 강원특별자치도 18개 시군 · 예측 대비 건강부담
            </p>
            <h1 className="mt-1 text-[19px] font-extrabold leading-snug tracking-[-0.02em] sm:text-[21px]">
              강원 18개 시군 중 <span className="text-brand-200">{worseCount}곳</span>은 {predictorText}으로 예측한 것보다 건강이
              나쁩니다
            </h1>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard compact icon={ArrowUpRight} accent="worse" label="예측 대비 가장 나쁜 시군" value={top.sigungu} chip={fmtSigned(top.burden_resid_z)} />
          <StatCard compact icon={ArrowDownRight} accent="better" label="예측보다 가장 양호" value={bottom.sigungu} chip={fmtSigned(bottom.burden_resid_z)} />
          <StatCard
            compact
            icon={Users}
            accent="brand"
            label={`‘${clusterName(weakest.id)}’ 유형`}
            value={weakest.n_gangwon}
            unit={`/ ${gangwon.length}곳`}
          />
          <StatCard
            compact
            icon={Wallet}
            accent="neutral"
            label="강원 평균 총급여 (전국 대비)"
            value={Math.round(meta.gangwon.income).toLocaleString('ko-KR')}
            unit="만원"
            chip={`${incomeDiff > 0 ? '+' : ''}${Math.round(incomeDiff).toLocaleString('ko-KR')}`}
          />
        </div>
      </section>

      {/* ── 탭 ───────────────────────── */}
      <Tabs.Root value={tab} onValueChange={setTab} className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs.List aria-label="강원 지도 보기" className="flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-subtle p-1 ring-1 ring-line/70">
            <Tabs.Trigger value="map" className={tabTrigger}>
              <MapPinned size={16} aria-hidden /> 지역 지도
            </Tabs.Trigger>
            <Tabs.Trigger value="rank" className={tabTrigger}>
              <ListOrdered size={16} aria-hidden /> 건강부담 순위
            </Tabs.Trigger>
            <Tabs.Trigger value="avg" className={tabTrigger}>
              <TableProperties size={16} aria-hidden /> 전국 평균 비교
            </Tabs.Trigger>
            <Tabs.Trigger value="programs" className={tabTrigger}>
              <Stethoscope size={16} aria-hidden /> 보건 프로그램
            </Tabs.Trigger>
          </Tabs.List>
          <p className="hidden items-center gap-1.5 text-[12px] text-muted xl:flex">
            <Scale size={13} aria-hidden /> 지역 단위 상관 분석 · 원인이나 개인의 건강 상태를 뜻하지 않습니다
          </p>
        </div>

        {/* 지도 */}
        <Tabs.Content value="map" className="mt-3 outline-none">
          <Card ref={mapCard} hover="none" className="scroll-mt-[200px] overflow-hidden lg:scroll-mt-24" aria-labelledby="map-title">
            <h2 id="map-title" className="sr-only">
              강원 시군 지도
            </h2>
            {/* 좁은 화면: 지표 선택을 지도 위쪽에 */}
            <div className="border-b border-line px-3 py-2.5 sm:hidden">
              <Segmented label="지도 색상 기준" value={mode} onChange={setMode} items={modeItems} />
            </div>
            <div ref={mapBox} className="relative h-[440px] scroll-mt-[116px] sm:h-[560px] lg:h-[calc(100dvh-362px)] lg:min-h-[480px] 2xl:h-[calc(100dvh-280px)]">
              <MapStage mode={mode} selected={selected} onSelect={selectOnMap} occlude={occlude} />
              {/* 플로팅 지표 선택 (넓은 화면) */}
              <div className="glass absolute left-3 top-3 z-10 hidden max-w-[calc(100%-150px)] rounded-2xl p-1.5 sm:block">
                <Segmented label="지도 색상 기준" value={mode} onChange={setMode} items={modeItems} />
                <p className="px-2 pb-0.5 pt-1.5 text-[11.5px] text-muted">
                  {mode === 'resid'
                    ? '건강부담지수가 소득·고령화 수준으로 예측한 값보다 얼마나 높은지 (표준편차)'
                    : `${LABEL[mode]} 연령표준화율 · 전국 중앙값 기준 색`}
                </p>
              </div>
              <div className="glass pointer-events-none absolute bottom-3 left-3 z-10 w-[min(300px,calc(100%-24px))] rounded-xl px-4 py-3">
                <DivergingLegend {...legendFor(mode)} />
              </div>
            </div>
          </Card>
        </Tabs.Content>

        {/* 순위 */}
        <Tabs.Content value="rank" className={'mt-3 outline-none transition-[padding] duration-300 ' + (selected && isDesktop ? 'lg:pr-[408px]' : '')}>
          <Card hover="none" aria-labelledby="rank-title">
            <CardHeader
              id="rank-title"
              icon={ListOrdered}
              title={
                <span className="inline-flex items-center gap-1.5">
                  예측 대비 건강부담 순위
                  <InfoTip label="예측 대비 건강부담">
                    4개 지표를 합친 건강부담지수의 회귀 잔차를 표준편차 단위로 나타낸 값입니다. 0보다 크면 {predictorText}에
                    비해 건강지표가 나쁩니다. 원인을 뜻하지는 않습니다.
                  </InfoTip>
                </span>
              }
              description={`막대가 오른쪽으로 길수록 ${predictorText}에 비해 건강지표가 나쁩니다. 시군을 누르면 상세가 열립니다.`}
            />
            <ol className="grid gap-x-8 px-3 py-3 sm:px-4 xl:grid-flow-col xl:grid-cols-2 xl:grid-rows-9">
              {ranked.map((r, i) => {
                const v = Math.max(-3, Math.min(3, r.burden_resid_z))
                const width = (Math.abs(v) / 3) * 50
                const isSel = selected === r.sigungu
                return (
                  <li key={r.sigungu}>
                    <button
                      className={
                        'group grid w-full grid-cols-[1.6em_4.6em_1fr_3.2em] items-center gap-3 rounded-xl px-2 py-[7px] text-left text-[13.5px] transition-[background-color,transform,box-shadow] duration-200 active:scale-[0.99] ' +
                        (isSel ? 'bg-brand-50 shadow-[0_0_0_1px_rgb(16_185_129/0.3)]' : 'hover:bg-subtle')
                      }
                      aria-pressed={isSel}
                      onClick={() => setSelected(r.sigungu)}
                    >
                      <span
                        className={
                          'num flex size-6 items-center justify-center rounded-md text-[11.5px] font-semibold ' +
                          (i < 3 ? 'bg-ink text-white' : 'bg-subtle text-muted')
                        }
                      >
                        {i + 1}
                      </span>
                      <span className={'font-semibold transition-colors ' + (isSel ? 'text-brand-800' : 'text-ink group-hover:text-brand-700')}>
                        {r.sigungu}
                      </span>
                      <span className="relative h-3.5" aria-hidden>
                        <span className="absolute inset-y-[-4px] left-1/2 w-px bg-line-strong" />
                        <span
                          className="absolute inset-y-0 animate-grow-x rounded-[4px] transition-[filter,transform] duration-200 group-hover:scale-y-[1.2] group-hover:brightness-95"
                          style={{
                            left: v >= 0 ? '50%' : `${50 - width}%`,
                            width: `${width}%`,
                            background: residColor(r.burden_resid_z),
                            transformOrigin: v >= 0 ? 'left center' : 'right center',
                            animationDelay: `${i * 25}ms`,
                          }}
                        />
                      </span>
                      <span className="num text-right font-bold text-ink">{fmtSigned(r.burden_resid_z)}</span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </Card>
        </Tabs.Content>

        {/* 전국 평균 비교 */}
        <Tabs.Content value="avg" className={'mt-3 outline-none transition-[padding] duration-300 ' + (selected && isDesktop ? 'lg:pr-[408px]' : '')}>
          <Card hover="none" aria-labelledby="avg-title">
            <CardHeader
              id="avg-title"
              icon={TableProperties}
              title="강원 평균과 전국 평균"
              description={`시군구별 값의 단순평균 (강원 ${gangwon.length}개, 전국 ${meta.n_regions}개 시군구)`}
            />
            <div className="overflow-x-auto px-3 pb-3 pt-2 sm:px-4">
              <table className="w-full text-[13.5px]">
                <thead>
                  <tr className="text-left text-[11.5px] font-semibold text-muted">
                    <th className="px-3 py-2 font-semibold">지표</th>
                    <th className="px-3 py-2 text-right font-semibold">강원</th>
                    <th className="px-3 py-2 text-right font-semibold">전국</th>
                    <th className="px-3 py-2 text-right font-semibold">차이</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARE_ROWS.map((k) => {
                    const g = meta.gangwon[k]
                    const n = meta.national[k].mean
                    const isMoney = k === 'income'
                    const diff = g - n
                    return (
                      <tr key={k} className="border-t border-line transition-colors duration-150 hover:bg-subtle/70">
                        <td className="px-3 py-3 text-ink-2">{LABEL[k]}</td>
                        <td className="num px-3 py-3 text-right font-bold text-ink">{isMoney ? fmtMoney(g) : `${fmt1(g)}%`}</td>
                        <td className="num px-3 py-3 text-right text-ink-2">{isMoney ? fmtMoney(n) : `${fmt1(n)}%`}</td>
                        <td className="num px-3 py-3 text-right">
                          <span className="rounded-md bg-subtle px-1.5 py-0.5 text-[12.5px] font-semibold text-ink-2">
                            {isMoney ? `${diff > 0 ? '+' : ''}${Math.round(diff).toLocaleString('ko-KR')}` : `${fmtSigned(diff)}%p`}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </Tabs.Content>

        {/* 보건 프로그램 */}
        <Tabs.Content value="programs" className={'mt-3 outline-none transition-[padding] duration-300 ' + (selected && isDesktop ? 'lg:pr-[408px]' : '')}>
          <div className="grid gap-3 md:grid-cols-2">
            {programGroups.map((g) => (
              <Card as="article" hover="lift" key={g.indicator} className="flex flex-col p-5" aria-label={g.title}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="icon-tile size-9 shrink-0 bg-worse-soft text-worse ring-1 ring-red-100">
                      <Stethoscope size={17} aria-hidden />
                    </span>
                    <div>
                      <h2 className="text-[15px] font-bold text-ink">{g.title}</h2>
                      <p className="text-[12px] font-semibold text-worse">{LABEL[g.indicator]}</p>
                    </div>
                  </div>
                  <span className="num shrink-0 rounded-full bg-subtle px-2.5 py-1 text-[12px] font-bold text-ink-2">{g.regions.length}개 시군</span>
                </div>
                <p className="mt-3 text-[13px] leading-relaxed text-muted">{g.desc}</p>
                <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="해당 시군">
                  {g.regions.map((r) => (
                    <li key={r.name}>
                      <button
                        type="button"
                        title={r.reason}
                        onClick={() => setSelected(r.name)}
                        className="rounded-full bg-white px-2.5 py-1 text-[12px] font-semibold text-ink-2 ring-1 ring-line transition-colors hover:bg-brand-50 hover:text-brand-800 hover:ring-brand-200 active:scale-95"
                      >
                        {r.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-muted">
            지표가 전국 상위 25%이거나 예측보다 1 표준편차 이상 높은 시군에 제시하는 검토 후보이며, 의료적 권고가 아닙니다.
          </p>
        </Tabs.Content>
      </Tabs.Root>

      <RegionDrawer region={selected ? byName.get(selected) ?? null : null} onClose={close} />
    </div>
  )
}
