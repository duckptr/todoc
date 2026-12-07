import { useRef, useState } from 'react'
import GangwonMap, { type MapMode } from '../components/GangwonMap'
import RegionPanel from '../components/RegionPanel'
import { Card, CardHeader } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import Segmented from '../components/ui/Segmented'
import StatCard from '../components/ui/StatCard'
import InfoTip from '../components/ui/InfoTip'
import DivergingLegend from '../components/viz/DivergingLegend'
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
    <>
      <PageHeader
        eyebrow="강원특별자치도 18개 시군 · 예측 대비 건강부담"
        title={
          <>
            강원 18개 시군 중 <span className="text-worse">{worseCount}곳</span>은 {predictorText}으로 예측한 것보다 건강이
            나쁩니다
          </>
        }
        description={
          <>
            전국 {meta.n_regions}개 시군구의 흡연·비만·고혈압·당뇨 지표를 {predictorText}으로 예측하고, 실제 값과의 차이를
            지도에 칠했습니다. 빨간 지역일수록 {predictorText}만으로는 설명되지 않는 건강 문제가 있어 우선 검토가 필요한
            곳입니다.
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <StatCard
          label="예측보다 건강부담이 큰 시군"
          value={worseCount}
          unit={`/ ${gangwon.length}곳`}
          foot="건강부담지수의 회귀 잔차가 양수인 시군"
          accent="worse"
        />
        <StatCard
          label="예측 대비 차이가 가장 큰 시군"
          value={top.sigungu}
          foot={<span className="num">표준화 잔차 {fmtSigned(top.burden_resid_z)}</span>}
          accent="worse"
        />
        <StatCard
          label="예측보다 가장 양호한 시군"
          value={bottom.sigungu}
          foot={<span className="num">표준화 잔차 {fmtSigned(bottom.burden_resid_z)}</span>}
          accent="better"
        />
        <StatCard
          label={`‘${clusterName(weakest.id)}’ 유형 시군`}
          value={weakest.n_gangwon}
          unit={`/ ${gangwon.length}곳`}
          foot={`전국 ${weakest.n}개 시군구가 속한 유형 (K-means)`}
          accent="neutral"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-12 lg:gap-5">
        <Card className="lg:sticky lg:top-20 lg:col-span-7 lg:self-start" aria-labelledby="map-title">
          <CardHeader
            id="map-title"
            title="강원 시군 지도"
            description={
              mode === 'resid'
                ? '4개 지표를 합친 건강부담지수가 소득·고령화 수준으로 예측한 값보다 얼마나 높은지(표준편차 단위)'
                : `${LABEL[mode]} 연령표준화율 (전국 중앙값 기준 색상)`
            }
          />
          <div className="px-4 pt-4 sm:px-6">
            <Segmented
              label="지도 색상 기준"
              value={mode}
              onChange={setMode}
              items={[{ value: 'resid', label: '예측 대비 건강부담' }, ...INDICATORS.map((k) => ({ value: k, label: LABEL[k] }))]}
            />
          </div>
          <div className="px-2 pb-2 pt-2 sm:px-6">
            <GangwonMap mode={mode} selected={selected} onSelect={select} />
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line px-5 py-4 sm:px-6">
            <DivergingLegend {...legend} />
            <p className="text-[12px] text-muted">지역을 클릭하거나 Tab·Enter로 선택</p>
          </div>
        </Card>

        <Card ref={panelRef} className="scroll-mt-28 lg:col-span-5" as="aside" aria-label="선택한 시군 상세">
          <RegionPanel region={selected ? byName.get(selected) ?? null : null} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-12 lg:gap-5">
        <Card className="lg:col-span-7" aria-labelledby="rank-title">
          <CardHeader
            id="rank-title"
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
          <ol className="px-3 py-3 sm:px-4">
            {ranked.map((r, i) => {
              const v = Math.max(-3, Math.min(3, r.burden_resid_z))
              const width = (Math.abs(v) / 3) * 50
              const isSel = selected === r.sigungu
              return (
                <li key={r.sigungu}>
                  <button
                    className={
                      'group grid w-full grid-cols-[1.6em_4.6em_1fr_3.2em] items-center gap-3 rounded-lg px-2 py-[7px] text-left text-[13.5px] transition-[background-color,transform] duration-200 active:scale-[0.99] ' +
                      (isSel ? 'bg-accent-soft' : 'hover:bg-subtle')
                    }
                    aria-pressed={isSel}
                    onClick={() => select(r.sigungu)}
                  >
                    <span className="num text-[12px] text-muted">{i + 1}</span>
                    <span className={'font-medium transition-colors ' + (isSel ? 'text-accent' : 'text-ink group-hover:text-accent')}>{r.sigungu}</span>
                    <span className="relative h-3" aria-hidden>
                      <span className="absolute inset-y-[-3px] left-1/2 w-px bg-line-strong" />
                      <span
                        className="absolute inset-y-0 animate-grow-x rounded-[3px] transition-[filter,transform] duration-200 group-hover:scale-y-[1.25] group-hover:brightness-95"
                        style={{
                          left: v >= 0 ? '50%' : `${50 - width}%`,
                          width: `${width}%`,
                          background: residColor(r.burden_resid_z),
                          transformOrigin: v >= 0 ? 'left center' : 'right center',
                          animationDelay: `${i * 25}ms`,
                        }}
                      />
                    </span>
                    <span className="num text-right font-semibold text-ink">{fmtSigned(r.burden_resid_z)}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </Card>

        <Card className="self-start lg:col-span-5" aria-labelledby="avg-title">
          <CardHeader
            id="avg-title"
            title="강원 평균과 전국 평균"
            description={`시군구별 값의 단순평균 (강원 ${gangwon.length}개, 전국 ${meta.n_regions}개 시군구)`}
          />
          <div className="overflow-x-auto px-5 pb-4 pt-2 sm:px-6">
            <table className="w-full text-[13.5px]">
              <thead>
                <tr className="border-b border-line text-left text-[12px] text-muted">
                  <th className="py-2 font-medium">지표</th>
                  <th className="py-2 text-right font-medium">강원</th>
                  <th className="py-2 text-right font-medium">전국</th>
                  <th className="py-2 text-right font-medium">차이</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {COMPARE_ROWS.map((k) => {
                  const g = meta.gangwon[k]
                  const n = meta.national[k].mean
                  const isMoney = k === 'income'
                  const diff = g - n
                  return (
                    <tr key={k} className="transition-colors duration-150 hover:bg-subtle/70">
                      <td className="py-2.5 text-ink-2">{LABEL[k]}</td>
                      <td className="num py-2.5 text-right font-semibold text-ink">{isMoney ? fmtMoney(g) : `${fmt1(g)}%`}</td>
                      <td className="num py-2.5 text-right text-ink-2">{isMoney ? fmtMoney(n) : `${fmt1(n)}%`}</td>
                      <td className="num py-2.5 text-right text-ink-2">
                        {isMoney ? `${diff > 0 ? '+' : ''}${Math.round(diff).toLocaleString('ko-KR')}` : `${fmtSigned(diff)}%p`}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </>
  )
}
