# ToDoc · 강원 건강격차 지도

[![Live Demo](docs/badges/live-demo.svg)](https://todoc-chorongs-projects.vercel.app/)
![Python 3.12, React 19, TypeScript 5.8, MapLibre GL JS 6](docs/badges/technology.svg)

[공식 웹사이트 바로가기](https://todoc-chorongs-projects.vercel.app/) · [종합 보고서](docs/FINAL_REPORT.md) · [분석 방법](docs/ANALYSIS_REPORT.md) · [모형 평가](docs/MODEL_COMPARISON.md) · [검증 기록](docs/VALIDATION_REPORT.md)

![강원 시군 건강부담을 표시한 ToDoc 3D 지도](docs/screenshots/current/01-map-3d.png)

> 공식 운영 사이트는 기말 제출용 배포입니다. 이 브랜치에서 소개하는 회귀 진단, 모형 평가, 군집 안정성·PCA, 공간 분석, 지역 비교와 JSON 다운로드는 로컬 실행 시 확인할 수 있습니다. 아래 분석 화면은 이 브랜치의 로컬 빌드에서 촬영했습니다.

## 연구 배경과 목적

ToDoc은 전국 시군구의 건강지표와 지역 사회경제 지표를 함께 살펴보고, 강원특별자치도 시군의 보건사업 검토에 필요한 근거를 제공하는 공공보건 데이터 분석 프로젝트입니다. 전국 229개 시군구의 자료로 지역 평균 총급여와 고령인구비율이 비슷할 때의 건강지표 수준을 추정하고, 강원 18개 시군의 관측값이 그 기대 수준과 얼마나 다른지 살펴봅니다.

강원은 태백산맥을 경계로 동해안의 영동과 내륙의 영서가 나뉘며, 산지·분지·해안에 시군이 걸쳐 있습니다. 보건 수요를 검토할 때 도 평균과 함께 시군별 지표와 이웃 관계를 살펴볼 이유가 있습니다. 지형 및 의료 접근성은 이 연구의 모형 변수에 포함되지 않았습니다. [강원특별자치도 위치·기후](https://state.gwd.go.kr/portal/introduce/situation)

## 주요 기능

- **강원 지도** — 건강지표와 건강부담 잔차를 시군별로 탐색합니다. 2D·3D 전환, 툴팁, 키보드 지역 선택, WebGL 미지원 시 SVG 대체 지도를 제공합니다. 상세 내용은 데스크톱의 Drawer와 모바일의 Bottom Sheet에서 확인할 수 있습니다. 3D 입체 높이는 시각 효과입니다.
- **전국 비교와 지역 유형** — 산점도로 지역 총급여와 건강지표의 관계를 살펴보고, 군집 프로필과 강원 시군의 유형을 확인합니다.
- **분석 상세** — 회귀 진단, 모형 성능·순열 중요도, 군집 안정성과 PCA, 강원 공간 지도, 지역 간 지표 비교를 제공합니다. 차트의 데이터 표와 분석 결과 JSON 다운로드를 지원합니다.
- **보건 프로그램 검토** — 흡연·비만·고혈압·당뇨 지표별 선정 근거와 기준을 강화하거나 완화했을 때의 후보 변화를 확인합니다.

## 기술 스택

| 계층 | 구성 |
|---|---|
| 분석 | Python 3.12, pandas, NumPy, SciPy, statsmodels, scikit-learn, openpyxl, threadpoolctl |
| 웹 | TypeScript, React, React Router, Vite, Tailwind CSS, Radix UI, Lucide |
| 지도·시각화 | MapLibre GL JS, D3, SVG, GeoJSON |
| 검증 | Ruff, pytest, ESLint, TypeScript, Vitest, Playwright, GitHub Actions |
| 제공 방식 | 정적 웹 애플리케이션, Vercel 운영 사이트 |

## 시스템 아키텍처

```mermaid
flowchart LR
    Data["저장소 원자료<br/>CSV · Excel"] --> Python["Python 전처리·분석"]
    Map["강원 경계 GeoJSON"] --> Python
    Python --> JSON["분석 산출물<br/>JSON · CSV"]
    JSON --> Web["React · TypeScript<br/>대시보드"]
    Map --> Web
    Web --> View["MapLibre 3D · SVG 지도<br/>차트 · 표 · JSON 다운로드"]
```

### 데이터와 품질 검증

| 출처 | 기준 | 범위 및 변수 |
|---|---|---|
| 질병관리청 지역사회건강조사 · KOSIS | 2025년 | 전국 분석 대상 229개 시군구의 현재흡연율, 자가보고 비만율, 30세 이상 고혈압·당뇨병 진단경험률. 연령표준화율·표준오차·조사 인원 |
| 국세청 TASIS 근로소득 연말정산 신고현황 4-2-15 | 2024년 귀속 | 주소지별 신고 근로자의 과세대상 총급여, 신고 인원 및 1인당 평균 총급여 |
| 행정안전부 주민등록연앙인구 · KOSIS | 2025년 | 시군구 인구와 65세 이상 인구 비율 |
| KOSTAT 경계 · southkorea-maps | 2013년 | 강원 18개 시군 폴리곤, 한국어 지명과 기존 경계 코드 |

건강지표에서 시군구 소계의 연령표준화율을 추출하고, 신고 인원과 총급여에서 평균 급여를 계산하며, 연령별 인구를 집계해 고령인구비율을 구합니다. 연령표준화율은 공통 연령 구조를 적용한 비교 지표입니다. 조율은 해당 지역의 실제 연령 구성을 반영합니다.

시도와 시군구 이름을 함께 키로 사용해 동명 행정구역을 구분합니다. 사용한 6개 표가 각각 분석 대상 229개 지역과 일치했고, 가공 데이터의 결측 및 복합 키 중복은 각각 0건입니다. 원자료 SHA-256과 입력·산출물 재현성을 테스트합니다. [원자료 매니페스트](data/raw/MANIFEST.json) · [데이터 이용조건](DATA_LICENSE.md)

### 분석 파이프라인

```mermaid
flowchart TD
    Check["원자료 체크섬·필드 확인"] --> Merge["정규화·시군구 단위 병합"]
    Merge --> Stats["기술통계·상관·OLS 진단"]
    Merge --> CV["중첩 교차검증·순열 중요도"]
    Merge --> Cluster["표준화·군집 안정성·PCA"]
    Stats --> Space["강원 관측값·잔차 Moran 검정"]
    Stats --> Programs["지역별 기대값·보건 프로그램 근거"]
    CV --> Output["분석 화면과 다운로드"]
    Cluster --> Output
    Space --> Output
    Programs --> Output
```

## 분석 방법과 주요 결과

### 통계와 회귀

Pearson·Spearman 상관에 Holm 다중검정 보정을 적용하고, 로그 평균 총급여 및 고령인구비율을 설명변수로 OLS 기대값을 계산합니다. 건강부담지수는 네 지표를 전국 표본의 평균·표준편차로 표준화한 뒤 동일 가중으로 평균합니다. 모형 진단은 HC3 강건 표준오차와 계수 신뢰구간, Breusch–Pagan 이분산 검정, VIF, Cook 거리와 영향점 제외 민감도, 스튜던트화 잔차를 포함합니다. 지표별 관측값의 조사 구간은 원자료 표준오차를 사용한 95% 정규 근사입니다.

건강부담 OLS의 결정계수는 **0.349**, 수정 결정계수는 **0.343**입니다. 네 조사 지표의 로그 총급여 기울기는 모두 음수였고, 해당 기울기의 HC3 Holm 보정 p값은 모두 0.05 미만이었습니다. 고령인구비율은 네 지표 모두 같은 보정 기준에서 유의하지 않았습니다. 강원 18곳 중 15곳의 건강부담 잔차가 양수였으며, 가장 높은 값은 인제군 **+2.300 표준편차**였습니다. 지역 단위 연관성과 모형 대비 차이를 나타냅니다. [분석 보고서](docs/ANALYSIS_REPORT.md)

### 머신러닝 평가와 모형 선택

외부 5겹·내부 3겹의 중첩 교차검증을 무작위 분할과 시도 그룹 분리로 각각 시행했습니다. 표준화와 하이퍼파라미터 선택은 학습 자료 안에서 수행했습니다. 다음은 시도 그룹 분리 결과입니다. 각 셀은 **MAE / RMSE / R²** 순이며, 두 오차의 단위는 %p입니다.

| 모형 | 흡연 | 비만 | 고혈압 | 당뇨병 |
|---|---:|---:|---:|---:|
| OLS | 2.474 / 3.032 / 0.242 | 3.251 / 4.037 / 0.145 | 1.988 / 2.429 / 0.082 | 1.143 / 1.434 / 0.200 |
| Ridge | 2.464 / 3.023 / 0.247 | 3.276 / 4.061 / 0.135 | 1.985 / 2.428 / 0.083 | 1.143 / 1.433 / 0.201 |
| Lasso | 2.462 / 3.027 / 0.245 | 3.375 / 4.202 / 0.074 | 1.959 / 2.421 / 0.089 | 1.141 / 1.430 / 0.204 |
| Elastic Net | 2.494 / 3.043 / 0.236 | 3.353 / 4.181 / 0.083 | 1.965 / 2.430 / 0.081 | 1.134 / 1.419 / 0.217 |
| Random Forest | 2.580 / 3.197 / 0.157 | 3.364 / 4.151 / 0.096 | 2.051 / 2.532 / 0.003 | 1.166 / 1.455 / 0.176 |
| Gradient Boosting | 2.625 / 3.250 / 0.129 | 3.241 / 4.028 / 0.149 | 2.016 / 2.468 / 0.052 | 1.173 / 1.464 / 0.166 |

시도 그룹 분리에서 지표별 최저 MAE 모형은 달랐고, OLS보다 낮은 폭은 모두 0.03%p 이내였습니다. 오차 개선의 크기와 일관성, 지역별 기대값 설명 가능성을 고려하여 **OLS를 기준 모형으로 채택**했습니다. [전체 모형 비교](docs/MODEL_COMPARISON.md)

### 군집과 PCA

건강지표 4개, 로그 평균 총급여, 고령인구비율을 표준화한 뒤 K-means의 군집 수 2~7개를 비교했습니다. 2개 군집의 실루엣 점수는 **0.306**, 부트스트랩 조정 랜드 지수(ARI) 중앙값은 **0.906**입니다. 분석 상세는 지역의 이질성을 세분해 살펴보는 4개 군집 결과를 제공하며, 해당 값은 각각 **0.212**, **0.630**입니다. 군집 배정의 불확실성을 함께 읽어야 합니다. PCA의 첫 두 축은 각각 **53.9%**, **15.3%**의 분산을 설명합니다. [군집 진단과 공간 분석 상세](docs/FINAL_REPORT.md)

### GIS와 공간 자기상관

강원 시군의 좌표·링과 지명 매칭을 검증하고, 실제 경계 선분을 공유하는 34개 시군 쌍을 연결했습니다. 관측값과 회귀 잔차에 Global 및 Local Moran’s I를 적용하고 999회 순열 검정과 Holm 보정을 수행했습니다. 당뇨병 진단경험률 잔차의 Global I는 **0.319**이며, p값은 **0.017**, 보정 p값은 **0.170**입니다. 보정 후 유의한 전역 패턴이나 국소 군집은 확인되지 않았습니다. [공간 분석 방법](docs/ANALYSIS_REPORT.md)

### 설명 가능한 머신러닝과 보건 프로그램

시험 폴드에서 변수를 섞을 때 늘어나는 MAE로 모형별 순열 중요도를 계산합니다. 지역별 OLS 기대값은 전국 관측 평균에 평균 중심화한 두 변수의 회귀 기여를 더해 설명합니다.

보건 프로그램 검토 후보는 지표 관측값이 전국 상위 25%이거나 표준화 잔차가 1 이상일 때 표시합니다. 두 기준을 충족하는 항목을 우선하고, 동률에서는 잔차를 사용합니다. 강원의 후보는 기본 기준에서 **39개 지역·지표 조합**이며, 완화 기준 **46개**, 엄격 기준 **29개**입니다. 흡연에는 금연 지원, 비만에는 신체활동·영양, 고혈압과 당뇨에는 질환별 예방관리 프로그램을 검토 후보로 연결합니다. 선정 기준은 공공보건 실무 검토용이며 프로그램 효과는 별도 평가가 필요합니다.

## 주요 화면

| 모형 성능과 변수 중요도 | 군집과 주성분 |
|---|---|
| ![시도 그룹 분리 평가 결과와 순열 중요도](docs/screenshots/current/18-analysis-models.png) | ![군집별 안정성과 PCA 산점도](docs/screenshots/current/19-analysis-pca.png) |
| **강원 공간 분석** | **모바일 지역 분석** |
| ![Global Moran 검정과 강원 지역 경계](docs/screenshots/current/20-analysis-spatial.png) | ![모바일 지역 지표 비교와 후보 기준](docs/screenshots/current/21-mobile-analysis-region.png) |

## 설치와 실행

Python 3.12, Node.js 및 npm이 필요합니다. Node 20.14.0에서 로컬 빌드를 검증했으며, 일부 잠금 의존성이 더 높은 Node 버전을 요구한다는 경고가 있었습니다. 해당 의존성의 엔진 조건을 충족하는 Node 22 환경을 사용할 수 있습니다.

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS / Linux: source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python analysis/preprocess.py
python analysis/analysis.py
python analysis/run_v2.py
cd web
npm ci
npm run dev
```

기존 커밋의 분석 산출물이 있으므로 웹 실행만 필요하면 `web/`에서 `npm ci`와 `npm run dev`를 실행해도 됩니다. 정적 빌드는 `npm run build`로 생성합니다.

```text
analysis/          전처리, 분석, 데이터 품질 및 재현성 테스트
analysis/output/   지도·대시보드 산출물과 상세 분석 JSON
data/raw/          읽기 전용 원자료와 출처 매니페스트
data/processed/    시군구 단위 병합표
web/src/           웹 화면, MapLibre 지도와 SVG 대체 지도
web/e2e/           데스크톱·모바일 스모크 및 스크린샷
docs/              분석·평가·검증 보고서와 현재 화면
```

### 테스트와 검증

저장소 루트에서 `ruff check analysis`, `pytest`를 실행합니다. `web/`에서는 `npm run lint`, `npx tsc -b`, `npm test`, `npm run build`, `npm run test:e2e -- --project=smoke --project=mobile`을 실행합니다.

Python **17건**, 웹 단위 테스트 **8건**, 데스크톱·모바일 E2E **24건**이 통과했습니다. E2E의 기기별 적용 대상이 아닌 6건은 건너뛰었습니다. 웹 Production 빌드 및 지도 대체 경로를 확인했습니다. npm 레지스트리 연결 제한으로 취약점 감사는 미확인입니다. [환경별 검증 기록](docs/VALIDATION_REPORT.md)

## 연구 한계와 발전 방향

- 2024년 귀속 총급여는 근로소득 연말정산 신고자의 과세대상 급여입니다. 2025년 건강·인구 자료와 관측 기간이 다르며 주민 전체나 가구의 소득을 대표하지 않습니다.
- 횡단면 집계의 상관·잔차에는 미수집 지역 요인이 반영될 수 있습니다. 지역 결과를 개인의 건강 위험이나 인과 효과로 해석할 수 없고, 교차검증 평가도 미래의 건강 상태를 대상으로 하지 않습니다.
- 조사 표본설계 및 지표 간 조사오차의 공분산이 없어 건강부담지수나 관측값과 기대값 차이에 대한 신뢰구간은 제공하지 않습니다.
- 공간 분석은 2013년 강원 경계에 한정됩니다. 최신 행정코드·전국 경계 확보, 경계 이용조건 및 위상 확인, 지역 간 완충거리를 둔 외부 검증이 후속 연구 과제입니다.

생성형 AI는 코드·문서 초안과 검토, 테스트 및 문서 정리를 보조했습니다. 결과 수치는 원자료와 저장소에 포함된 분석 코드로 재현할 수 있습니다.

## 참고문헌과 데이터 출처

- [KOSIS 국가통계포털](https://kosis.kr/) · [질병관리청 지역사회건강조사](https://chs.kdca.go.kr/chs/)
- [국세청 국세통계포털 안내](https://j.nts.go.kr/nts/cm/cntnts/cntntsView.do?cntntsId=109153&mi=13373)
- [southkorea-maps · KOSTAT 경계](https://github.com/southkorea/southkorea-maps/blob/master/README.md#kostat-2013)
- [Moran (1950), Notes on Continuous Stochastic Phenomena](https://academic.oup.com/biomet/article-abstract/37/1-2/17/194868) · [Anselin (1995), Local Indicators of Spatial Association](https://doi.org/10.1111/j.1538-4632.1995.tb00338.x)

## 라이선스

프로젝트 코드에는 [MIT 라이선스](LICENSE)가 적용됩니다. 원자료, 가공 데이터, 경계, 폰트 및 로고의 조건과 확인 상태는 [DATA_LICENSE.md](DATA_LICENSE.md)에 기록합니다.
