import { meta } from '../data'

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

export default function SourcesPage() {
  return (
    <>
      <h1 className="page-title">데이터 출처와 한계</h1>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>데이터</th><th>기관</th><th>시점</th><th>규모·산출</th></tr>
          </thead>
          <tbody>
            {SOURCES.filter((s) => meta.has_aged_ratio || !s.name.includes('연앙인구')).map((s) => (
              <tr key={s.name}>
                <td><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></td>
                <td>{s.org}</td>
                <td>{s.year}</td>
                <td>{s.scale}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="section">
        <h2>분석의 한계</h2>
        <ul className="note">
          <li>지역 단위 분석이므로 결과를 개인에게 적용할 수 없습니다(생태학적 오류).</li>
          <li>한 시점 자료라 인과관계가 아닌 상관관계만 보여줍니다.</li>
          <li>건강지표는 2025년, 소득은 공개된 최신 자료인 2024년 귀속분으로 1년 시차가 있습니다.</li>
          <li>국세청은 연말정산 급여에 신규입사·중도퇴사자가 포함돼 급여 수준 지표로 쓰기에 한계가 있다고 밝히고 있습니다. 근로소득만 반영하므로 자영업·농업 소득 비중이 큰 농촌 지역의 소득 수준은 다르게 나타날 수 있습니다.</li>
          <li>비만율은 자가보고 키·몸무게로 산출해 실제보다 낮게 추정될 수 있습니다.</li>
          <li>예측 대비 차이의 원인(보건사업, 생활문화, 의료 접근성 등)은 이 데이터로 확인할 수 없고 가설 수준입니다.</li>
        </ul>
      </section>
    </>
  )
}
