# HANDOFF

## 현재 상태 (2026-12-07)

- 브랜치: `renewal`. 원격 push 안 함, main 병합 안 함, Vercel 운영 배포 변경 없음
- 완료: Phase 0 (분석·계획), **Phase 1 (기반 정비)**
- 진행 중: **Phase 4 UI/UX 리뉴얼** (기말 일정 때문에 최우선)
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

## 소유자 확인이 필요한 사항
- `LICENSE`의 저작권자 표기를 "todoc contributors"로 했습니다. 팀 과제였으므로 실명이나 팀명 표기, 팀원 동의 여부를 확인해 주세요.
- `DATA_LICENSE.md`의 미확인 항목(KOSIS, TASIS, 지도, 로고, 폰트) 원문 확인
