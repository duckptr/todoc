import { useState, type PointerEvent } from 'react'
import { scaleLinear, scaleLog } from 'd3-scale'
import { INDICATORS, LABEL, regions, regression, correlation, meta, type Indicator, type Region } from '../data'
import { CONTEXT, GANGWON, fmt1, fmt2, fmtMoney } from '../scales'
import { Card, CardHeader } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import Segmented from '../components/ui/Segmented'
import InfoTip from '../components/ui/InfoTip'
import useDocumentTitle from '../lib/useDocumentTitle'
import { ChartScatter, Sigma, Calculator } from 'lucide-react'

const W = 1120
const H = 520
const M = { t: 16, r: 28, b: 52, l: 58 }

type Y = Indicator | 'burden'
const key = (r: Region) => `${r.sido} ${r.sigungu}`

export default function ComparePage() {
  useDocumentTitle('전국 비교')
  const [y, setY] = useState<Y>('burden')
  const [hover, setHover] = useState<string | null>(null)

  const xs = regions.map((r) => r.income)
  const ys = regions.map((r) => r[y])
  const x = scaleLog()
    .domain([Math.min(...xs) * 0.95, Math.max(...xs) * 1.05])
    .range([M.l, W - M.r])
  const ySc = scaleLinear()
    .domain([Math.min(...ys), Math.max(...ys)])
    .nice()
    .range([H - M.b, M.t])

  // 회귀선 (y = a + b*ln(income)), 고령인구비율은 전국 평균으로 고정
  const m = regression[y]
  const a = m.coef.const.b
  const b = m.coef.log_income.b
  const lineAt = (inc: number) => {
    let v = a + b * Math.log(inc)
    if (meta.has_aged_ratio && m.coef.aged_ratio) v += m.coef.aged_ratio.b * meta.national.aged_ratio.mean
    return v
  }
  const [x0, x1] = x.domain()

  const hovered = regions.find((r) => key(r) === hover)
  // 라벨 겹침 방지: 회귀선에서 가장 위·아래로 벗어난 강원 시군 2곳씩만 상시 표시
  const gw = regions.filter((r) => r.is_gangwon)
  const byGap = [...gw].sort((p, q) => q[y] - lineAt(q.income) - (p[y] - lineAt(p.income)))
  // 후보 순서대로 배치하되, 이미 놓인 라벨과 겹치면 건너뛴다
  const labeled = new Set<string>()
  const placed: [number, number][] = []
  for (const r of [...byGap.slice(0, 3), ...byGap.slice(-3).reverse()]) {
    const px = x(r.income)
    const py = ySc(r[y])
    if (placed.some(([qx, qy]) => Math.abs(qx - px) < 70 && Math.abs(qy - py) < 18)) continue
    if (labeled.size >= 4) break
    placed.push([px, py])
    labeled.add(r.sigungu)
  }
  const iIdx = correlation.vars.indexOf('income')
  const unit = y === 'burden' ? '' : '%'
  const fmtY = (v: number) => (y === 'burden' ? fmt2(v) : `${fmt1(v)}%`)

  const point = (r: Region) => ({
    onPointerEnter: (e: PointerEvent) => e.pointerType === 'mouse' && setHover(key(r)),
    onPointerLeave: () => setHover(null),
    onFocus: () => setHover(key(r)),
    onBlur: () => setHover(null),
  })

  return (
    <>
      <PageHeader
        icon={ChartScatter}
        eyebrow="전국 비교 · 소득과 건강지표"
        title={<>소득과 건강지표, 전국 {meta.n_regions}개 시군구</>}
        description="점 하나가 시군구 하나입니다. 초록색 점이 강원 18개 시군이고, 선은 전국 데이터로 맞춘 회귀선입니다. 강원 점들이 선보다 위에 있으면 같은 소득대의 다른 지역보다 건강지표가 나쁘다는 뜻입니다."
      />

      <Card className="overflow-hidden" aria-labelledby="scatter-title">
        <CardHeader
          id="scatter-title"
          icon={ChartScatter}
          title={`1인당 평균 총급여와 ${LABEL[y]}`}
          description={
            <>
              가로축은 로그 척도입니다. 회귀선은 고령인구비율을 전국 평균({fmt1(meta.national.aged_ratio.mean)}%)으로 고정해
              그렸습니다.
            </>
          }
          actions={
            <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-ink-2" aria-label="범례">
              <li className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full ring-2 ring-white" style={{ background: GANGWON }} /> 강원 18개 시군
              </li>
              <li className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: CONTEXT }} /> 그 외 시군구
              </li>
              <li className="inline-flex items-center gap-1.5">
                <span className="h-[2px] w-4 rounded bg-ink" /> 회귀선
              </li>
            </ul>
          }
        />
        <div className="border-b border-line px-4 py-3 sm:px-6">
          <Segmented
            label="세로축 지표"
            value={y}
            onChange={setY}
            items={(['burden', ...INDICATORS] as Y[]).map((k) => ({ value: k, label: LABEL[k] }))}
          />
        </div>

        <div className="overflow-x-auto bg-gradient-to-b from-white to-[#fafcfb] px-1 pt-3 sm:px-4">
        <div className="relative min-w-[680px]">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`1인당 총급여와 ${LABEL[y]} 산점도`} className="block h-auto w-full">
            <g>
              {ySc.ticks(6).map((t) => (
                <g key={t}>
                  <line x1={M.l} x2={W - M.r} y1={ySc(t)} y2={ySc(t)} stroke="#e6ecea" />
                  <text x={M.l - 10} y={ySc(t)} textAnchor="end" dy="0.35em" className="num fill-muted text-[12px]">
                    {t}
                  </text>
                </g>
              ))}
              <line x1={M.l} x2={W - M.r} y1={H - M.b} y2={H - M.b} stroke="#c9d4d1" />
              {[3000, 4000, 5000, 6000, 8000]
                .filter((t) => t >= x0 && t <= x1)
                .map((t) => (
                  <g key={t}>
                    <line x1={x(t)} x2={x(t)} y1={H - M.b} y2={H - M.b + 5} stroke="#c9d4d1" />
                    <text x={x(t)} y={H - M.b + 20} textAnchor="middle" className="num fill-muted text-[12px]">
                      {t.toLocaleString()}
                    </text>
                  </g>
                ))}
            </g>
            <text x={(M.l + W - M.r) / 2} y={H - 8} textAnchor="middle" className="fill-ink-2 text-[12.5px] font-medium">
              1인당 평균 총급여 (만원, 로그 척도)
            </text>
            <text
              transform={`translate(15 ${(M.t + H - M.b) / 2}) rotate(-90)`}
              textAnchor="middle"
              className="fill-ink-2 text-[12.5px] font-medium"
            >
              {LABEL[y]}
              {y === 'burden' ? ' (z)' : ' (%)'}
            </text>

            {/* 회귀선: 지표를 바꾸면 새로 그려지며 서서히 나타난다 */}
            <line
              key={'fit-' + y}
              x1={x(x0)}
              y1={ySc(lineAt(x0))}
              x2={x(x1)}
              y2={ySc(lineAt(x1))}
              stroke="#0b1f1a"
              strokeWidth={2}
              className="animate-fade-in"
            />

            {/* 호버한 점의 보조선과 축 값 (실제 데이터) */}
            {hovered && (
              <g pointerEvents="none" aria-hidden className="animate-fade-in">
                <line
                  x1={x(hovered.income)}
                  x2={x(hovered.income)}
                  y1={ySc(hovered[y])}
                  y2={H - M.b}
                  stroke="#5d6e69"
                  strokeDasharray="3 3"
                />
                <line x1={M.l} x2={x(hovered.income)} y1={ySc(hovered[y])} y2={ySc(hovered[y])} stroke="#5d6e69" strokeDasharray="3 3" />
                <g transform={`translate(${x(hovered.income)} ${H - M.b + 2})`}>
                  <rect x={-34} y={0} width={68} height={20} rx={5} fill="#0b1f1a" />
                  <text y={14} textAnchor="middle" className="num fill-white text-[11.5px] font-semibold">
                    {Math.round(hovered.income).toLocaleString('ko-KR')}
                  </text>
                </g>
                <g transform={`translate(${M.l - 4} ${ySc(hovered[y])})`}>
                  <rect x={-50} y={-10} width={50} height={20} rx={5} fill="#0b1f1a" />
                  <text x={-25} y={4} textAnchor="middle" className="num fill-white text-[11.5px] font-semibold">
                    {y === 'burden' ? fmt2(hovered[y]) : fmt1(hovered[y])}
                  </text>
                </g>
              </g>
            )}

            {/* 점: 위치를 transform으로 지정해 지표 전환 시 새 위치로 미끄러지듯 이동 */}
            {regions
              .filter((r) => !r.is_gangwon)
              .map((r) => (
                <g
                  key={key(r)}
                  className="pt-move"
                  style={{ transform: `translate(${x(r.income)}px, ${ySc(r[y])}px)` }}
                  {...point(r)}
                >
                  <circle
                    data-point
                    r={4}
                    fill={hover === key(r) ? '#5d6e69' : CONTEXT}
                    fillOpacity={hover === key(r) ? 1 : 0.6}
                    className="pt-dot"
                    data-active={hover === key(r)}
                  />
                  <circle r={10} fill="transparent" />
                </g>
              ))}
            {gw.map((r) => (
              <g
                key={r.sigungu}
                className="pt-move outline-none [&:focus-visible>circle:first-child]:stroke-ink"
                style={{ transform: `translate(${x(r.income)}px, ${ySc(r[y])}px)` }}
                {...point(r)}
                tabIndex={0}
                role="button"
                aria-label={`${r.sigungu}: 총급여 ${fmtMoney(r.income)}, ${LABEL[y]} ${fmtY(r[y])}`}
              >
                <circle
                  data-point
                  r={6}
                  fill={GANGWON}
                  stroke="#fff"
                  strokeWidth={2}
                  className="pt-dot"
                  data-active={hover === key(r)}
                  style={{ filter: 'drop-shadow(0 1px 2px rgb(15 29 43 / 0.25))' }}
                />
                <circle r={12} fill="transparent" />
                {(labeled.has(r.sigungu) || hover === key(r)) && (
                  <text
                    x={11}
                    dy="0.35em"
                    className="fill-ink text-[12px] font-semibold"
                    style={{ paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3, strokeLinejoin: 'round' }}
                  >
                    {r.sigungu}
                  </text>
                )}
              </g>
            ))}
          </svg>

          {hovered && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+16px)] rounded-xl border border-line bg-surface/95 px-3.5 py-2.5 shadow-[var(--shadow-pop)] backdrop-blur transition-[left,top] duration-150 ease-[var(--ease-soft)]"
              style={{ left: `${(x(hovered.income) / W) * 100}%`, top: `${(ySc(hovered[y]) / H) * 100}%` }}
              aria-hidden
            >
              <p className="num whitespace-nowrap text-[15px] font-bold text-ink">
                {fmtY(hovered[y])}
                <span className="ml-2 text-[12px] font-medium text-muted">{fmtMoney(hovered.income)}</span>
              </p>
              <p className="whitespace-nowrap text-[12px] text-muted">
                {hovered.sido} {hovered.sigungu}
              </p>
            </div>
          )}
        </div>
        </div>

        <p className="border-t border-line bg-subtle/50 px-5 py-3 text-[12.5px] text-muted sm:px-6" aria-live="polite">
          {hovered
            ? `${hovered.sido} ${hovered.sigungu}: 총급여 ${fmtMoney(hovered.income)}, ${LABEL[y]} ${fmt1(hovered[y])}${unit}`
            : '점에 마우스를 올리면 지역 이름과 값이 보입니다. 강원 시군은 Tab 키로도 확인할 수 있습니다. 좁은 화면에서는 그래프를 가로로 밀어 볼 수 있습니다.'}
        </p>
      </Card>

      <section aria-label="소득과 지표의 관계 요약" className="stagger mt-4 grid gap-4 xl:grid-cols-12">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-8">
          {INDICATORS.map((k) => {
            const r = correlation.pearson[correlation.vars.indexOf(k)][iIdx]
            return (
              <div className="card lift group rounded-[var(--radius-card)] border border-line p-5" key={k}>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] font-semibold text-ink-2">{LABEL[k]} × 소득</p>
                  <span className="icon-tile size-8 bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition-transform duration-300 group-hover:scale-105">
                    <Sigma size={15} aria-hidden />
                  </span>
                </div>
                <div className="mt-3 flex items-end gap-6">
                  <div>
                    <p className="num text-[30px] font-extrabold leading-none tracking-[-0.02em] text-ink">{fmt2(r)}</p>
                    <p className="mt-1.5 text-[11.5px] text-muted">상관계수 r</p>
                  </div>
                  <div>
                    <p className="num text-[22px] font-bold leading-none text-ink-2">{fmt2(regression[k].r2)}</p>
                    <p className="mt-1.5 text-[11.5px] text-muted">설명력 R²</p>
                  </div>
                </div>
                {/* r을 −1~+1 축 위에 표시 */}
                <div className="mt-4" aria-hidden>
                  <div className="relative h-2 rounded-full bg-subtle ring-1 ring-line/60">
                    <span className="absolute inset-y-[-3px] left-1/2 w-px bg-line-strong" />
                    <span
                      className="absolute inset-y-0 animate-grow-x rounded-full bg-gradient-to-r from-brand-400 to-brand-700"
                      style={{
                        left: r >= 0 ? '50%' : `${50 + r * 50}%`,
                        width: `${Math.abs(r) * 50}%`,
                        transformOrigin: r >= 0 ? 'left center' : 'right center',
                      }}
                    />
                  </div>
                  <div className="num mt-1 flex justify-between text-[10.5px] text-muted">
                    <span>−1</span>
                    <span>0</span>
                    <span>+1</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {meta.has_aged_ratio && (
          <div className="hero flex flex-col rounded-[var(--radius-card)] p-6 xl:col-span-4">
            <span className="icon-tile size-10 bg-white/12 text-brand-100 ring-1 ring-white/15">
              <Calculator size={19} aria-hidden />
            </span>
            <h2 className="mt-4 flex items-center gap-2 text-[17px] font-bold">
              회귀 모형
              <InfoTip label="고령인구비율">
                회귀식: 건강지표 = 상수 + b₁·log(1인당 총급여) + b₂·고령인구비율. 전국 {meta.n_regions}개 시군구, 최소제곱법(OLS).
              </InfoTip>
            </h2>
            <p className="num mt-2 rounded-lg bg-white/10 px-3 py-2 text-[12.5px] text-brand-50 ring-1 ring-white/10">
              건강지표 = 상수 + b₁·log(총급여) + b₂·고령인구비율
            </p>
            <p className="mt-4 text-[13.5px] leading-relaxed text-brand-50/85">
              고령인구비율은 소득을 함께 넣으면 4개 지표 모두에서 유의하지 않았습니다(p &gt; 0.1). 건강지표가 이미
              연령표준화율이라 나이 구성 차이가 보정돼 있기 때문으로 보입니다. 지역 간 차이는 나이보다 소득과 더 관련이
              있습니다.
            </p>
            <p className="mt-auto pt-4 text-[11.5px] text-brand-100/70">전국 {meta.n_regions}개 시군구 · 최소제곱법(OLS)</p>
          </div>
        )}
      </section>
    </>
  )
}
