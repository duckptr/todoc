import { meta } from '../data'
import { Card, CardHeader } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import useDocumentTitle from '../lib/useDocumentTitle'
import { ArrowRight, Building2, CalendarDays, Database, ExternalLink, FileCode2, FlaskConical, ShieldCheck, TriangleAlert, Workflow } from 'lucide-react'

const SOURCES = [
  {
    name: '지역사회건강조사: 시·군·구별 현재흡연율, 비만율(자가보고), 고혈압 진단 경험률(30세 이상), 당뇨병 진단 경험률(30세 이상)',
    org: '질병관리청, KOSIS 국가통계포털',
    year: '2025년 조사',
    scale: '전국 258개 보건소, 시군구당 약 900명 (만 19세 이상 약 23만 명). 표준화율(2005년 추계인구 기준) 사용',
    url: 'https://kosis.kr',
  },
  {
    name: '4-2-15 시·군·구별 근로소득 연말정산 신고현황(주소지)',
    org: '국세청 국세통계포털(TASIS)',
    year: '2024년 귀속',
    scale: '전국 시군구, 근로소득 연말정산 신고 인원 약 2,100만 명. 과세대상근로소득(총급여) ÷ 인원',
    url: 'https://tasis.nts.go.kr',
  },
  {
    name: '시군구/성/연령(5세)별 주민등록연앙인구',
    org: '행정안전부, KOSIS 국가통계포털',
    year: '2025년',
    scale: '전국 시군구, 65세 이상 인구 ÷ 전체 인구',
    url: 'https://kosis.kr',
  },
  {
    name: '시군구 경계 GeoJSON (southkorea-maps, KOSTAT 2013 기준)',
    org: 'southkorea/southkorea-maps (GitHub)',
    year: '2013년 경계',
    scale: '강원 18개 시군 (2013년 이후 시군 경계 변동 없음)',
    url: 'https://github.com/southkorea/southkorea-maps',
  },
]

const LIMITS = [
  '지역 단위 분석이므로 결과를 개인에게 적용할 수 없습니다(생태학적 오류).',
  '한 시점 자료라 인과관계가 아닌 상관관계만 보여줍니다.',
  '건강지표는 2025년, 소득은 공개된 최신 자료인 2024년 귀속분으로 1년 시차가 있습니다.',
  '국세청은 연말정산 급여에 신규입사·중도퇴사자가 포함돼 급여 수준 지표로 쓰기에 한계가 있다고 밝히고 있습니다. 근로소득만 반영하므로 자영업·농업 소득 비중이 큰 농촌 지역의 소득 수준은 다르게 나타날 수 있습니다.',
  '비만율은 자가보고 키·몸무게로 산출해 실제보다 낮게 추정될 수 있습니다.',
  '예측 대비 차이의 원인(보건사업, 생활문화, 의료 접근성 등)은 이 데이터로 확인할 수 없고 가설 수준입니다.',
]

const METHODS = [
  ['상관분석', '4개 건강지표와 소득·고령인구비율 간 Pearson·Spearman 상관 (화면에는 Pearson 표시)'],
  ['회귀 잔차', `건강지표 ~ log(1인당 총급여) + 고령인구비율 (OLS, 전국 ${meta.n_regions}개 시군구). 표준화 잔차가 양수면 예측보다 나쁨`],
  ['K-means 군집', '6개 변수를 표준화한 뒤 k=4 (실루엣 점수 함께 제시)'],
  ['프로그램 매칭', '지표가 전국 상위 25%이거나 표준화 잔차가 1 이상이면 해당 지표의 프로그램을 검토 후보로 제시'],
  ['건강부담지수', '4개 지표 z-score의 평균'],
]

export default function SourcesPage() {
  useDocumentTitle('데이터 출처')
  return (
    <>
      <PageHeader
        icon={Database}
        eyebrow="데이터 출처 · 방법 · 한계"
        title="데이터 출처와 한계"
        description="모든 수치는 아래 공공데이터를 저장소의 분석 스크립트로 처리한 결과이며, 같은 원자료로 다시 실행하면 동일하게 재현됩니다."
      />

      {/* 재현 경로 */}
      <section aria-label="재현 경로" className="hero rounded-[var(--radius-card)] p-6 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-md">
            <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold tracking-[0.06em] text-brand-200 uppercase">
              <ShieldCheck size={14} aria-hidden /> 재현 가능한 분석
            </p>
            <h2 className="mt-2 text-[20px] font-bold leading-snug">화면의 모든 수치는 원자료에서 다시 만들 수 있습니다</h2>
          </div>
          <ol className="flex flex-wrap items-center gap-2 text-[13px] font-semibold">
            {[
              { icon: Database, t: '원자료', d: 'data/raw (읽기 전용)' },
              { icon: FileCode2, t: '분석 스크립트', d: 'analysis/*.py' },
              { icon: FlaskConical, t: '산출물', d: 'JSON → 이 화면' },
            ].map(({ icon: Icon, t, d }, i) => (
              <li key={t} className="flex items-center gap-2">
                {i > 0 && <ArrowRight size={16} className="text-brand-300" aria-hidden />}
                <span className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3.5 py-2.5 ring-1 ring-white/15 backdrop-blur">
                  <Icon size={17} className="text-brand-200" aria-hidden />
                  <span>
                    <span className="block leading-tight">{t}</span>
                    <span className="num block text-[11px] font-medium text-brand-100/75">{d}</span>
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <h2 id="src-title" className="mt-8 flex items-center gap-2 text-[16px] font-bold text-ink">
        <Database size={17} className="text-brand-700" aria-hidden /> 원자료
      </h2>
      <ul aria-labelledby="src-title" className="stagger mt-3 grid gap-4 md:grid-cols-2">
        {SOURCES.filter((s) => meta.has_aged_ratio || !s.name.includes('연앙인구')).map((s) => (
          <li key={s.name} className="card lift group flex flex-col rounded-[var(--radius-card)] border border-line p-5">
            <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-brand-800 ring-1 ring-brand-100">
                <Building2 size={12} aria-hidden />
                {s.org}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-2.5 py-1 text-ink-2">
                <CalendarDays size={12} aria-hidden />
                {s.year}
              </span>
            </div>
            <a
              href={s.url}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-start gap-1.5 text-[14.5px] font-bold leading-snug text-ink decoration-brand-300 underline-offset-[3px] hover:text-brand-800 hover:underline"
            >
              {s.name}
              <ExternalLink size={14} className="mt-[3px] shrink-0 text-muted transition-colors group-hover:text-brand-700" aria-hidden />
            </a>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{s.scale}</p>
          </li>
        ))}
      </ul>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-7" aria-labelledby="method-title">
          <CardHeader id="method-title" icon={Workflow} title="분석 방법" />
          <ol className="px-5 py-4 sm:px-6">
            {METHODS.map(([t, d], i) => (
              <li key={t} className="group relative flex gap-4 pb-4 last:pb-0">
                {i < METHODS.length - 1 && <span aria-hidden className="absolute left-[15px] top-8 bottom-0 w-px bg-line" />}
                <span className="num relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-[12.5px] font-bold text-brand-700 ring-1 ring-brand-200 transition-colors duration-200 group-hover:bg-brand-600 group-hover:text-white">
                  {i + 1}
                </span>
                <div className="pt-1">
                  <p className="text-[14px] font-bold text-ink">{t}</p>
                  <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-2">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>

        <Card className="lg:col-span-5" aria-labelledby="limit-title">
          <CardHeader id="limit-title" icon={TriangleAlert} title="분석의 한계" />
          <ul className="space-y-2 px-4 py-4 sm:px-5">
            {LIMITS.map((l) => (
              <li key={l} className="flex gap-3 rounded-xl px-2 py-1.5 text-[13.5px] leading-relaxed text-ink-2 transition-colors duration-150 hover:bg-subtle/70">
                <TriangleAlert size={15} aria-hidden className="mt-[3px] shrink-0 text-amber-600" />
                {l}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
