# 강원 건강격차 지도

전국 시군구의 소득·고령화 수준으로 흡연·비만·고혈압·당뇨 지표를 예측하고,
예측보다 건강이 나쁜 강원 시군을 찾아 맞춤 보건 프로그램을 제안하는 프로젝트.

## 폴더 구조

```
data/raw/          원자료 (KOSIS, 국세청 TASIS)
data/processed/    병합된 시군구 테이블 (merged.csv)
analysis/          preprocess.py, analysis.py, output/(결과 JSON·CSV)
web/               React(Vite + TypeScript) 사이트
```

## 실행

```bash
# 1) 분석 (Python 3.10+, 검증 버전 3.12)
pip install -r requirements-lock.txt   # 검증된 고정 버전 (범위 지정은 requirements.txt)
python analysis/preprocess.py
python analysis/analysis.py        # web/src/data/*.json 자동 갱신

# 2) 사이트
cd web
npm install
npm run dev                         # http://localhost:5173
npm run build                       # dist/ 정적 파일 (Vercel, GitHub Pages 등에 배포 가능)
```

### 테스트

```bash
pip install -r requirements-dev.txt && pytest   # 원자료 체크섬, 분석 재현성(골든 테스트)
cd web && npm test && npm run test:e2e          # 단위 테스트, 브라우저 스모크 테스트
```

## 라이선스

직접 작성한 소스코드는 [MIT](LICENSE)입니다. 데이터, 지도, 로고, 폰트 등은 MIT 대상이 아니며 [DATA_LICENSE.md](DATA_LICENSE.md)에 출처와 이용조건 확인 상태를 기록합니다.

## 원자료 파일명 (data/raw/)

| 파일 | 내용 | 출처 |
|---|---|---|
| smoking_2025.csv | 시·군·구별 현재흡연율 (표준화율) | 질병관리청 지역사회건강조사, KOSIS |
| obesity_2025.csv | 시·군·구별 비만율(자가보고) | 〃 |
| hypertension_2025.csv | 시·군·구별 고혈압 진단 경험률(30세 이상) | 〃 |
| diabetes_2025.csv | 시·군·구별 당뇨병 진단 경험률(30세 이상) | 〃 |
| income_by_residence.xlsx | 4-2-15 시·군·구별 근로소득 연말정산 신고현황(주소지), 2024년 귀속 | 국세청 TASIS |
| population_2025.csv | 시군구/성/연령(5세)별 주민등록연앙인구, 2025 | 행정안전부, KOSIS |

## 분석 방법

1. **상관분석**: 4개 건강지표와 소득·고령인구비율 간 Pearson/Spearman 상관
2. **회귀 잔차**: `건강지표 ~ log(1인당 총급여) + 고령인구비율` (OLS, 전국 229개 시군구).
   표준화 잔차가 양수면 예측보다 나쁨
3. **K-means 군집**: 6개 변수 표준화 후 k=4 (실루엣 점수 함께 제시)
4. **프로그램 매칭**: 지표가 전국 상위 25%이거나 표준화 잔차 ≥ 1인 경우 해당 지표 프로그램 추천

건강부담지수 = 4개 지표 z-score의 평균.
