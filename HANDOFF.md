# HANDOFF

## 현재 상태 (2026-12-07)

- 브랜치: `renewal` (기준 `main @ dcb29ca`). 원격 push 안 함, main 병합 안 함
- 단계: **Phase 0 완료 → Phase 1 착수 승인 대기**
- 서비스 코드(analysis/, web/, data/) 변경: **없음**

## 이번 세션 변경사항

| 파일 | 내용 |
|---|---|
| `AGENTS.md` | 개발 규칙 (브랜치, 데이터 원칙, 보안, 검증) |
| `AUDIT.md` | 기존 프로젝트 전수 분석 결과 |
| `ROADMAP.md` | 기술 스택 제안, Phase 1~7 계획, 결정 기록 |
| `ARCHITECTURE.md` | 현재 구조와 목표 구조, 데이터 계약 안 |
| `HANDOFF.md` | 이 문서 |

## 테스트 결과

작업 트리를 건드리지 않도록 `git archive HEAD`로 임시 폴더에 복제해서 실행했습니다.

| 테스트 | 결과 |
|---|---|
| Python venv + `pip install -r requirements.txt` (Py 3.12.8) | 성공 |
| `python analysis/preprocess.py` | 성공, 229개 시군구 (강원 18), 매칭 경고 없음 |
| `python analysis/analysis.py` | 성공 |
| 재생성 결과와 커밋된 `merged.csv`, JSON 5종 비교 | **모두 일치** (차이 0건, 허용오차 1e-3) |
| `npm ci` / `npm run lint` | 성공 / 경고 0 |
| `npm run build` | 성공. 번들 525 kB로 500 kB 경고 |
| `npm audit` | 10건 (critical 1·high 1는 각각 개발용 cross-spawn, 런타임 react-router) |
| 비밀값 스캔 (작업 트리와 히스토리) | 발견 없음 |
| 브라우저 실화면 확인 | 하지 않음 |

## 핵심 발견

1. 기존 분석은 현재 데이터와 코드로 그대로 재현됩니다. 다만 Python 의존성 버전이 고정돼 있지 않습니다.
2. 강원의 잔차 기반 프로그램 추천 21건 중 8건은 표본오차 범위 안에 있습니다 (AUDIT M1).
3. 강원 18곳 중 15곳의 잔차가 양수라 공간 의존성이나 누락 변수를 검토해야 합니다 (AUDIT M2).
4. 런타임 의존성 react-router에 high 취약점이 있고, 수정하려면 v7로 메이저 업그레이드해야 합니다.
5. 지역 키가 이름 문자열이라 전국으로 확장하면 충돌합니다 (중구 6곳 등).

## 다음 작업 (승인 후)

Phase 1 기반 정비 (화면과 결과 변화 없음):
1. 루트 `.gitignore` 보강
2. `pyproject.toml` + `uv.lock`, ruff
3. 골든 테스트 (pytest)
4. `data/raw/MANIFEST.json` (체크섬, 출처)
5. react-router 7, `npm audit fix`, Vitest
6. GitHub Actions CI

## 소유자 결정이 필요한 사항

- D4 스타일 시스템: Tailwind + Radix 대 기존 CSS + Radix
- D6 AI 에이전트(Phase 6) 도입 여부. 도입하면 서버리스, API 키, 비용이 생김
- 원자료 이용조건(공공누리 유형 등) 확인과 코드 LICENSE 종류
