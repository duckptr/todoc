import { useId, useMemo, useState, type ReactNode } from 'react'
import * as Tabs from '@radix-ui/react-tabs'
import { geoMercator, geoPath } from 'd3-geo'
import { useSearchParams } from 'react-router'
import { Card } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import { gangwonGeo, INDICATORS, LABEL } from '../data'
import useDocumentTitle from '../lib/useDocumentTitle'
import report from '../../../analysis/output/v2/report.json'

const outcomes = [...INDICATORS, 'burden' as const]
type Outcome = typeof outcomes[number]
const formatNumber = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 3 }).format
const number = (value: number) => formatNumber(Math.abs(value) < 0.0005 ? 0 : value)
const probability = (p: number) => p < 0.001 ? '<0.001' : number(p)
const label = (name: string) => ({ log_income: '로그 평균 총급여', const: '절편' })[name] ?? LABEL[name] ?? name
const tabs = [
  ['statistics', '회귀 진단'], ['models', '모형 비교'], ['clusters', '군집과 PCA'],
  ['spatial', '공간 분석'], ['regions', '지역과 프로그램'],
]
const tabStyle = 'shrink-0 rounded-lg px-3 py-2 font-semibold text-muted data-[state=active]:bg-brand-50 data-[state=active]:text-brand-800'
const selectStyle = 'max-w-full rounded-lg border border-line bg-white px-2 py-1 text-ink'

function Table({ title, headings, rows }: { title: string; headings: string[]; rows: ReactNode[][] }) {
  const id = useId()
  return (
    <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-labelledby={id}>
      <table className="w-full min-w-max text-left text-sm">
        <caption id={id} className="pb-2 text-left font-semibold">{title}</caption>
        <thead className="bg-subtle text-ink-2">
          <tr>{headings.map(heading => <th scope="col" key={heading} className="px-3 py-2">{heading}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => <tr key={i} className="border-b border-line">
            {row.map((value, col) => col === 0
              ? <th key={col} scope="row" className="px-3 py-2 font-medium">{value}</th>
              : <td key={col} className="px-3 py-2 tabular-nums">{value}</td>)}
          </tr>)}
        </tbody>
      </table>
    </div>
  )
}

function Diagnostics({ outcome }: { outcome: Outcome }) {
  const model = report.statistics.models[outcome]
  const distribution = report.statistics.distributions[outcome]
  return <>
    <p>결정계수 {number(model.r2)} · 수정 결정계수 {number(model.adjusted_r2)} · 이분산 검정 p {probability(model.breusch_pagan_p)}</p>
    <p className="my-2 text-sm text-muted">HC3는 지역마다 오차의 크기가 다를 수 있음을 반영한 표준오차입니다. 지역사회건강조사의 표본설계와 공간 의존성은 반영하지 않습니다.</p>
    <Table title="관측값과 잔차 분포" headings={['분포', '평균', '표준편차', '중앙값', 'IQR 이상치 수', 'Shapiro p']}
      rows={[['관측값', distribution], ['잔차', model.residuals]].map(([name, d]) => {
        if (typeof d === 'string') return []
        return [name as string, number(d.mean), number(d.sd), number(d.median), d.iqr_outliers, probability(d.shapiro_p)]
      })} />
    <Table title="회귀계수와 HC3 95% 신뢰구간" headings={['변수', '계수', '구간', 'p', 'Holm 보정 p', '영향점 제외 계수', 'VIF']}
      rows={model.coefficients.map(c => [
        label(c.term), number(c.beta), c.hc3_ci.map(number).join(' ~ '), probability(c.hc3_p),
        'hc3_holm' in c && typeof c.hc3_holm === 'number' ? probability(c.hc3_holm) : '—',
        number(c.without_flagged_beta), c.term === 'const' ? '—' : number(report.statistics.vif[c.term as 'log_income' | 'aged_ratio']),
      ])} />
    <Table title="영향력이 큰 관측치 (Cook 거리 기준)" headings={['지역', 'Cook 거리', '레버리지', '스튜던트화 잔차']}
      rows={model.influential.map(r => [`${r.sido} ${r.sigungu}`, number(r.cooks_d), number(r.leverage), number(r.studentized)])} />
  </>
}

function Models({ outcome }: { outcome: Outcome }) {
  const [scheme, setScheme] = useState('province')
  if (outcome === 'burden') return <p>모형 비교는 조사 건강지표 4개를 대상으로 합니다. 상단에서 지표를 선택하세요.</p>
  const rows = report.evaluation.filter(row => row.indicator === outcome && row.scheme === scheme)
  const importanceRange = Math.max(0.001, ...rows.flatMap(r => Object.values(r.importance).map(Math.abs)))
  return <>
    <label>검증 방식 <select className={selectStyle} value={scheme} onChange={e => setScheme(e.target.value)}>
      <option value="province">시도 그룹 분리</option><option value="random">무작위 분할</option>
    </select></label>
    <Table title="교차검증 오차와 변수 중요도" headings={['모형', '평가 MAE (%p)', 'RMSE (%p)', 'R²', '학습 MAE (%p)', '총급여 중요도', '고령비율 중요도']}
      rows={rows.map(r => [r.model, number(r.mae), number(r.rmse), number(r.r2), number(r.train_mae), number(r.importance.log_income), number(r.importance.aged_ratio)])} />
    <figure className="mt-5 max-w-xl">
      <figcaption className="font-semibold">변수 순열 중요도 (%p)</figcaption>
      <div aria-hidden="true" className="mt-2 space-y-2">
        {rows.map(row => <div key={row.model} className="grid grid-cols-[7rem_1fr] items-center gap-2 text-xs">
          <span>{row.model}</span>
          <div className="relative space-y-0.5 before:absolute before:inset-y-0 before:left-1/2 before:border-l before:border-slate-400">
            {Object.values(row.importance).map((value, index) => {
              const width = Math.abs(value) / importanceRange * 50
              return <div key={index} className="relative h-2" title={`${index === 0 ? '총급여' : '고령비율'} ${number(value)}`}>
                <span className={`absolute h-full rounded ${index === 0 ? 'bg-brand-700' : 'bg-blue-600'}`}
                  style={{ width: `${width}%`, left: `${value < 0 ? 50 - width : 50}%` }} />
              </div>
            })}
          </div>
        </div>)}
      </div>
      <p className="mt-2 text-xs text-muted">각 모형의 위 막대는 총급여, 아래 막대는 고령비율입니다. 가운데 선은 0입니다.</p>
    </figure>
    <p className="mt-3 text-sm text-muted">MAE는 평균 절대오차입니다. 변수 중요도는 평가 데이터에서 해당 변수의 값을 섞었을 때 늘어난 MAE입니다. 이 평가는 같은 시점의 지역 자료를 대상으로 했습니다.</p>
  </>
}

const colors = ['#047857', '#1d4ed8', '#a16207', '#a21caf']
function Clusters() {
  const { diagnostics, points, profiles, pca_variance: variance } = report.clusters
  const [selected, setSelected] = useState('all')
  const filtered = selected === 'all' ? points : points.filter(p => p.group === Number(selected))
  const xExtent = Math.max(...points.map(p => Math.abs(p.pc1)))
  const yExtent = Math.max(...points.map(p => Math.abs(p.pc2)))
  return <>
    <p className="text-sm text-muted">K-means 4개 군집을 기존 해석과의 비교 기준으로 사용합니다. ARI는 두 군집 배정의 일치도를 나타내며 1이면 같습니다.</p>
    <Table title="군집 수별 성능과 안정성" headings={['군집 수', '군집 내 제곱합', '실루엣', 'Davies–Bouldin', 'Calinski–Harabasz', '초기값 ARI', '부트스트랩 ARI']}
      rows={diagnostics.map(d => [d.k, number(d.inertia), number(d.silhouette), number(d.davies_bouldin), number(d.calinski_harabasz), number(d.seed_ari_median), number(d.bootstrap_ari_median)])} />
    <p className="my-3 text-sm">기존 4개 군집과 ARI {number(report.clusters.legacy_ari)} · Ward 군집과 ARI {number(report.clusters.ward_ari)}</p>
    <label>군집 선택 <select className={selectStyle} value={selected} onChange={e => setSelected(e.target.value)}>
      <option value="all">전체</option>{profiles.map(p => <option key={p.group} value={p.group}>군집 {p.group + 1}</option>)}
    </select></label>
    <svg viewBox="0 0 480 280" role="img" aria-label="주성분 분석 산점도. 좌표와 소속 군집은 아래 표에서 확인할 수 있습니다." className="my-4 w-full max-w-2xl rounded-xl bg-subtle">
      <path d="M 20 140 H 460 M 240 18 V 262" stroke="#94a3b8" />
      <text x="28" y="26" fontSize="13">PC2 ({number(variance[1] * 100)}%)</text>
      <text x="365" y="263" fontSize="13">PC1 ({number(variance[0] * 100)}%)</text>
      {filtered.map(p => <circle key={`${p.sido}/${p.sigungu}`} cx={240 + p.pc1 / xExtent * 200}
        cy={140 - p.pc2 / yExtent * 105} r="4" fill={colors[p.group]} opacity=".8">
        <title>{p.sido} {p.sigungu} · 군집 {p.group + 1} · PC1 {number(p.pc1)} · PC2 {number(p.pc2)}</title>
      </circle>)}
    </svg>
    <Table title="군집별 표준화 평균" headings={['군집', '지역 수', ...report.clusters.features.map(label)]}
      rows={profiles.map(p => [p.group + 1, p.n, ...Object.values(p.z).map(number)])} />
    <details className="mt-4"><summary className="cursor-pointer font-medium">지역별 PCA 좌표</summary>
      <Table title="주성분 좌표" headings={['지역', '군집', 'PC1', 'PC2']}
        rows={filtered.map(p => [`${p.sido} ${p.sigungu}`, p.group + 1, number(p.pc1), number(p.pc2)])} />
    </details>
  </>
}

const quadrant: Record<string, string> = { HH: '높음–높음', HL: '높음–낮음', LH: '낮음–높음', LL: '낮음–낮음' }
const quadrantColor: Record<string, string> = { HH: '#b91c1c', HL: '#a16207', LH: '#047857', LL: '#1d4ed8' }
function Spatial({ outcome }: { outcome: Outcome }) {
  const [kind, setKind] = useState<'observed' | 'residual'>('residual')
  const [selected, setSelected] = useState('')
  const paths = useMemo(() => {
    const path = geoPath(geoMercator().fitExtent([[8, 8], [382, 300]], gangwonGeo))
    return gangwonGeo.features.map(f => ({ name: f.properties.name, d: path(f) ?? undefined }))
  }, [])
  const measure = report.spatial.measures[`${outcome}_${kind}`]
  const regions = report.spatial.regions
  const local = new Map(regions.map((r, i) => [r.name, measure?.local[i]]))
  if (!measure) return <p>공간 통계를 산출할 수 없는 경계 연결 상태입니다.</p>
  return <>
    <label>분석 값 <select className={selectStyle} value={kind} onChange={e => setKind(e.target.value === 'residual' ? 'residual' : 'observed')}>
      <option value="residual">회귀 잔차</option><option value="observed">관측값</option>
    </select></label>
    <p className="mt-3">Global Moran’s I {number(measure.i)} · p {probability(measure.p)} · 보정 p {probability(measure.holm_p)}</p>
    <p className="my-2 text-sm text-muted">경계선을 공유하는 강원 시군을 이웃으로 삼았습니다. 회색은 Holm 보정 후 p가 0.05 이상인 지역입니다. 경계는 2013년 기준입니다.</p>
    <label>지도 지역 <select className={selectStyle} value={selected} onChange={e => setSelected(e.target.value)}>
      <option value="">전체</option>{regions.map(r => <option key={r.name}>{r.name}</option>)}
    </select></label>
    <svg viewBox="0 0 390 308" role="img" aria-label="강원 지역별 Local Moran 결과. 상세 값은 아래 표에서 확인할 수 있습니다." className="my-3 w-full max-w-lg rounded-xl bg-subtle">
      {paths.map(p => {
        const m = local.get(p.name)
        return <path key={p.name} d={p.d} fill={m && m.holm_p < 0.05 ? quadrantColor[m.quadrant] : '#cbd5e1'}
          stroke={p.name === selected ? '#065f46' : 'white'} strokeWidth={p.name === selected ? 3 : 1}>
          <title>{p.name} · {m && `${quadrant[m.quadrant]} · I ${number(m.i)} · 보정 p ${probability(m.holm_p)}`}</title>
        </path>
      })}
    </svg>
    <Table title="강원 시군의 공간 자기상관" headings={['시군', '경계 코드', '이웃 시군', '사분면', 'Local I', '보정 p']}
      rows={regions.filter(r => !selected || r.name === selected).map(r => {
        const m = local.get(r.name)
        return [r.name, r.legacy_code, r.neighbors.join(', '), m ? quadrant[m.quadrant] : '—', m ? number(m.i) : '—', m ? probability(m.holm_p) : '—']
      })} />
  </>
}

function Regions({ initial }: { initial: string | null }) {
  const found = report.regions.findIndex(r => r.gangwon && r.sigungu === initial)
  const [a, setA] = useState(found < 0 ? report.regions.findIndex(r => r.gangwon) : found)
  const [b, setB] = useState(-1)
  const [scenario, setScenario] = useState<'expanded' | 'reference' | 'strict'>('reference')
  const rows = b < 0 || a === b ? [report.regions[a]] : [report.regions[a], report.regions[b]]
  return <>
    <div className="flex flex-wrap gap-3">
      {([[a, setA], [b, setB]] as const).map(([value, setter], i) => <label key={i}>지역 {i + 1}{' '}
        <select className={selectStyle} value={value} onChange={e => setter(Number(e.target.value))}>
          {i === 1 && <option value={-1}>비교 지역 선택</option>}
          {report.regions.map((r, index) => <option key={index} value={index}>{r.sido} {r.sigungu}</option>)}
        </select></label>)}
    </div>
    <Table title="조사 관측값과 회귀 기대값 (% 또는 %p)" headings={['지역', '지표', '관측', '기대', '차이', '조사 표준오차', '조사 근사 95% 구간', '총급여 기여', '고령비율 기여']}
      rows={rows.flatMap(r => INDICATORS.map(k => {
        const e = r.estimates[k]
        return [r.sigungu, label(k), number(e.observed), number(e.expected), number(e.difference),
          number(e.survey_se), e.survey_ci_approx.map(number).join(' ~ '),
          number(e.contributions.log_income), number(e.contributions.aged_ratio)]
      }))} />
    <p className="my-3 text-sm text-muted">조사 구간은 원자료 표준오차로 계산한 정규 근사입니다. 모형과 관측값의 차이에 대한 신뢰구간은 제공하지 않습니다. 기여도는 전국 평균을 기준으로 한 모형의 계산 항입니다.</p>
    <label>후보 선정 기준 <select className={selectStyle} value={scenario}
      onChange={e => setScenario(e.target.value === 'strict' ? 'strict' : e.target.value === 'expanded' ? 'expanded' : 'reference')}>
      <option value="expanded">확대 · 상위 30% 또는 잔차 0.75</option>
      <option value="reference">기준 · 상위 25% 또는 잔차 1</option>
      <option value="strict">엄격 · 상위 20% 또는 잔차 1.25</option>
    </select></label>
    <Table title="강원 보건 프로그램 검토 후보" headings={['시군', '프로그램', '전국 분포 기준', '회귀 잔차 기준']}
      rows={rows.flatMap(r => r.programs
        .filter(p => p.triggers[scenario].high_rate || p.triggers[scenario].high_residual)
        .sort((first, second) => {
          const score = (p: typeof first) => Number(p.triggers[scenario].high_rate) + Number(p.triggers[scenario].high_residual)
          return score(second) - score(first) || r.estimates[second.indicator as Outcome].residual_z - r.estimates[first.indicator as Outcome].residual_z
        })
        .map(p => [r.sigungu, p.title, p.triggers[scenario].high_rate ? '충족' : '미충족', p.triggers[scenario].high_residual ? '충족' : '미충족']))} />
    <p className="mt-3 text-sm text-muted">두 기준을 모두 충족한 후보를 먼저 표시합니다. 임계값은 정책 검토용 기준입니다. 효과 검증에는 별도의 사업 평가가 필요합니다.</p>
  </>
}

export default function AnalysisPage() {
  useDocumentTitle('분석 상세')
  const [params] = useSearchParams()
  const [outcome, setOutcome] = useState<Outcome>('smoking')
  const [tab, setTab] = useState(params.has('region') ? 'regions' : 'statistics')
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(report)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'todoc-analysis-v2.json'
    a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <>
    <PageHeader eyebrow="분석 v2" title="분석 상세"
      description="전국 시군구의 2025년 연령표준화율과 강원 지역의 공간 분석을 살펴봅니다."
      aside={<button type="button" onClick={download} className="shrink-0 rounded-xl bg-brand-700 px-4 py-2 font-semibold text-white">분석 결과 JSON 다운로드</button>} />
    <Tabs.Root value={tab} onValueChange={setTab}>
      <Tabs.List aria-label="분석 상세 메뉴" className="mb-4 flex flex-wrap gap-1 rounded-xl bg-white p-1 ring-1 ring-line">
        {tabs.map(([value, name]) => <Tabs.Trigger key={value} value={value} className={tabStyle}>{name}</Tabs.Trigger>)}
      </Tabs.List>
      <Card className="min-w-0 space-y-3 p-4 sm:p-6">
        {!['clusters', 'regions'].includes(tab) && <label>건강지표 <select className={selectStyle} value={outcome}
          onChange={e => setOutcome(outcomes.find(k => k === e.target.value) ?? 'smoking')}>
          {outcomes.map(k => <option key={k} value={k}>{label(k)}</option>)}
        </select></label>}
        <Tabs.Content value="statistics"><Diagnostics outcome={outcome} /></Tabs.Content>
        <Tabs.Content value="models"><Models outcome={outcome} /></Tabs.Content>
        <Tabs.Content value="clusters"><Clusters /></Tabs.Content>
        <Tabs.Content value="spatial"><Spatial outcome={outcome} /></Tabs.Content>
        <Tabs.Content value="regions"><Regions initial={params.get('region')} /></Tabs.Content>
        <details className="border-t border-line pt-3 text-sm text-muted">
          <summary className="cursor-pointer font-semibold text-ink">자료와 해석의 한계</summary>
          <p className="mt-2">2024년 귀속 연말정산 평균 총급여는 신고 근로자의 과세대상 급여입니다. 건강과 인구 자료는 2025년 기준입니다. 연령표준화율은 공통 연령 구조를 적용한 비교용 비율입니다. 지역 단위 횡단면 자료로 개인 위험, 인과관계, 미래 건강 상태를 판단할 수 없습니다.</p>
        </details>
      </Card>
    </Tabs.Root>
  </>
}
