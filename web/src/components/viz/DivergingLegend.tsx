import { DIVERGING_STOPS } from '../../scales'

/** 발산형 범례: 그라데이션 + 수치 눈금 + 양끝 의미 */
export default function DivergingLegend({ ticks, left, right, unit }: {
  ticks: [string, string, string]
  left: string
  right: string
  unit?: string
}) {
  return (
    <div className="w-full max-w-[340px]" aria-label={`색 범례: ${left}에서 ${right}까지`} role="img">
      <div className="flex justify-between text-[12px] font-medium text-ink-2">
        <span>{left}</span>
        <span>{right}</span>
      </div>
      <div
        className="mt-1.5 h-2 rounded-full"
        style={{ background: `linear-gradient(90deg, ${DIVERGING_STOPS.join(', ')})` }}
      />
      <div className="num mt-1 flex justify-between text-[11.5px] text-muted">
        <span>{ticks[0]}</span>
        <span>
          {ticks[1]}
          {unit && <span className="ml-1">{unit}</span>}
        </span>
        <span>{ticks[2]}</span>
      </div>
    </div>
  )
}
