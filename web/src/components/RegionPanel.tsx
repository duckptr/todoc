import { INDICATORS, LABEL, meta, clusterName, CLUSTER_COLORS, type Region } from '../data'
import { fmt1, fmtMoney, fmtSigned, valueColor } from '../scales'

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
      <div className="panel">
        <p className="empty">지도에서 시군을 선택하면 지표와 추천 프로그램이 여기에 나타납니다.</p>
      </div>
    )
  }

  const worse = region.burden_resid_z > 0
  const programs = region.programs ?? []

  return (
    <div className="panel">
      <h2>{region.sigungu}</h2>
      <p className="type">
        <span className="swatch" style={{ background: CLUSTER_COLORS[region.cluster] }} />
        {clusterName(region.cluster)}
      </p>

      <p className={'verdict' + (worse ? '' : ' good')}>
        비슷한 {meta.has_aged_ratio ? '소득·고령화' : '소득'} 수준의 지역보다 건강지표가{' '}
        <strong>{worse ? '나쁩니다' : '좋습니다'}</strong> ({fmtSigned(region.burden_resid_z)}). 전국 {meta.n_regions}곳
        중 건강부담 {region.rank_burden}위입니다.
      </p>

      <dl className="facts">
        <div>
          <dt>1인당 평균 총급여</dt>
          <dd>{fmtMoney(region.income)}</dd>
        </div>
        {region.aged_ratio != null && (
          <div>
            <dt>고령인구비율</dt>
            <dd>{fmt1(region.aged_ratio)}%</dd>
          </div>
        )}
      </dl>

      <div className="ind">
        {INDICATORS.map((k) => (
          <div className="ind-row" key={k}>
            <span>{LABEL[k]}</span>
            <div className="track" aria-hidden>
              <span className="tick" style={{ left: `${pos(k, meta.national[k].median)}%` }} />
              <span className="pred" style={{ left: `${pos(k, region[`${k}_pred`])}%` }} />
              <span className="dot" style={{ left: `${pos(k, region[k])}%`, background: valueColor(k)(region[k]) }} />
            </div>
            <span className="val">{fmt1(region[k])}%</span>
          </div>
        ))}
        <div className="ind-key">
          <span>│ 전국 중앙값</span>
          <span>┆ 소득{meta.has_aged_ratio ? '·고령화' : ''}로 예측한 값</span>
          <span>● 실제 값 (연령표준화율)</span>
        </div>
      </div>

      <div className="programs">
        <h3>우선 검토할 보건 프로그램</h3>
        {programs.length === 0 && <p className="empty">전국 상위 25%이거나 예측보다 크게 나쁜 지표가 없습니다.</p>}
        {programs.map((p) => (
          <div className="program" key={p.indicator}>
            <strong>{p.title}</strong>
            <p className="why">{LABEL[p.indicator]}: {p.reason}</p>
            <p className="desc">{p.desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
