import { useRef, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, ListOrdered, MapPinned, MousePointerClick, Scale, TableProperties, Users, Wallet } from 'lucide-react'
import GangwonMap, { type MapMode } from '../components/GangwonMap'
import RegionPanel from '../components/RegionPanel'
import { Card, CardHeader } from '../components/ui/Card'
import Segmented from '../components/ui/Segmented'
import StatCard from '../components/ui/StatCard'
import InfoTip from '../components/ui/InfoTip'
import DivergingLegend from '../components/viz/DivergingLegend'
import ProgressRing from '../components/viz/ProgressRing'
import { INDICATORS, LABEL, byName, clusterName, clusters, gangwon, meta } from '../data'
import { RESID_DOMAIN, fmt1, fmtMoney, fmtSigned, residColor, valueDomain } from '../scales'
import useDocumentTitle from '../lib/useDocumentTitle'

const COMPARE_ROWS = [...INDICATORS, 'income', 'aged_ratio'] as const

export default function MapPage() {
  useDocumentTitle('강원 지도')
  const [mode, setMode] = useState<MapMode>('resid')
  const [selected, setSelected] = useState<string | null>(null)
  const panelRef = useRef<HTMLElement>(null)

  // 좁은 화면에서는 상세 패널이 지도 아래에 있으므로, 선택하면 패널로 부드럽게 이동
  const select = (name: string) => {
    setSelected(name)
    if (window.matchMedia('(max-width: 1023px)').matches) {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }))
    }
  }

  const worseCount = gangwon.filter((r) => r.burden_resid_z > 0).length
  const ranked = [...gangwon].sort((a, b) => b.burden_resid_z - a.burden_resid_z)
  const top = ranked[0]
  const bottom = ranked[ranked.length - 1]
  const predictorText = meta.has_aged_ratio ? '소득과 고령화 수준' : '소득 수준'
  const weakest = clusters.profiles.reduce((a, b) => (b.burden > a.burden ? b : a))
  const incomeDiff = meta.gangwon.income - meta.national.income.mean

  const legend =
    mode === 'resid'
      ? {
          ticks: [`−${RESID_DOMAIN}`, '0', `+${RESID_DOMAIN}`] as [string, string, string],
          left: '예측보다 좋음',
          right: '예측보다 나쁨',
          unit: '(표준편차)',
        }
      : {
          ticks: valueDomain(mode).map((v) => `${fmt1(v)}%`) as [string, string, string],
          left: '전국 대비 낮음',
          right: '전국 대비 높음',
          unit: '전국 중앙값',
        }

  return (
    <div className="pt-6 sm:pt-8">
      {/* ── 1행: 히어로 + KPI (bento) ───────────────────────── */}
      <section aria-label="요약" className="stagger grid gap-4 xl:grid-cols-12">
        <div className="hero rounded-[var(--radius-card)] p-6 sm:p-8 xl:col-span-7">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-[560px]">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[12px] font-semibold text-brand-100 ring-1 ring-white/15">
                <MapPinned size={14} aria-hidden />
                강원특별자치도 18개 시군 · 예측 대비 건강부담
              </p>
              <h1 className="mt-4 text-[26px] font-extrabold leading-[1.25] tracking-[-0.03em] sm:text-[32px]">
                강원 18개 시군 중 <span className="text-brand-200">{worseCount}곳</span>은 {predictorText}으로 예측한 것보다
                건강이 나쁩니다
              </h1>
              <p className="mt-3 text-[14px] leading-relaxed text-brand-50/80">
                전국 {meta.n_regions}개 시군구의 흡연·비만·고혈압·당뇨 지표를 {predictorText}으로 예측하고 실제 값과의 차이를
                지도에 칠했습니다. 빨간 지역일수록 {predictorText}만으로는 설명되지 않는 건강 문제가 있어 우선 검토가 필요한
                곳입니다.
              </p>
            </div>
            <div className="shrink-0 self-center rounded-full bg-white/5 p-3 ring-1 ring-white/10">
              <ProgressRing value={worseCount} total={gangwon.length} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 xl:col-span-5">
          <StatCard
            icon={ArrowUpRight}
            accent="worse"
            label="예측 대비 차이가 가장 큰 시군"
            value={top.sigungu}
            chip={fmtSigned(top.burden_resid_z)}
            foot="표준화 잔차 (건강부담지수)"
          />
          <StatCard
            icon={ArrowDownRight}
            accent="better"
            label="예측보다 가장 양호한 시군"
            value={bottom.sigungu}
            chip={fmtSigned(bottom.burden_resid_z)}
            foot="표준화 잔차 (건강부담지수)"
          />
          <StatCard
            icon={Users}
            accent="brand"
            label={`‘${clusterName(weakest.id)}’ 유형 시군`}
            value={weakest.n_gangwon}
            unit={`/ ${gangwon.length}곳`}
            foot={`전국 ${weakest.n}개 시군구가 속한 유형 (K-means)`}
          />
          <StatCard
            icon={Wallet}
            accent="neutral"
            label="강원 평균 1인당 총급여"
            value={Math.round(meta.gangwon.income).toLocaleString('ko-KR')}
            unit="만원"
            chip={`${incomeDiff > 0 ? '+' : ''}${Math.round(incomeDiff).toLocaleString('ko-KR')}`}
            foot="전국 시군구 평균 대비 (만원)"
          />
        </div>
      </section>

      {/* ── 2행: 지도(핵심) + 상세 패널 ───────────────────────── */}
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Card className="overflow-hidden lg:sticky lg:top-20 lg:col-span-8 lg:self-start" aria-labelledby="map-title">
          <CardHeader
            id="map-title"
            icon={MapPinned}
            title="강원 시군 지도"
            description={
              mode === 'resid'
                ? '4개 지표를 합친 건강부담지수가 소득·고령화 수준으로 예측한 값보다 얼마나 높은지(표준편차 단위)'
                : `${LABEL[mode]} 연령표준화율 (전국 중앙값 기준 색상)`
            }
          />
          <div className="border-b border-line px-4 py-3 sm:px-6">
            <Segmented
              label="지도 색상 기준"
              value={mode}
              onChange={setMode}
              items={[{ value: 'resid', label: '예측 대비 건강부담' }, ...INDICATORS.map((k) => ({ value: k, label: LABEL[k] }))]}
            />
          </div>
          <div className="canvas-dots relative px-2 pb-3 pt-3 sm:px-8 sm:pb-6">
            <GangwonMap mode={mode} selected={selected} onSelect={select} />
            {/* 떠 있는 범례 (넓은 화면) */}
            <div className="glass pointer-events-none absolute bottom-5 left-5 hidden w-[300px] rounded-xl px-4 py-3 sm:block">
              <DivergingLegend {...legend} />
            </div>
            <p className="glass pointer-events-none absolute right-5 top-4 hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-ink-2 sm:inline-flex">
              <MousePointerClick size={14} aria-hidden className="text-brand-700" />
              클릭하거나 Tab·Enter로 선택
            </p>
          </div>
          <div className="border-t border-line px-5 py-4 sm:hidden">
            <DivergingLegend {...legend} />
          </div>
        </Card>

        <Card ref={panelRef} hover="none" className="scroll-mt-32 overflow-hidden lg:col-span-4" as="aside" aria-label="선택한 시군 상세">
          <RegionPanel region={selected ? byName.get(selected) ?? null : null} />
        </Card>
      </div>

      {/* ── 3행: 순위 + 평균 비교 ───────────────────────── */}
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7" aria-labelledby="rank-title">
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
            description={`막대가 오른쪽으로 길수록 ${predictorText}에 비해 건강지표가 나쁩니다.`}
          />
          <div className="grid grid-cols-[1.6em_4.6em_1fr_3.2em] gap-3 px-5 pt-3 text-[11px] font-semibold text-muted sm:px-6" aria-hidden>
            <span>#</span>
            <span>시군</span>
            <span className="flex justify-between">
              <span>← 예측보다 좋음</span>
              <span>예측보다 나쁨 →</span>
            </span>
            <span className="text-right">SD</span>
          </div>
          <ol className="px-3 pb-3 pt-1 sm:px-4">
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
                    onClick={() => select(r.sigungu)}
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

        <div className="flex flex-col gap-4 lg:col-span-5">
          <Card aria-labelledby="avg-title">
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
                    <th className="px-2 py-2 font-semibold">지표</th>
                    <th className="px-2 py-2 text-right font-semibold">강원</th>
                    <th className="px-2 py-2 text-right font-semibold">전국</th>
                    <th className="px-2 py-2 text-right font-semibold">차이</th>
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
                        <td className="px-2 py-2.5 text-ink-2">{LABEL[k]}</td>
                        <td className="num px-2 py-2.5 text-right font-bold text-ink">{isMoney ? fmtMoney(g) : `${fmt1(g)}%`}</td>
                        <td className="num px-2 py-2.5 text-right text-ink-2">{isMoney ? fmtMoney(n) : `${fmt1(n)}%`}</td>
                        <td className="num px-2 py-2.5 text-right">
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

          <Card as="div" hover="none" className="border-brand-100 bg-brand-50/40 px-5 py-4">
            <p className="flex items-start gap-3 text-[13px] leading-relaxed text-ink-2">
              <span className="icon-tile size-8 shrink-0 bg-white text-brand-700 ring-1 ring-brand-100">
                <Scale size={16} aria-hidden />
              </span>
              <span>
                지역 단위 상관 분석입니다. 예측보다 나쁘다는 것은 {predictorText}로 설명되지 않는 차이가 있다는 뜻이며, 원인이나
                개인의 건강 상태를 뜻하지 않습니다.
              </span>
            </p>
          </Card>
        </div>
      </div>
    </div>
  )
}
