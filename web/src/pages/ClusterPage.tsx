import { CLUSTER_COLORS, LABEL, clusterName, clusters } from '../data'
import { fmt1, fmtMoney } from '../scales'

export default function ClusterPage() {
  const feats = clusters.features
  return (
    <>
      <h1 className="page-title">전국 시군구 유형 분류</h1>
      <p className="lede">
        건강지표 4개와 소득{feats.includes('aged_ratio') ? ', 고령인구비율' : ''}을 표준화한 뒤 K-means로 {clusters.k}개
        유형으로 나눴습니다. 군집 번호는 건강부담이 낮은 순서입니다.
      </p>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>유형</th>
              <th className="num">시군구 수</th>
              {feats.map((f) => <th className="num" key={f}>{LABEL[f]}</th>)}
              <th>강원 소속 시군</th>
            </tr>
          </thead>
          <tbody>
            {clusters.profiles.map((p) => (
              <tr key={p.id}>
                <td>
                  <span className="swatch" style={{ background: CLUSTER_COLORS[p.id] }} />
                  {p.id + 1}. {clusterName(p.id)}
                </td>
                <td className="num">{p.n}</td>
                {feats.map((f) => (
                  <td className="num" key={f}>{f === 'income' ? fmtMoney(p.mean[f]) : fmt1(p.mean[f])}</td>
                ))}
                <td>{p.members_gangwon.join(', ') || '없음'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="section">
        <h2>군집 수 결정</h2>
        <p className="note">
          실루엣 점수(높을수록 잘 분리됨):{' '}
          {Object.entries(clusters.silhouette).map(([k, v]) => `k=${k}: ${v.toFixed(3)}`).join(', ')}. 해석 가능성을
          고려해 k={clusters.k}를 사용했습니다.
        </p>
      </section>
    </>
  )
}
