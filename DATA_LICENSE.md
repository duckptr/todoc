# DATA_LICENSE — 데이터·자산별 출처와 이용조건

코드의 MIT 라이선스(`LICENSE`)는 아래 자료에는 **적용되지 않습니다**. 이 저장소가 아래 자료에 별도의 라이선스를 부여하지 않습니다.

- 기록일: 2026-12-07
- 원칙: 원문(이용약관, 공공누리 표시, 저장소 LICENSE)을 직접 확인한 항목만 "확인"으로 적습니다. 확인 전에는 **미확인**으로 두고 추측으로 채우지 않습니다.

| 자료 | 저장소 위치 | 원 출처 | 이용조건 | 수정 | 재배포 | 상태 |
|---|---|---|---|---|---|---|
| 지역사회건강조사 시군구 지표 4종 (흡연, 비만, 고혈압, 당뇨) 2025 | `data/raw/*_2025.csv` | 질병관리청 / KOSIS 국가통계포털 | 미확인 | 미확인 | 미확인 | **미확인** |
| 시·군·구별 근로소득 연말정산 신고현황(주소지) 2024년 귀속 | `data/raw/income_by_residence.xlsx` | 국세청 국세통계포털(TASIS) | 미확인 | 미확인 | 미확인 | **미확인** |
| 주민등록연앙인구 (시군구, 시도) | `data/raw/population_*.csv` | 행정안전부 / KOSIS | 미확인 | 미확인 | 미확인 | **미확인** |
| 가공 데이터·분석 산출물 | `data/processed/`, `analysis/output/`, `web/src/data/*.json` (지도 제외) | 위 원자료를 이 저장소 코드로 가공 | 원자료 조건을 따름 | — | — | 원자료 확인 후 결정 |
| 강원 시군 경계 GeoJSON (KOSTAT 2013 기준) | `web/src/data/gangwon.geo.json` | southkorea/southkorea-maps (GitHub), 원 경계는 통계청 | 미확인 | 미확인 | 미확인 | **미확인** |
| todoc 로고 | `web/public/*.svg`, `web/src/components/Logo.tsx`의 도형 | 팀 로고 원안을 SVG로 다시 그림 | 팀 내부 자산, 권리 범위 미확인 | — | — | **미확인** |
| 웹폰트 나눔스퀘어라운드, Nunito | npm 패키지 (`@kfonts/nanum-square-round`, `@fontsource/nunito`) | 네이버 / Google Fonts | 각 패키지 라이선스 (OFL 계열로 알려져 있으나 원문 미확인) | — | — | **미확인** |

## 확인 방법 (다음 작업)
1. KOSIS: 각 통계표 화면의 공공누리 유형 표시와 KOSIS 이용약관을 확인합니다.
2. TASIS: 국세통계포털 이용안내, 저작권 정책을 확인합니다.
3. southkorea-maps: 저장소 LICENSE 파일과 원 경계 데이터(통계청)의 이용조건을 확인합니다.
4. 폰트: 각 npm 패키지의 LICENSE 파일을 확인합니다.
5. 확인 결과(확인일, 근거 URL, 공공누리 유형)를 위 표에 적습니다.
