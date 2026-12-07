# HANDOFF

## 현재 상태 (2026-12-07)

- 브랜치: `renewal`. 원격 push 안 함, main 병합 안 함, Vercel 운영 배포 변경 없음
- 완료: Phase 0 (분석·계획), **Phase 1 (기반 정비)**
- 완료: **Phase 4 UI/UX 리뉴얼 (기말 범위 1차)** — 커밋 `a66708e`
- 분석 결과와 데이터: 변경 없음 (골든 테스트로 확인)

---

## Phase 1 변경사항

| 영역 | 변경 | 비고 |
|---|---|---|
| 저장소 | 루트 `.gitignore` 보강 (`.env*`, `.venv`, 캐시 등). `.gitattributes`로 `data/raw/**` 줄바꿈 변환 금지 | Windows `autocrlf` 때문에 작업 사본의 CSV가 커밋 원본과 바이트 단위로 달랐음. 원자료를 커밋된 원본 바이트로 다시 체크아웃함 (내용 변경 없음) |
| Python | `requirements-lock.txt` (검증된 정확한 버전), `requirements-dev.txt` (pytest, ruff), `pyproject.toml` (도구 설정) | uv가 설치돼 있지 않아 pip + lock 파일로 대체. `requirements.txt`(범위 지정)는 그대로 유지 |
| 테스트 | `analysis/tests/test_golden.py`: 임시 폴더에서 파이프라인을 다시 실행해 커밋된 JSON 5종·`merged.csv`와 비교 (허용오차 1e-6), 웹 사본 일치, 기본 불변식 검사 | 분석 스크립트는 수정하지 않음 |
| 원자료 | `data/raw/MANIFEST.json` (sha256, 출처, 통계표, 시점, 사용처) + `test_manifest.py` | 기존 원자료 파일은 그대로. 미사용 파일 `population_sido_only.csv`의 상태도 기록 |
| 웹 보안 | `react-router-dom` 6 → `react-router` 7.18.7, `npm audit fix` | **npm audit 취약점 10건 → 0건**. 코드 변경은 import 한 줄 |
| 웹 테스트 | Vitest 3: 데이터 계약 테스트, 화면에 고정된 해석 문구(군집 이름, 고령비율 p>0.1)가 분석 결과와 맞는지 검사, 스케일 테스트 | `npm test` |
| E2E | Playwright: 스모크 테스트 6개 × (데스크톱, 모바일). 지도 선택, 키보드 선택, 지표 전환, 순위, 산점도 229점, 군집 표, 출처, 내비게이션 | 로컬은 설치된 Edge를 사용해 브라우저 다운로드 없음 |
| 스크린샷 | `npm run screenshots` (1440×900 @2x). 리뉴얼 전 화면을 `docs/screenshots/before/`에 보존 | 발표 자료의 전후 비교용 |
| CI | `.github/workflows/ci.yml`: ruff, pytest, lint, vitest, build, Playwright | 아직 push하지 않아 GitHub에서는 실행되지 않음 |
| 라이선스 | `LICENSE` (MIT, 직접 작성한 코드에만 적용), `DATA_LICENSE.md` | 데이터·지도·로고·폰트 이용조건은 모두 **미확인**으로 기록 (추측으로 채우지 않음) |
| 문서 | ROADMAP (범위 원칙, 우선순위 변경, D4·D6~D9 결정), AGENTS (범위 원칙, 검증 명령), README (테스트, 라이선스), `web/README.md` (Vite 템플릿 문서 교체) | |

### Phase 1 테스트 결과

| 테스트 | 결과 |
|---|---|
| `ruff check analysis` | 통과 |
| `pytest` | **13 passed** (골든 11, 불변식 1, 체크섬 1) |
| `npm run lint` | 통과 |
| `npm test` (Vitest) | **8 passed** |
| `npm run build` | 통과 (JS 541 kB, 500 kB 경고는 그대로. Phase 4에서 처리) |
| `npm audit` | **0 vulnerabilities** |
| Playwright 스모크 (데스크톱 + 모바일) | **12 passed** (기존 UI 기준) |

### 계획과 달라진 점
- uv 대신 pip + lock 파일을 씀 (도구 추가 최소화)
- Python 패키지 구조 개편(로더 모듈화)은 일정상 Phase 2로 미룸. 분석 코드는 이번에 수정하지 않음
- Vite는 6에 머무름. Vite 7 이상은 Node 20.19 이상이 필요한데 로컬은 20.14임

---

## 다음 작업
1. Phase 4 UI 리뉴얼: Tailwind v4 + Radix, 화이트 기반 대시보드, 4개 페이지 디자인 통일
2. 리뉴얼 후 스모크 테스트를 다시 돌리고 PPT용 스크린샷(`docs/screenshots/current/`) 생성

## 기말 발표용 README 작성 (2026-12-07)

- 루트 [README.md](README.md)에 현재 `renewal` 작업 사본의 기능, Mermaid 구성도, 데이터와 분석 방법, 실제 결과와 해석, 한계, 실행·배포 환경을 정리했습니다. 발표용 수치에 산출물 링크를 연결했습니다.
- 원자료 체크섬과 분석 재현성 검사 등 pytest 13개가 통과했습니다. Windows 기본 임시 폴더 권한 오류는 가상환경 아래 새 임시 경로를 지정해 해결했습니다.
- 기존 UI 리뉴얼 작업은 이어서 진행합니다. 이번 작업의 편집 범위는 README와 이 기록입니다.
- 소유자의 승인으로 GitHub `main` 반영을 시도했습니다. 별도 복제본에서 `main` 구현에 맞춘 README 전용 커밋 `8532f52`를 만들었습니다. GitHub 연동은 쓰기 권한 오류(403), Git 푸시는 자격 증명 인증 오류로 실패했습니다. 원격 `main`은 기존 커밋 `dcb29ca`에 있습니다.
- 재인증 후 GitHub 계정이 `duckptr`임을 확인했습니다. 원격 `main`을 `dcb29ca`에서 `8532f52`로 일반 푸시했고, GitHub에서 읽은 README 파일 해시가 로컬 커밋과 일치했습니다. 푸시한 변경은 README.md 한 파일입니다.

---

## Phase 4 UI/UX 리뉴얼 (2026-12-07, 커밋 `a66708e`)

### 변경사항
| 영역 | 내용 |
|---|---|
| 스타일 시스템 | Tailwind CSS v4 (`@tailwindcss/vite`), 디자인 토큰은 `web/src/index.css`의 `@theme`. 기존 CSS는 전부 Tailwind로 전환해 제거 |
| Radix UI | ToggleGroup(지도·산점도 지표 선택: 방향키 이동, radio 의미), Tooltip(용어 설명 `?` 버튼). 필요한 곳에만 사용 |
| 폰트 | 나눔스퀘어라운드 → Pretendard Variable (dynamic subset). 로고 글자만 Nunito 유지 |
| 공통 컴포넌트 | `components/ui/`: Card, PageHeader, StatCard, Segmented, InfoTip / `components/viz/DivergingLegend` / `lib/useDocumentTitle` |
| 레이아웃 | 흰색 고정 헤더 + 탭형 내비게이션 (모바일은 가로 스크롤), 카드 그리드, 공통 푸터(출처, 상관≠인과 고지) |
| 강원 지도 | KPI 카드 4개, 지도 hover 툴팁, 선택 외곽선, 수치 눈금이 있는 범례, 데스크톱에서 지도 고정(sticky), 순위 막대 개선, "강원 평균과 전국 평균" 표 |
| 전국 비교 | 산점도 재설계: 강원 violet 강조와 회색 맥락 점, 24px 이상 hit 영역, 강원 점 키보드 포커스, 라벨 충돌 회피, 범례, 상관·R² 카드. 모바일은 최소 폭 + 가로 스크롤 |
| 지역 유형 | 군집 카드 4개(태그, 강원 소속), 평균값 표, 실루엣 점수 막대(k=4 강조) |
| 데이터 출처 | 원자료 표, 분석 방법 카드(README의 기존 방법 설명), 한계 카드 |
| 색 | 발산형: 파랑 ↔ **회색 중립** ↔ 빨강(기존 베이지 중립 대체, 팔당 단계 수 동일). 군집 범주색: 색각이상 검증기를 통과한 고정 순서. 강원 강조 violet과 맥락 gray는 2색 대비 검증 통과(회색의 채도 미달은 의도한 것) |
| 접근성 | 본문 바로가기, 페이지별 문서 제목, 지도 SVG `role=img` 충돌 수정(→ group), 범례 수치(AUDIT A1·A3·A6 일부 해소), 터치에서 툴팁이 남지 않도록 처리, `prefers-reduced-motion` 대응 |
| 성능 | 비교·유형·출처 페이지 지연 로딩, vendor/data 청크 분리 → 500 kB 경고 해소 (index 26 kB, data 220 kB, vendor 383 kB) |
| 의존성 | vitest 3 → 4.1.12 (dev 취약점 해소). npm 10.7의 내부 오류(`edgesOut`)로 lockfile은 `npx npm@10.9`로 재생성. 시스템 npm 10.7의 `npm ci`는 정상 동작 확인 |

### 문구 변경 (데이터·분석 결과는 변경 없음)
- 강원 지도 설명: "먼저 개입해야 할 곳입니다" → "우선 검토가 필요한 곳입니다" (AUDIT M11, 인과 표현 완화)
- 새로 표시한 값은 모두 기존 산출물에서 가져온 것입니다: KPI(순위·군집 결과), 강원/전국 평균(`meta.json`), 지역별 예측값(`*_pred`), 프로그램 매칭 기준 설명(analysis.py 규칙)
- 산점도 설명에 "회귀선은 고령인구비율을 전국 평균으로 고정"을 추가 (기존 코드 동작 설명, AUDIT F10)

### 테스트 결과
| 테스트 | 결과 |
|---|---|
| `npm run lint` / `tsc -b` | 통과 |
| `npm test` (Vitest) | 8 passed |
| `npm run build` | 통과, 청크 크기 경고 없음 |
| Playwright 스모크 (데스크톱 + 모바일) | **12 passed** (Radix 의미에 맞게 선택자 갱신: 지표 버튼 → radio) |
| `npm audit` | 0 vulnerabilities |
| `pytest` / `ruff` | 13 passed / 통과 (분석 변경 없음) |

### PPT용 스크린샷 (1440×900 @2x, 전체 페이지)
`docs/screenshots/current/`: 01-map, 02-map-region-selected(인제군 선택), 03-compare, 04-clusters, 05-sources, 06-mobile-map, 07-mobile-compare (모바일 390px @2x).
리뉴얼 전 화면은 `docs/screenshots/before/`에 있습니다. 다시 생성: `cd web && npm run screenshots`

### 남은 일 / 다음 작업 후보
- `README.md`와 이 문서의 "기말 발표용 README 작성" 섹션은 다른 작업 세션에서 수정된 내용이라 커밋하지 않았습니다. 소유자가 확인한 뒤 커밋해 주세요.
- 모바일에서 지도를 선택하면 상세 패널이 지도 아래에 나타나 스크롤이 필요합니다 (개선 후보)
- 산점도 대체 데이터 표, 다크 모드는 미구현 (기말 이후)
- Phase 2(분석 신뢰성), DATA_LICENSE 원문 확인

## 소유자 확인이 필요한 사항
- `LICENSE`의 저작권자 표기를 "todoc contributors"로 했습니다. 팀 과제였으므로 실명이나 팀명 표기, 팀원 동의 여부를 확인해 주세요.
- `DATA_LICENSE.md`의 미확인 항목(KOSIS, TASIS, 지도, 로고, 폰트) 원문 확인

---

## UI 인터랙션·입체감 개선 — 기말 제출 전 마지막 UI 작업 (2026-12-07)

범위: 시각 효과와 인터랙션만 바꿨습니다. 데이터, 분석 알고리즘, 분석 결과, 핵심 기능, README.md, LICENSE, DATA_LICENSE.md는 변경하지 않았습니다. 새 라이브러리는 추가하지 않았습니다 (CSS transform·transition·shadow와 기존 SVG/D3만 사용).

### 변경사항
| 영역 | 내용 |
|---|---|
| 입체감 | 그림자 토큰 3단계(`--shadow-card` / `--shadow-raised` / `--shadow-pop`)를 여러 겹으로 구성. 카드 hover 시 작은 카드(KPI, 상관 카드, 군집 카드, 프로그램 카드)는 3px 떠오르고, 큰 카드(지도, 표)는 그림자만 깊어짐 |
| 버튼 | 지표 선택(Segmented), 순위 행, 내비게이션에 hover 배경과 누름 피드백(scale 0.97~0.99). 용어 설명 `?` 버튼 hover 강조, 툴팁 등장 애니메이션 |
| 지도 | 마우스를 올린 지역은 그림자와 함께 3px 떠오르고 테두리가 강조되며 나머지 지역은 흐려짐. 지표를 바꾸면 색이 부드럽게 전환됨. 선택한 지역의 외곽선이 그려지듯 나타남. 키보드 포커스에도 툴팁 표시 (마우스 클릭 시에는 표시하지 않음) |
| 그래프 | 산점도: 지표를 바꾸면 점이 새 위치로 이동하고 회귀선은 서서히 나타남. hover 시 보조선(점선)과 축 값 배지, 점 확대, 툴팁(실제 지역명·값). 지역 패널 지표 막대: hover·포커스 시 실제 값, 예측 값, 전국 중앙값, 예측 대비(SD) 툴팁. 지역을 바꾸면 막대 위의 점이 새 위치로 이동함. 순위·실루엣 막대는 처음 나타날 때 자라나는 효과 |
| 내비게이션·패널 | 활성 탭 표시줄이 탭 사이를 미끄러지듯 이동, 스크롤하면 헤더 그림자 생김. 지역 패널 내용이 바뀔 때 페이드인. **모바일에서 지도나 순위에서 지역을 선택하면 상세 패널로 자동 스크롤** (지난번 남은 과제 해소) |
| 페이지 전환 | 페이지 이동 시 콘텐츠가 아래에서 살짝 떠오르며 나타남 (360ms), 이동하면 맨 위로 스크롤 |
| 접근성·모바일 | `prefers-reduced-motion`이면 모든 전환과 애니메이션이 즉시 끝나고 hover 상승을 끔. hover 효과는 hover를 지원하는 기기에서만 적용(Tailwind v4 기본 동작과 `@media (hover: hover)`). 터치에서는 툴팁이 남지 않음. 지표 막대 툴팁은 키보드 포커스로도 열림 |

### 변경 파일
- `web/src/index.css`: 그림자·모션 토큰, keyframes, 카드·지도·산점도 효과, reduced-motion 처리
- `web/src/App.tsx`: 미끄러지는 탭 표시줄, 스크롤 시 헤더 그림자, 페이지 전환
- `web/src/components/GangwonMap.tsx`: hover 상승·흐림, 색 전환, 외곽선 그리기, 포커스 툴팁
- `web/src/components/RegionPanel.tsx`: 지표 막대 툴팁, 점 이동 전환, 패널 페이드인, 프로그램 카드 hover
- `web/src/components/ui/Card.tsx`, `StatCard.tsx`, `Segmented.tsx`, `InfoTip.tsx`: hover·누름 효과, `Card`의 ref 지원
- `web/src/pages/MapPage.tsx`, `ComparePage.tsx`, `ClusterPage.tsx`, `SourcesPage.tsx`: 페이지별 hover·전환 효과, 모바일 패널 스크롤, 산점도 보조선
- `web/e2e/smoke.spec.ts`: 인터랙션 테스트 5개 추가 / `web/e2e/screenshots.spec.ts`: hover 상태 스크린샷 2장 추가
- `docs/screenshots/current/`: 01~07 다시 생성, `08-map-hover.png`, `09-compare-hover.png` 추가

### 테스트 결과
| 테스트 | 결과 |
|---|---|
| `npm run lint` / `tsc -b` | 통과 |
| `npm test` (Vitest) | 8 passed |
| `npm run build` | 통과, 청크 크기 경고 없음 |
| Playwright 데스크톱 + 모바일 | **18 passed**, 4 skipped (hover 전용 테스트는 모바일에서, 모바일 전용 테스트는 데스크톱에서 건너뜀) |
| 새 인터랙션 테스트 | 지도 hover 강조·툴팁, 산점도 hover 툴팁·보조선, 지표 막대 툴팁, 모바일 패널 자동 스크롤, reduced-motion에서 전환 시간 0 확인 |
| `npm audit` | 0 vulnerabilities |
| `pytest` | 13 passed (분석 결과 불변 확인) |

## README 향후 개선 방향 (2026-12-07)

- 기말 제출 이후 추진할 자연어 데이터 분석 AI 에이전트를 README에 추가했습니다. 기존 분석 결과 조회, 수치와 출처 제시, Local LLM 우선 검토를 명시했습니다. 문서 diff를 확인했습니다.
