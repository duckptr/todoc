# ARCHITECTURE

## 1. 현재 구조 (main @ dcb29ca)

```
┌──────────────┐   preprocess.py   ┌──────────────────────┐   analysis.py   ┌───────────────────────┐
│ data/raw/    │ ────────────────▶ │ data/processed/      │ ──────────────▶ │ analysis/output/*.json │
│ KOSIS CSV ×5 │  이름 기반 병합     │ merged.csv (229행)   │  OLS · K-means  │ web/src/data/*.json    │ (동일 사본)
│ TASIS XLSX   │                   └──────────────────────┘                 └───────────┬───────────┘
└──────────────┘                                                                        │ import (번들 포함)
                                                                                        ▼
                                                      ┌──────────────────────────────────────────────┐
                                                      │ web (React + Vite, HashRouter)               │
                                                      │  data.ts ── 타입 단언, 군집 이름 하드코딩      │
                                                      │  pages: Map / Compare / Cluster / Sources     │
                                                      │  GangwonMap (d3-geo, 강원 GeoJSON 2013)       │
                                                      └──────────────────────────────────────────────┘
```

특징: 서버 없음, 빌드 시점에 데이터 고정, 지역 키는 이름 문자열.

## 2. 목표 구조 (제안)

```
todoc/
├─ AGENTS.md  AUDIT.md  ROADMAP.md  HANDOFF.md  ARCHITECTURE.md  README.md  LICENSE
├─ data/
│  ├─ raw/                 # 불변. 기존 파일 그대로 유지
│  │  └─ MANIFEST.json     # sha256, 출처, 통계표, 시점, 수집일, 이용조건
│  ├─ reference/           # 행정코드 대응표, 경계 TopoJSON (출처 명시)
│  └─ processed/           # 파이프라인 중간 산출물
├─ analysis/               # 기존 이름 유지 (기존 실행 명령 호환)
│  ├─ pyproject.toml  uv.lock
│  ├─ preprocess.py  analysis.py   # 얇은 진입점으로 유지
│  ├─ todoc_analysis/
│  │  ├─ ingest/           # 원자료별 로더 + pandera 스키마
│  │  ├─ indicators.py     # 지표 레지스트리 (정의·단위·방향·출처)
│  │  ├─ models/           # ols.py, spatial.py, clustering.py, uncertainty.py
│  │  ├─ explain/          # 선형 기여도 분해, (조건부) SHAP
│  │  └─ export.py         # 버전된 데이터 계약 출력
│  ├─ tests/               # 골든 테스트, 단위 테스트
│  └─ output/v1/ v2/       # 결과 버전별 보존
├─ web/
│  ├─ public/data/         # export.py 산출물 (fetch로 로드)
│  └─ src/
│     ├─ app/              # 라우팅, 레이아웃
│     ├─ features/         # overview, region, compare, clusters, methodology, (ask)
│     ├─ components/ui/    # 디자인 시스템 컴포넌트
│     ├─ components/viz/   # ChoroplethMap, Scatter, Legend, DataTable(대체 표)
│     ├─ lib/data/         # zod 스키마, 로더, 셀렉터
│     └─ test/
├─ api/                    # (Phase 6, 선택) 서버리스 에이전트 함수
└─ .github/workflows/      # ci.yml, deploy.yml
```

## 3. 데이터 계약 (안)

```jsonc
// public/data/v2/manifest.json
{ "version": "2.0.0", "generated_at": "...", "source_manifest_sha": "...",
  "indicators": [{ "id": "smoking", "label": "현재흡연율", "unit": "%", "higher_is_worse": true,
                   "source": "질병관리청 지역사회건강조사", "year": 2025, "measure": "연령표준화율" }] }

// public/data/v2/regions.json   — 지역 키 = 행정코드
[{ "code": "51110", "sido_code": "51", "name": "춘천시",
   "values":   { "smoking": { "value": 0, "se": 0, "n": 0 } },
   "expected": { "smoking": { "value": 0, "ci": [0, 0], "contrib": { "log_income": 0, "aged_ratio": 0 } } },
   "flags":    { "smoking": "above_expected | within_uncertainty | below_expected" } }]
```
(위 값은 형식 설명용 자리표시자이며 실제 데이터가 아닙니다.)

## 4. 원칙

- 단방향 흐름: `raw → analysis → public/data → web`. 웹은 분석 결과를 읽기만 합니다.
- 화면의 해석 문구(유의성, 군집 이름 등)는 분석 산출물의 메타데이터에서 생성하고, 코드에 고정하지 않습니다.
- CI가 "원자료 체크섬 → 파이프라인 재실행 → 커밋된 산출물과 비교"를 매번 검증합니다.
