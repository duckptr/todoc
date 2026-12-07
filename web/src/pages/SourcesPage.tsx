import { meta } from '../data'
import { Card, CardHeader } from '../components/ui/Card'
import PageHeader from '../components/ui/PageHeader'
import useDocumentTitle from '../lib/useDocumentTitle'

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
        eyebrow="데이터 출처 · 방법 · 한계"
        title="데이터 출처와 한계"
        description="모든 수치는 아래 공공데이터를 저장소의 분석 스크립트로 처리한 결과이며, 같은 원자료로 다시 실행하면 동일하게 재현됩니다."
      />

      <Card aria-labelledby="src-title">
        <CardHeader id="src-title" title="원자료" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-[13.5px]">
            <thead>
              <tr className="border-b border-line bg-subtle/60 text-left text-[12px] text-muted">
                <th className="px-5 py-2.5 font-medium sm:px-6">데이터</th>
                <th className="px-3 py-2.5 font-medium">기관</th>
                <th className="px-3 py-2.5 font-medium">시점</th>
                <th className="px-5 py-2.5 font-medium sm:px-6">규모·산출</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line align-top">
              {SOURCES.filter((s) => meta.has_aged_ratio || !s.name.includes('연앙인구')).map((s) => (
                <tr key={s.name} className="transition-colors duration-150 hover:bg-subtle/70">
                  <td className="max-w-[340px] px-5 py-3.5 sm:px-6">
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-accent"
                    >
                      {s.name}
                    </a>
                  </td>
                  <td className="px-3 py-3.5 text-ink-2">{s.org}</td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-ink-2">{s.year}</td>
                  <td className="max-w-[360px] px-5 py-3.5 leading-relaxed text-muted sm:px-6">{s.scale}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:mt-5 lg:grid-cols-2 lg:gap-5">
        <Card aria-labelledby="method-title">
          <CardHeader id="method-title" title="분석 방법" />
          <dl className="divide-y divide-line px-5 sm:px-6">
            {METHODS.map(([t, d]) => (
              <div key={t} className="-mx-2 grid gap-1 rounded-md px-2 py-3 transition-colors duration-150 hover:bg-subtle/70 sm:grid-cols-[7.5em_1fr] sm:gap-4">
                <dt className="text-[13.5px] font-semibold text-ink">{t}</dt>
                <dd className="text-[13.5px] leading-relaxed text-ink-2">{d}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card aria-labelledby="limit-title">
          <CardHeader id="limit-title" title="분석의 한계" />
          <ul className="space-y-2.5 px-5 py-4 sm:px-6">
            {LIMITS.map((l) => (
              <li key={l} className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink-2">
                <span aria-hidden className="mt-[9px] size-1.5 shrink-0 rounded-full bg-muted" />
                {l}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
