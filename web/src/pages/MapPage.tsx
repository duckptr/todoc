import { useState } from 'react'
import GangwonMap, { type MapMode } from '../components/GangwonMap'
import RegionPanel from '../components/RegionPanel'
import { INDICATORS, LABEL, byName, gangwon, meta } from '../data'
import { fmtSigned, residColor } from '../scales'

export default function MapPage() {
  const [mode, setMode] = useState<MapMode>('resid')
  const [selected, setSelected] = useState<string | null>(null)

  const worseCount = gangwon.filter((r) => r.burden_resid_z > 0).length
  const ranked = [...gangwon].sort((a, b) => b.burden_resid_z - a.burden_resid_z)
  const predictorText = meta.has_aged_ratio ? '소득과 고령화 수준' : '소득 수준'

  return (
    <>
      <h1 className="headline">
        강원 18개 시군 중 {worseCount}곳은 {predictorText}으로 예측한 것보다 건강이 나쁩니다
      </h1>
      <p className="lede">
        전국 {meta.n_regions}개 시군구의 흡연·비만·고혈압·당뇨 지표를 {predictorText}으로 예측하고, 실제 값과의
        차이를 지도에 칠했습니다. 빨간 지역일수록 {predictorText}만으로는 설명되지 않는 건강 문제가 있어 먼저
        개입해야 할 곳입니다.
      </p>

      <div className="map-layout">
        <div>
          <div className="mode-switch" role="group" aria-label="지도 색상 기준">
            <button aria-pressed={mode === 'resid'} onClick={() => setMode('resid')}>
              예측 대비 건강부담
            </button>
            {INDICATORS.map((k) => (
              <button key={k} aria-pressed={mode === k} onClick={() => setMode(k)}>
                {LABEL[k]}
              </button>
            ))}
          </div>
          <GangwonMap mode={mode} selected={selected} onSelect={setSelected} />
          <div className="legend">
            <span>{mode === 'resid' ? '예측보다 좋음' : '전국 대비 낮음'}</span>
            <span
              className="bar"
              style={{ background: `linear-gradient(90deg, ${residColor(-2.5)}, ${residColor(0)}, ${residColor(2.5)})` }}
            />
            <span>{mode === 'resid' ? '예측보다 나쁨' : '전국 대비 높음'}</span>
          </div>
        </div>
        <RegionPanel region={selected ? byName.get(selected) ?? null : null} />
      </div>

      <section className="ranking">
        <h2>예측 대비 건강부담 순위</h2>
        <p className="note">
          막대가 오른쪽으로 길수록 {predictorText}에 비해 건강지표가 나쁩니다. 값은 4개 지표를 합친 건강부담지수의
          회귀 잔차를 표준편차 단위로 나타낸 것입니다.
        </p>
        <div style={{ marginTop: 16 }}>
          {ranked.map((r) => {
            const v = Math.max(-3, Math.min(3, r.burden_resid_z))
            const width = (Math.abs(v) / 3) * 50
            return (
              <button className="rank-row" key={r.sigungu} onClick={() => setSelected(r.sigungu)}>
                <span className="name">{r.sigungu}</span>
                <span className="diverge" aria-hidden>
                  <span className="axis" />
                  <span
                    className="bar"
                    style={{
                      left: v >= 0 ? '50%' : `${50 - width}%`,
                      width: `${width}%`,
                      background: residColor(r.burden_resid_z),
                    }}
                  />
                </span>
                <span className="val">{fmtSigned(r.burden_resid_z)}</span>
              </button>
            )
          })}
        </div>
      </section>
    </>
  )
}
