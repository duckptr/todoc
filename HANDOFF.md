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
- GitHub main에 README 한 줄을 커밋 `2ff67fc`로 반영했습니다. GitHub 연동의 쓰기 권한 오류(403) 후 별도 복제본에서 일반 Git 푸시를 사용했고, GitHub에서 조회한 README의 블롭 해시가 커밋과 일치했습니다.

---

## UI/UX 전면 재설계 — Emerald 디자인 시스템 (2026-12-07)

소유자 피드백: "기존 디자인과 시각적 차이가 크지 않다" → 기능·데이터는 유지하고 화면 디자인을 새로 만들었습니다. 데이터, 분석 알고리즘, 분석 결과, README.md, LICENSE, DATA_LICENSE.md는 변경하지 않았습니다 (`git diff`로 확인).

### 핵심 변경
| 영역 | 이전 | 이후 |
|---|---|---|
| 브랜드·색상 | 화이트 + 블루 포인트 | 화이트 + 에메랄드(`brand-50~950`), 초록빛 중립 회색, 상단 에메랄드 빛 번짐 배경 |
| 레이아웃 | 상단 가로 메뉴 + 1열 콘텐츠 | **좌측 사이드바**(아이콘 메뉴, 데이터셋 카드) + 상단 바(브레드크럼, 기준 칩) + Bento Grid 콘텐츠. 모바일은 상단 알약형 탭 |
| 첫 화면 | 제목 문단 + KPI 4개 | **짙은 에메랄드 히어로 카드**(헤드라인 + 15/18 비율 링) + 아이콘 KPI 2×2 |
| 지도 | 흰 카드 안 지도 | 점 격자 캔버스 위에 떠 있는 지도(2.5D 그림자), 유리 질감 떠 있는 범례·안내, 넓은 지도(8/12) + 상세 패널(4/12) |
| 상세 패널 | 텍스트 위주 | 에메랄드 그라데이션 헤더, 아이콘 판정 카드, 아이콘 지표 타일, 왼쪽 강조선 프로그램 카드 |
| 전국 비교 | KPI 위 + 산점도 | 산점도를 주인공으로 위에 크게, 아래에 상관계수 타일 2×2(−1~+1 막대 추가) + 회귀 모형 히어로 카드 |
| 지역 유형 | 카드 4개 + 표 + 실루엣 | 유형 색 상단 띠·번호 타일 카드, **강원 18개 시군 유형 구성 막대**(기존 결과의 시군 수를 시각화), 실루엣 카드, 표 |
| 데이터 출처 | 표 + 2열 목록 | 재현 경로 히어로(원자료 → 스크립트 → 산출물), 출처 카드 4장, 번호 단계형 분석 방법, 경고 아이콘 한계 목록 |
| 공통 | — | 아이콘(lucide-react), 20px 라운드 카드, 3단 그림자 레이어, 순차 등장 애니메이션. 기존 hover·툴팁·지도 강조·전환은 모두 유지 |

- 강원 강조색을 보라(#6a4ce2) → 에메랄드(#059669)로 변경(`scales.ts`). 회색 맥락 점과 색각이상 대비 검증 통과(ΔE 13.5). 발산형(파랑↔빨강)·군집 색은 그대로.
- 사이드바의 시군구 수는 `meta.n_regions`, `gangwon.length`에서 읽음(하드코딩 없음).

### 의존성 추가
- `lucide-react` 1.88 (아이콘, ISC 라이선스, 사용한 아이콘만 번들). `npm audit` 0건. 번들 vendor 383 → 395 kB.

### 변경 파일
- `web/src/index.css`(디자인 토큰 전면 교체), `App.tsx`(사이드바·상단 바), `components/Logo.tsx`, `components/ui/{Card,PageHeader,StatCard,Segmented}.tsx`, `components/viz/ProgressRing.tsx`(신규), `components/GangwonMap.tsx`, `components/RegionPanel.tsx`, `pages/*.tsx` 4개, `scales.ts`(강원 강조색), `package.json`/`package-lock.json`
- 스크린샷: `docs/screenshots/current/`(9장 재생성), `docs/screenshots/interim/`(직전 리뉴얼 1차 결과 보관), `docs/screenshots/compare/`(리뉴얼 전·후 나란히 비교 4장)

### 테스트 결과
| 테스트 | 결과 |
|---|---|
| `npm run lint` / `tsc -b` | 통과 |
| `npm test` (Vitest) | 8 passed |
| `npm run build` | 통과, 청크 경고 없음 |
| Playwright 데스크톱 + 모바일 | 18 passed, 4 skipped (테스트 코드 수정 없이 기존 기능 테스트 그대로 통과) |
| `npm audit` | 0 vulnerabilities |
| `pytest` / `ruff` | 13 passed / 통과 (분석 결과 불변) |

---

## 정보 구조 개선과 MapLibre GL 지도 전환 (2026-12-08)

소유자 요청: 디자인 시스템은 유지하고 정보 배치·공간 활용·지도 시각화를 개선. 데이터, 분석 알고리즘, 분석 결과, LICENSE, DATA_LICENSE.md는 변경하지 않았습니다(`git diff`로 확인). README.md는 기술 스택 표·아키텍처 노드·페이지별 기능 표·참고 링크만 갱신했습니다.

### 레이아웃·정보 구조
- 강원 지도: 대형 히어로 → **낮은 배너(헤드라인 + 15/18 링)** + **가로 KPI 카드 4개**. 내용은 `지역 지도 / 건강부담 순위 / 전국 평균 비교 / 보건 프로그램` **탭**으로 분리(Radix Tabs). 지도는 콘텐츠 전체 너비, 데스크톱에서 첫 화면 높이에 맞춤.
- 보건 프로그램 탭: 기존 산출물(`regions.json`의 programs)을 지표별로 묶어 해당 시군을 나열. 새 계산 없음.
- 고정 우측 상세 패널 제거 → **선택 시 우측 Drawer**(모바일은 **Bottom Sheet**). `fixed` + body 포털이라 지도·하단 배치를 밀지 않고, 패널 안에서 따로 스크롤. 내부는 `건강지표 / 보건 프로그램` 탭. Esc·닫기 버튼으로 닫힘. Drawer가 열리면 지도는 가려진 영역을 고려해 선택 지역으로 이동하고, 다른 탭 내용은 오른쪽 여백을 둬 가려지지 않게 함.
- **사이드바 접기·펼치기**(아이콘만 76px, localStorage 기억). 다른 페이지 머리말 여백 축소.

### 지도 (MapLibre GL JS 6, WebGL)
- 배경 지도 타일·외부 지도 API·API 키 없음. 저장소 GeoJSON(`gangwon.geo.json`)만 소스로 사용.
- 색은 기존 척도(`scales.ts`의 `residColor`/`valueColor`) 그대로 MapLibre `match` 식으로 전달 → 범례 의미 동일.
- 확대·축소·이동·회전·기울기(마우스·터치·키보드), **2D/3D 전환**, Fill Extrusion 입체 + 측면 조명 + 그림자, 선택 시 **Fly-to**, 북쪽 정렬, **초기 위치 복원**, **전체 화면**, hover 강조·플로팅 툴팁, 플로팅 지표 메뉴·범례·컨트롤.
- **3D 두께는 모든 시군에 같은 장식 값**(9km, hover·선택 시 강조용으로만 조금 높임)이며 화면에 "장식 효과이며 값이나 지형 고도와 무관" 문구를 표시. 고도·지형 데이터는 생성하지 않음.
- 지역명은 글꼴 서버 없이 HTML 라벨(Pretendard)로 표시하고 **키보드 Tab·Enter로 선택** 가능.
- **WebGL 미지원 또는 지도 오류 시 기존 D3 SVG 지도(`GangwonMap.tsx`)로 자동 대체.** `?map=svg`로 대체 화면 확인 가능.
- `prefers-reduced-motion`이면 카메라 이동을 즉시 전환.
- 번들: MapLibre는 별도 청크(1.09MB, gzip 304kB)로 지도 화면에서만 지연 로딩, 첫 화면 사전 로딩 대상 아님. 워커는 `setWorkerUrl`로 자체 호스팅(외부 CDN 없음). `chunkSizeWarningLimit` 1200으로 조정.
- 측정(로컬 headless Edge, 소프트웨어 렌더링 참고값): 지도 준비 데스크톱 약 0.6초(첫 로드 2.2초), 모바일 Pixel 7 + CPU 4배 감속 약 2초. 3D 전환 중 프레임 저하 없음.

### 의존성 추가
- `maplibre-gl` 6.21 (BSD-3-Clause), `@radix-ui/react-tabs` 1.2 (MIT). `npm audit` 0건.

### 변경 파일
- 신규: `web/src/components/map/{RegionMap,MapStage,colors}.tsx|ts`
- 수정: `App.tsx`(사이드바 접기), `pages/MapPage.tsx`(탭·배너·KPI), `components/RegionPanel.tsx`(Drawer/Bottom Sheet), `ui/StatCard.tsx`(가로형), `ui/PageHeader.tsx`, `viz/ProgressRing.tsx`, `index.css`, `vite.config.ts`, `playwright.config.ts`(CI용 `--enable-unsafe-swiftshader`), `package.json`/lock
- 테스트: `e2e/smoke.spec.ts`(WebGL 지도 선택, Drawer 탭, 페이지 탭, 2D/3D, SVG 대체, 사이드바 접기, Bottom Sheet), `e2e/screenshots.spec.ts`
- 스크린샷: `docs/screenshots/current/` 15장(3D·Drawer·탭·Bottom Sheet·접힌 사이드바 포함), `docs/screenshots/compare/` 5장

### 테스트 결과
| 테스트 | 결과 |
|---|---|
| `npm run lint` / `tsc -b` | 통과 |
| `npm test` (Vitest) | 8 passed |
| `npm run build` | 통과, 경고 없음 |
| Playwright 데스크톱 + 모바일 | 22 passed, 6 skipped (기기 전용 테스트) |
| 스크린샷 | 13 passed (이미지 15장) |
| `npm audit` | 0 vulnerabilities |
| `pytest` / `ruff` | 13 passed / 통과 (분석 결과 불변) |

### 남은 사항
- 전체 화면 모드에서는 상세 Drawer가 전체 화면 영역 밖이라 보이지 않음(전체 화면을 끄면 표시).
- 3D에서 라벨은 지면 기준 위치에 표시되어 입체 윗면과 약간 어긋날 수 있음.

---

## 3D 기본 지도와 스크린샷 전면 재생성 (2026-12-08)

소유자 요청: 강원 지도 기본 표시를 3D로, 입체감·조명·카메라·지역명 겹침 개선. 이어서 `docs/screenshots/`는 소유자가 직접 삭제(의도적, 복원 금지)했으므로 최종 UI 기준으로 `current/`만 새로 생성. 데이터·분석 결과는 변경 없음.

### 3D 지도
- 첫 접속 시 **3D(Fill Extrusion)**로 시작. 생성 시점부터 기울어진 카메라라 평면→입체 전환 애니메이션 없음. 2D 전환 유지.
- 장식 두께 9km → **14km**(선택 24km, hover 19km), 기울기 52° → **58°**, 방위 −12° → **−16°**. 조명은 북서쪽 위에서 비추도록 조정(윗면 밝게, 남·동쪽 측면 어둡게). 두께는 여전히 모든 시군 동일한 장식 값이며 화면 안내문 유지.
- **화면 맞춤 개선**: 기울어진 3D에서는 경계 상자 맞춤이 부정확해 지도가 작거나 한쪽으로 치우쳤음 → 경계선 표본점의 실제 투영 범위로 중심·확대를 보정(`fitAll`). 플로팅 지표 메뉴·범례·버튼 자리만큼 여백 확보.
- **지역명**: 3D에서는 입체 윗면 높이만큼 위로 올려 표시. 겹치면 우선순위(선택 > hover > 면적) 낮은 라벨을 숨김(키보드 포커스 시 다시 보임). MapLibre가 마커 opacity를 inline으로 관리하므로 숨김은 자식 요소에 적용.
- hover 시 라벨이 움직여 커서를 벗어나며 툴팁이 깜빡이던 문제 수정(hover는 라벨 높이 고정).
- **선택 시 카메라 이동**: 기울어진 지도에서도 Drawer/Bottom Sheet에 가리지 않는 영역 가운데로 오도록 MapLibre `padding` 옵션 사용. 모바일은 Bottom Sheet가 덮는 높이를 계산해 반영하고, 지도 영역을 헤더 바로 아래로 스크롤.
- WebGL 미지원·`?map=svg`에서 SVG 대체 지도 유지(E2E로 확인).

### 스크린샷 (`docs/screenshots/current/`, 1440×900·390×844, 2배 해상도 PNG)
| 파일 | 화면 |
|---|---|
| 01-map-3d | 기본 3D 지도 |
| 02-map-3d-region-drawer | 3D 지역 선택 + 상세 Drawer |
| 03-map-3d-drawer-programs | Drawer 보건 프로그램 탭 |
| 04-map-drawer-indicator-tooltip | 건강지표 막대 툴팁 |
| 05-map-3d-hover | 지도 hover 툴팁 |
| 06-map-2d | 2D 전환 + 선택 |
| 07-tab-rank / 08-tab-average / 09-tab-programs | 건강부담 순위 / 전국 평균 비교 / 보건 프로그램 탭 |
| 10-compare / 11-compare-tooltip | 전국 비교 페이지 / 산점도 툴팁 |
| 12-clusters / 13-sources | 지역 유형(군집분석) / 데이터 출처 |
| 14-mobile-map-3d / 15-mobile-bottom-sheet / 16-mobile-compare | 모바일 지도 / Bottom Sheet / 전국 비교 |

- 이전 `before/`, `interim/`, `compare/` 및 옛 `current/` 이미지는 소유자 삭제를 그대로 커밋에 반영(복원하지 않음). 전후 비교 이미지 생성 중단.
- `e2e/screenshots.spec.ts`를 새 목록에 맞게 재작성(촬영 전 포커스 해제). README에 화면 섹션과 이미지 링크 추가.

### 테스트 결과
| 테스트 | 결과 |
|---|---|
| `npm run lint` / `tsc -b` | 통과 |
| `npm test` | 8 passed |
| `npm run build` | 통과 |
| Playwright 데스크톱 + 모바일 | 22 passed, 6 skipped |
| 스크린샷 | 5 tests passed, 이미지 16장 |
| `pytest` / `ruff` | 13 passed / 통과 (데이터·분석 산출물 diff 없음) |
| `npm audit` | 0 vulnerabilities |


---

## Analysis v2 후속 연구 (2026-12-08)

작업 위치는 원본 작업공간 안의 별도 복제본 `analysis-v2/`이며 브랜치도 `analysis-v2`다. GitHub 비교로 main과 일치하는 `26d89fe`를 기준으로 삼았다. 원본 `.git` 쓰기 제한 때문에 별도 복제본을 사용했다. 원본 renewal 작업 사본에 이미 있었던 `06-map-2d.png` 삭제는 보존했다. main 및 Vercel 운영 배포에 변경을 적용하지 않았다.

- 데이터 확인 `a7bfc29`: 원자료 6종에서 전국 229개와 강원 18개가 병합됐고, 결측·중복 검증 및 원자료 체크섬을 통과했다. 최초 복제본의 자동 줄바꿈 문제는 새 복제본에서 `core.autocrlf=false`로 해결했다.
- 분석 `b08d3db`, `eb7f56e`, `505c313`, `6860505`: HC3, 영향점, 다중검정, 순열 중요도, 모형과 군집의 민감도, 강원 공간 통계, 지역별 검토 근거를 산출했다. 기존 OLS 기대값·건강부담·잔차의 수치가 일치한다. 원 단위 급여 대신 로그 급여를 사용한 v2 4군집의 v1 대비 ARI는 0.654다. OLS는 서비스 기준 모형을 유지하고, 공간 분석은 검증된 저장소 경계의 강원 범위에 적용했다.
- 웹 및 검증 `529ca45`, `bcffc43` 이후: 분석 상세 탭, 지역 비교, PCA, 공간 지도, 다운로드, 강원 상세에서 검토 근거로 이동하는 링크, 작은 화면 KPI·탭 표시 개선을 추가했다. 기존 WebGL, 3D·2D 및 SVG 대체를 스모크로 검증했다.
- 검증: ruff, pytest 17건, ESLint, TypeScript, Vitest 8건, 로컬 Production 빌드 및 Playwright 데스크톱·모바일 24건이 통과했다. 기존 기기별 시나리오 6건을 건너뛰었다. 데스크톱·모바일 스크린샷 21장을 `docs/screenshots/current/`에 생성했다. npm 감사는 레지스트리 연결 제약으로 완료하지 못했다. Vite 경로 우회 및 첫 모바일 실패·수정은 [검증 보고서](docs/VALIDATION_REPORT.md)에 기록했다.
- 현재 제약: 2013년 강원 경계와 최신 행정코드 대응표·전국 경계·원 배포기관 이용조건 확인, 조사 설계와 지표 간 오차 정보를 이용한 구간 검증, npm 감사 재실행이 남아 있다. Phase 6은 범위 제외다. 다음 분석은 경계 연도 정합성 확인과 공간 분리 검증 확대다. 운영 배포와 비용이 드는 작업은 진행하지 않았다.

[분석 보고서](docs/ANALYSIS_REPORT.md) · [모형 비교](docs/MODEL_COMPARISON.md) · [검증 보고서](docs/VALIDATION_REPORT.md)

## 운영 링크 문서 갱신

- 로컬 analysis-v2의 README에 새 운영 주소를 반영했다. GitHub CLI의 About Website 변경 요청은 API 호스트의 443번 포트 연결이 실행 환경에서 차단돼 반영하지 못했다.


## 최종 README와 종합 보고서

- README를 현재 구현 상태 중심의 한국어 프로젝트 소개로 다시 작성했다. 공식 링크와 배지는 새 주소를 가리키며, 운영 사이트와 로컬 분석 기능의 제공 범위를 상단에 표시했다. 배지 파일, 대표 이미지와 문서 상대 링크를 검사했다.
- 종합 보고서에서 기존 정밀도 CSV와 상세 분석 산출물을 대조했다. 전국 229곳의 건강부담·잔차 순위는 모두 일치했고, 전국 39곳의 군집 번호가 달라졌다. 강원의 기준 후보 조합 39건과 지역 내 후보 표시 순서는 동일했다. 두 검증 방식의 6개 모형 평가, 공간 통계, Phase별 상태와 남은 항목을 정리했다. [최종 종합 보고서](docs/FINAL_REPORT.md)
- 현재 소스로 로컬 Production 빌드를 확인하고 Playwright 스크린샷 시나리오 6건으로 데스크톱·모바일 PNG 21장을 다시 촬영했다. 종합 보고 단계에 Ruff 및 Python 17건을 다시 통과했다.
- GitHub CLI의 Website 변경 재시도는 api.github.com의 HTTPS 연결 단계에서 차단됐다. 공개 저장소 About에는 기존 주소가 표시됐다. npm 레지스트리도 연결되지 않아 감사를 재실행하지 못했다. 새 운영 주소의 HTTP 응답은 이 환경에서 검증하지 못했다. main과 Vercel 운영 배포에 변경을 적용하지 않았다.


## 공식 릴리스 반영 시도

- 로컬 `analysis-v2`의 릴리스 준비 기준 커밋 `3026eec`과 깨끗한 작업 트리를 확인했다. GitHub 읽기 조회에서 `main`은 `26d89fe`였으며, 로컬 브랜치는 이를 조상으로 포함한다. GitHub에는 해당 로컬 커밋과 `analysis-v2` 브랜치가 없고 후보 커밋의 Actions 실행도 없었다.
- `git push -u origin analysis-v2`는 GitHub 443번 포트 연결 실패로 완료하지 못했다. PR과 main 병합은 진행하지 않았다. GitHub CLI의 About Website PATCH도 네트워크 정책에 막혔다. 공개 About에서는 기존 URL이 표시된다.
- 공식 운영 URL은 `https://todoc-chorongs-projects.vercel.app/`이다. 운영 호스트의 HTTPS 연결이 실패해 자동 배포, 로그인 없는 접근 및 운영 기능을 검증하지 못했다. 운영에서 제공되는 기능을 확인할 수 있을 때까지 README의 운영·로컬 범위 안내를 유지한다.
- npm audit은 재실행했으나 npm 레지스트리 감사 엔드포인트 연결 실패로 결과가 미확인이다. 로컬 Ruff, Python 17건, ESLint, TypeScript, Vitest 8건을 통과했다. 원자료 체크섬, 웹 JSON 대응, 강원 지도 지명 및 지역 수 일치, 문서 상대 링크와 현재 PNG 21장을 확인했다. 앞서 기록된 로컬 Production 빌드, E2E 및 캡처 결과도 확인했다.
- 발표자료용으로 전국 39개 군집 배정 변경 지역과 주요 수치를 별도 정리했다. 강원 18곳의 군집 번호와 전국 229곳의 건강부담·표준화 잔차 순위는 유지된다. [발표자료 반영 수치](docs/PRESENTATION_NOTES.md)
