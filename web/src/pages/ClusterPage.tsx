import { CLUSTER_COLORS, LABEL, clusterName, clusters } from '../data'
import { fmt1, fmtMoney } from '../scales'
import { Card, CardHeader } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import InfoTip from '../components/ui/InfoTip'
import useDocumentTitle from '../lib/useDocumentTitle'
import { Layers3, MapPin, PieChart, Ruler, TableProperties } from 'lucide-react'
import { gangwon } from '../data'

export default function ClusterPage() {
  useDocumentTitle('지역 유형')
  const feats = clusters.features
  const sil = Object.entries(clusters.silhouette)
  const maxSil = Math.max(...sil.map(([, v]) => v))

  return (
    <>
      <PageHeader
        icon={Layers3}
        eyebrow="지역 유형 · K-means 군집"
        title="전국 시군구 유형 분류"
        description={
          <>
            건강지표 4개와 소득{feats.includes('aged_ratio') ? ', 고령인구비율' : ''}을 표준화한 뒤 K-means로 {clusters.k}개
            유형으로 나눴습니다. 군집 번호는 건강부담이 낮은 순서입니다.
          </>
        }
      />

      <div className="stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {clusters.profiles.map((p) => (
          <Card
            as="article"
            hover="lift"
            key={p.id}
            className="group relative flex flex-col overflow-hidden p-5"
            aria-label={`${p.id + 1}. ${clusterName(p.id)}`}
          >
            <span aria-hidden className="absolute inset-x-0 top-0 h-1" style={{ background: CLUSTER_COLORS[p.id] }} />
            <span
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full opacity-[0.12] blur-2xl transition-opacity duration-300 group-hover:opacity-25"
              style={{ background: CLUSTER_COLORS[p.id] }}
            />
            <div className="flex items-center justify-between">
              <span
                className="icon-tile num size-9 text-[14px] font-extrabold text-white transition-transform duration-300 group-hover:scale-105"
                style={{ background: CLUSTER_COLORS[p.id] }}
                aria-hidden
              >
                {p.id + 1}
              </span>
              <p className="text-[12px] font-semibold text-muted">유형 {p.id + 1}</p>
            </div>
            <h2 className="mt-3 text-[19px] font-extrabold tracking-[-0.02em] text-ink">{clusterName(p.id)}</h2>
            <dl className="num mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-subtle px-3 py-2">
                <dt className="text-[11px] text-muted">전국</dt>
                <dd className="text-[20px] font-extrabold leading-tight text-ink">
                  {p.n}
                  <span className="ml-0.5 text-[12px] font-semibold text-muted">곳</span>
                </dd>
              </div>
              <div className="rounded-xl bg-brand-50 px-3 py-2 ring-1 ring-brand-100">
                <dt className="text-[11px] text-brand-800">강원</dt>
                <dd className="text-[20px] font-extrabold leading-tight text-ink">
                  {p.n_gangwon}
                  <span className="ml-0.5 text-[12px] font-semibold text-muted">곳</span>
                </dd>
              </div>
            </dl>
            {p.tags.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {p.tags.map((t) => (
                  <li key={t} className="rounded-full bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-ink-2 ring-1 ring-line">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-auto flex gap-1.5 pt-4 text-[12.5px] leading-relaxed text-muted">
              <MapPin size={14} className="mt-[3px] shrink-0 text-brand-700" aria-hidden />
              <span>
                <span className="font-semibold text-ink-2">강원 소속:</span> {p.members_gangwon.join(', ') || '없음'}
              </span>
            </p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7" aria-labelledby="mix-title">
          <CardHeader
            id="mix-title"
            icon={PieChart}
            title={`강원 ${gangwon.length}개 시군의 유형 구성`}
            description="각 유형에 속한 강원 시군 수입니다. 막대 길이는 시군 수에 비례합니다."
          />
          <div className="px-5 py-5 sm:px-6">
            <div className="flex h-11 gap-[2px] overflow-hidden rounded-xl" role="img" aria-label={clusters.profiles.map((p) => `${clusterName(p.id)} ${p.n_gangwon}곳`).join(', ')}>
              {clusters.profiles
                .filter((p) => p.n_gangwon > 0)
                .map((p) => (
                  <span
                    key={p.id}
                    className="num flex origin-left animate-grow-x items-center justify-center text-[13px] font-bold text-white"
                    style={{ flex: p.n_gangwon, background: CLUSTER_COLORS[p.id], animationDelay: `${p.id * 80}ms` }}
                  >
                    {p.n_gangwon}
                  </span>
                ))}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-[13px] sm:grid-cols-4">
              {clusters.profiles.map((p) => (
                <li key={p.id} className="flex items-center gap-2 text-ink-2">
                  <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: CLUSTER_COLORS[p.id] }} />
                  {clusterName(p.id)}
                  <span className="num ml-auto font-bold text-ink sm:ml-0">{p.n_gangwon}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      <Card className="lg:col-span-5" aria-labelledby="k-title">
        <CardHeader
          id="k-title"
          icon={Ruler}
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
                <span className="h-2.5 rounded-full bg-subtle" aria-hidden>
                  <span
                    className={'block h-full origin-left animate-grow-x rounded-full ' + (chosen ? 'bg-gradient-to-r from-brand-400 to-brand-700' : 'bg-line-strong')}
                    style={{ width: `${(v / maxSil) * 100}%`, animationDelay: `${Number(k) * 40}ms` }}
                  />
                </span>
                <span className={'num text-right ' + (chosen ? 'font-bold text-ink' : 'text-ink-2')}>{v.toFixed(3)}</span>
              </li>
            )
          })}
        </ul>
      </Card>
      </div>

      <Card className="mt-4 overflow-hidden" aria-labelledby="cluster-table">
        <CardHeader id="cluster-table" icon={TableProperties} title="유형별 평균값" description="각 유형에 속한 시군구 값의 평균입니다." />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-[13.5px]">
            <thead>
              <tr className="whitespace-nowrap border-b border-line bg-subtle/70 text-left text-[11.5px] font-semibold text-muted">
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

    </>
  )
}
