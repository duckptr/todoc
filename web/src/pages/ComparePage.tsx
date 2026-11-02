import { useState } from 'react'
import { scaleLinear, scaleLog } from 'd3-scale'
import { INDICATORS, LABEL, regions, regression, correlation, meta, type Indicator } from '../data'
import { fmt1, fmtMoney } from '../scales'

const W = 760
const H = 460
const M = { t: 20, r: 20, b: 50, l: 56 }

type Y = Indicator | 'burden'

export default function ComparePage() {
  const [y, setY] = useState<Y>('burden')
  const [hover, setHover] = useState<string | null>(null)

  const xs = regions.map((r) => r.income)
  const ys = regions.map((r) => r[y])
  const x = scaleLog().domain([Math.min(...xs) * 0.95, Math.max(...xs) * 1.05]).range([M.l, W - M.r])
  const ySc = scaleLinear()
    .domain([Math.min(...ys), Math.max(...ys)])
    .nice()
    .range([H - M.b, M.t])

  // 회귀선 (y = a + b*ln(income))
  const m = regression[y]
  const a = m.coef.const.b
  const b = m.coef.log_income.b
  const lineAt = (inc: number) => {
    let v = a + b * Math.log(inc)
    if (meta.has_aged_ratio && m.coef.aged_ratio) v += m.coef.aged_ratio.b * meta.national.aged_ratio.mean
    return v
  }
  const [x0, x1] = x.domain()

  const hovered = regions.find((r) => `${r.sido} ${r.sigungu}` === hover)
  // 라벨 겹침 방지: 회귀선에서 가장 위·아래로 벗어난 강원 시군 2곳씩만 상시 표시
  const gw = regions.filter((r) => r.is_gangwon)
  const byGap = [...gw].sort((p, q) => q[y] - lineAt(q.income) - (p[y] - lineAt(p.income)))
  const labeled = new Set([...byGap.slice(0, 2), ...byGap.slice(-2)].map((r) => r.sigungu))
  const iIdx = correlation.vars.indexOf('income')

  return (
    <>
      <h1 className="page-title">소득과 건강지표, 전국 {meta.n_regions}개 시군구</h1>
      <p className="lede">
        점 하나가 시군구 하나입니다. 빨간 점이 강원 18개 시군이고, 선은 전국 데이터로 맞춘 회귀선입니다. 강원 점들이
        선보다 위에 있으면 같은 소득대의 다른 지역보다 건강지표가 나쁘다는 뜻입니다.
      </p>

      <div className="mode-switch" role="group" aria-label="세로축 지표" style={{ marginTop: 24 }}>
        {(['burden', ...INDICATORS] as Y[]).map((k) => (
          <button key={k} aria-pressed={y === k} onClick={() => setY(k)}>
            {LABEL[k]}
          </button>
        ))}
      </div>

      <div className="scatter">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`1인당 총급여와 ${LABEL[y]} 산점도`}>
          <g className="grid">
            {ySc.ticks(6).map((t) => (
              <g key={t}>
                <line x1={M.l} x2={W - M.r} y1={ySc(t)} y2={ySc(t)} />
                <text x={M.l - 8} y={ySc(t)} textAnchor="end" dy="0.35em">{t}</text>
              </g>
            ))}
            {[3000, 4000, 5000, 6000, 8000].filter((t) => t >= x0 && t <= x1).map((t) => (
              <text key={t} x={x(t)} y={H - M.b + 18} textAnchor="middle">{t.toLocaleString()}</text>
            ))}
          </g>
          <text className="axis-label" x={(M.l + W - M.r) / 2} y={H - 10} textAnchor="middle">
            1인당 평균 총급여 (만원, 로그 척도)
          </text>
          <text className="axis-label" transform={`translate(14 ${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle">
            {LABEL[y]}{y === 'burden' ? ' (z)' : ' (%)'}
          </text>

          <line x1={x(x0)} y1={ySc(lineAt(x0))} x2={x(x1)} y2={ySc(lineAt(x1))} stroke="#18262b" strokeWidth={1.5} />

          {regions.filter((r) => !r.is_gangwon).map((r) => (
            <circle key={r.sido + r.sigungu} cx={x(r.income)} cy={ySc(r[y])} r={3.5} fill="#9aa8ab" opacity={0.55}
              onMouseEnter={() => setHover(`${r.sido} ${r.sigungu}`)} onMouseLeave={() => setHover(null)} />
          ))}
          {regions.filter((r) => r.is_gangwon).map((r) => (
            <g key={r.sigungu} onMouseEnter={() => setHover(`${r.sido} ${r.sigungu}`)} onMouseLeave={() => setHover(null)}>
              <circle cx={x(r.income)} cy={ySc(r[y])} r={5.5} fill="#b5443b" stroke="#fff" strokeWidth={1.5} />
              {(labeled.has(r.sigungu) || hover === `${r.sido} ${r.sigungu}`) && (
                <text x={x(r.income) + 8} y={ySc(r[y])} dy="0.35em" fontSize={11} fill="#18262b"
                  style={{ paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3 }}>{r.sigungu}</text>
              )}
            </g>
          ))}
        </svg>
        <p className="note" aria-live="polite">
          {hovered
            ? `${hovered.sido} ${hovered.sigungu}: 총급여 ${fmtMoney(hovered.income)}, ${LABEL[y]} ${fmt1(hovered[y])}`
            : '점에 마우스를 올리면 지역 이름과 값이 보입니다.'}
        </p>
      </div>

      <div className="stats">
        {INDICATORS.map((k) => {
          const r = correlation.pearson[correlation.vars.indexOf(k)][iIdx]
          return (
            <div className="stat" key={k}>
              <strong>{LABEL[k]}</strong>
              소득과의 상관계수 r = {r.toFixed(2)}, 회귀 설명력 R² = {regression[k].r2.toFixed(2)}
            </div>
          )
        })}
      </div>
      {meta.has_aged_ratio && (
        <p className="note" style={{ marginTop: 20 }}>
          고령인구비율은 소득을 함께 넣으면 4개 지표 모두에서 유의하지 않았습니다(p &gt; 0.1). 건강지표가 이미
          연령표준화율이라 나이 구성 차이가 보정돼 있기 때문으로 보입니다. 지역 간 차이는 나이보다 소득과 더 관련이
          있습니다.
        </p>
      )}
    </>
  )
}
