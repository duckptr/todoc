import { INDICATORS, LABEL, meta, clusterName, CLUSTER_COLORS, type Region } from '../data'
import { fmt1, fmtMoney, fmtSigned, valueColor } from '../scales'
import InfoTip from './ui/InfoTip'

/** 지표 막대 위치: 전국 최소~최대 대신 중앙값 ± 3*IQR 범위로 정규화 */
function pos(indicator: string, v: number) {
  const n = meta.national[indicator]
  const iqr = n.q75 - n.q25
  const lo = n.median - 3 * iqr
  const hi = n.median + 3 * iqr
  return Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100))
}

export default function RegionPanel({ region }: { region: Region | null }) {
  if (!region) {
    return (
      <div className="flex h-full min-h-[320px] flex-col items-center justify-center px-8 py-12 text-center">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden className="text-line-strong">
          <path
            d="M12 21s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        <p className="mt-4 text-[15px] font-semibold text-ink">시군을 선택하세요</p>
        <p className="mt-1 max-w-[30ch] text-[13.5px] leading-relaxed text-muted">
          지도나 아래 순위에서 시군을 선택하면 지표와 추천 프로그램이 여기에 나타납니다.
        </p>
      </div>
    )
  }

  const worse = region.burden_resid_z > 0
  const programs = region.programs ?? []

  return (
    <div className="px-5 py-5 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[24px] font-bold tracking-tight text-ink">{region.sigungu}</h2>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-subtle px-2.5 py-1 text-[12px] font-medium text-ink-2">
          <span aria-hidden className="size-2 rounded-full" style={{ background: CLUSTER_COLORS[region.cluster] }} />
          {clusterName(region.cluster)}
        </span>
      </div>

      <p
        className={
          'mt-4 rounded-lg border-l-[3px] px-4 py-3 text-[14px] leading-relaxed text-ink ' +
          (worse ? 'border-worse bg-worse-soft' : 'border-better bg-better-soft')
        }
      >
        비슷한 {meta.has_aged_ratio ? '소득·고령화' : '소득'} 수준의 지역보다 건강지표가{' '}
        <strong className="font-bold">{worse ? '나쁩니다' : '좋습니다'}</strong>{' '}
        <span className="num">({fmtSigned(region.burden_resid_z)})</span>. 전국 {meta.n_regions}곳 중 건강부담{' '}
        <span className="num">{region.rank_burden}</span>위입니다.
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-lg bg-subtle px-3.5 py-2.5">
          <dt className="text-[12px] text-muted">1인당 평균 총급여</dt>
          <dd className="num mt-0.5 text-[16px] font-bold text-ink">{fmtMoney(region.income)}</dd>
        </div>
        {region.aged_ratio != null && (
          <div className="rounded-lg bg-subtle px-3.5 py-2.5">
            <dt className="text-[12px] text-muted">고령인구비율</dt>
            <dd className="num mt-0.5 text-[16px] font-bold text-ink">{fmt1(region.aged_ratio)}%</dd>
          </div>
        )}
      </dl>

      <div className="mt-6">
        <h3 className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
          건강지표 (연령표준화율)
          <InfoTip label="건강지표 막대">
            세로선은 전국 중앙값, 점선은 소득·고령화 수준으로 예측한 값, 점은 실제 값입니다. 점이 점선보다 오른쪽이면 예측보다
            높습니다(나쁨).
          </InfoTip>
        </h3>
        <ul className="mt-2 divide-y divide-line">
          {INDICATORS.map((k) => (
            <li className="grid grid-cols-[7.5em_1fr_4.2em] items-center gap-3 py-2.5 text-[13.5px]" key={k}>
              <span className="text-ink-2">{LABEL[k]}</span>
              <div className="relative h-1.5 rounded-full bg-neutral" aria-hidden>
                <span
                  className="absolute -top-[5px] h-4 w-[2px] -translate-x-1/2 rounded bg-ink"
                  style={{ left: `${pos(k, meta.national[k].median)}%` }}
                />
                <span
                  className="absolute -top-[5px] h-4 -translate-x-1/2 border-l-2 border-dashed border-muted"
                  style={{ left: `${pos(k, region[`${k}_pred`])}%` }}
                />
                <span
                  className="absolute -top-[5px] size-4 -translate-x-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(15_29_43/0.15)]"
                  style={{ left: `${pos(k, region[k])}%`, background: valueColor(k)(region[k]) }}
                />
              </div>
              <span className="num text-right">
                <span className="font-bold text-ink">{fmt1(region[k])}%</span>
                <span className="block text-[11.5px] text-muted">예측 {fmt1(region[`${k}_pred`])}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted" aria-hidden>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-[2px] rounded bg-ink" /> 전국 중앙값
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 border-l-2 border-dashed border-muted" /> 소득{meta.has_aged_ratio ? '·고령화' : ''}로 예측한 값
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-ink-2" /> 실제 값
          </span>
        </div>
      </div>

      <div className="mt-6">
        <h3 className="text-[13px] font-semibold text-ink-2">우선 검토할 보건 프로그램</h3>
        {programs.length === 0 && (
          <p className="mt-2 rounded-lg bg-subtle px-4 py-3 text-[13.5px] text-muted">
            전국 상위 25%이거나 예측보다 크게 나쁜 지표가 없습니다.
          </p>
        )}
        <ul className="mt-2 space-y-2">
          {programs.map((p) => (
            <li className="rounded-lg border border-line px-4 py-3" key={p.indicator}>
              <p className="text-[14px] font-semibold text-ink">{p.title}</p>
              <p className="mt-0.5 text-[12.5px] font-medium text-worse">
                {LABEL[p.indicator]}: {p.reason}
              </p>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{p.desc}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
          지표가 전국 상위 25%이거나 예측보다 1 표준편차 이상 높을 때 제시하는 검토 후보이며, 의료적 권고가 아닙니다.
        </p>
      </div>
    </div>
  )
}
