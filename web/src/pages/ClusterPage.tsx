import { CLUSTER_COLORS, LABEL, clusterName, clusters } from '../data'
import { fmt1, fmtMoney } from '../scales'
import { Card, CardHeader } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import InfoTip from '../components/ui/InfoTip'
import useDocumentTitle from '../lib/useDocumentTitle'

export default function ClusterPage() {
  useDocumentTitle('지역 유형')
  const feats = clusters.features
  const sil = Object.entries(clusters.silhouette)
  const maxSil = Math.max(...sil.map(([, v]) => v))

  return (
    <>
      <PageHeader
        eyebrow="지역 유형 · K-means 군집"
        title="전국 시군구 유형 분류"
        description={
          <>
            건강지표 4개와 소득{feats.includes('aged_ratio') ? ', 고령인구비율' : ''}을 표준화한 뒤 K-means로 {clusters.k}개
            유형으로 나눴습니다. 군집 번호는 건강부담이 낮은 순서입니다.
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {clusters.profiles.map((p) => (
          <Card as="article" hover="lift" key={p.id} className="group flex flex-col px-5 py-4" aria-label={`${p.id + 1}. ${clusterName(p.id)}`}>
            <div className="flex items-center gap-2">
              <span aria-hidden className="size-3 rounded-[4px] transition-transform duration-300 group-hover:scale-125" style={{ background: CLUSTER_COLORS[p.id] }} />
              <p className="text-[12px] font-semibold text-muted">유형 {p.id + 1}</p>
            </div>
            <h2 className="mt-1.5 text-[18px] font-bold tracking-tight text-ink">{clusterName(p.id)}</h2>
            <p className="num mt-3 text-[13px] text-ink-2">
              전국 <strong className="text-[20px] font-bold text-ink">{p.n}</strong>곳 · 강원{' '}
              <strong className="text-[20px] font-bold text-ink">{p.n_gangwon}</strong>곳
            </p>
            {p.tags.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {p.tags.map((t) => (
                  <li key={t} className="rounded-md bg-subtle px-2 py-0.5 text-[11.5px] font-medium text-ink-2">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-auto pt-4 text-[12.5px] leading-relaxed text-muted">
              <span className="font-medium text-ink-2">강원 소속:</span> {p.members_gangwon.join(', ') || '없음'}
            </p>
          </Card>
        ))}
      </div>

      <Card className="mt-4 lg:mt-5" aria-labelledby="cluster-table">
        <CardHeader id="cluster-table" title="유형별 평균값" description="각 유형에 속한 시군구 값의 평균입니다." />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-[13.5px]">
            <thead>
              <tr className="whitespace-nowrap border-b border-line bg-subtle/60 text-left text-[12px] text-muted">
                <th className="px-5 py-2.5 font-medium sm:px-6">유형</th>
                <th className="px-3 py-2.5 text-right font-medium">시군구 수</th>
                {feats.map((f) => (
                  <th className="px-3 py-2.5 text-right font-medium" key={f}>
                    {LABEL[f]}
                  </th>
                ))}
                <th className="px-5 py-2.5 font-medium sm:px-6">강원 소속 시군</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {clusters.profiles.map((p) => (
                <tr key={p.id} className="transition-colors duration-150 hover:bg-subtle/70">
                  <td className="whitespace-nowrap px-5 py-3 font-medium text-ink sm:px-6">
                    <span aria-hidden className="mr-2 inline-block size-2.5 rounded-[3px]" style={{ background: CLUSTER_COLORS[p.id] }} />
                    {p.id + 1}. {clusterName(p.id)}
                  </td>
                  <td className="num px-3 py-3 text-right">{p.n}</td>
                  {feats.map((f) => (
                    <td className="num whitespace-nowrap px-3 py-3 text-right text-ink-2" key={f}>
                      {f === 'income' ? fmtMoney(p.mean[f]) : fmt1(p.mean[f])}
                    </td>
                  ))}
                  <td className="min-w-[220px] px-5 py-3 text-[12.5px] leading-relaxed text-muted sm:px-6">
                    {p.members_gangwon.join(', ') || '없음'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-4 lg:mt-5" aria-labelledby="k-title">
        <CardHeader
          id="k-title"
          title={
            <span className="inline-flex items-center gap-1.5">
              군집 수 결정
              <InfoTip label="실루엣 점수">
                같은 군집끼리 얼마나 가깝고 다른 군집과 얼마나 떨어져 있는지 나타내는 값(−1~1)입니다. 높을수록 잘 분리됩니다.
              </InfoTip>
            </span>
          }
          description={`실루엣 점수(높을수록 잘 분리됨). 해석 가능성을 고려해 k=${clusters.k}를 사용했습니다.`}
        />
        <ul className="grid gap-2 px-5 py-4 sm:px-6">
          {sil.map(([k, v]) => {
            const chosen = Number(k) === clusters.k
            return (
              <li key={k} className="grid grid-cols-[3.5em_1fr_3.5em] items-center gap-3 text-[13px]">
                <span className={chosen ? 'font-bold text-ink' : 'text-ink-2'}>k={k}</span>
                <span className="h-2.5 rounded-r-[4px] bg-subtle" aria-hidden>
                  <span
                    className={'block h-full origin-left animate-grow-x rounded-r-[4px] ' + (chosen ? 'bg-accent' : 'bg-line-strong')}
                    style={{ width: `${(v / maxSil) * 100}%`, animationDelay: `${Number(k) * 40}ms` }}
                  />
                </span>
                <span className={'num text-right ' + (chosen ? 'font-bold text-ink' : 'text-ink-2')}>{v.toFixed(3)}</span>
              </li>
            )
          })}
        </ul>
      </Card>
    </>
  )
}
