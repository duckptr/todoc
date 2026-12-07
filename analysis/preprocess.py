"""
전처리: 원자료 6종을 시군구 단위 하나의 테이블로 병합한다.

입력 (data/raw/)
  smoking_2025.csv       KOSIS 지역사회건강조사 - 시·군·구별 현재흡연율 (2025)
  obesity_2025.csv       KOSIS 지역사회건강조사 - 시·군·구별 비만율(자가보고) (2025)
  hypertension_2025.csv  KOSIS 지역사회건강조사 - 시·군·구별 고혈압 진단 경험률(30세 이상) (2025)
  diabetes_2025.csv      KOSIS 지역사회건강조사 - 시·군·구별 당뇨병 진단 경험률(30세 이상) (2025)
  income_by_residence.xlsx  국세청 TASIS 4-2-15 시·군·구별 근로소득 연말정산 신고현황(주소지)
  population_2025.csv    KOSIS 시군구/성/연령(5세)별 주민등록연앙인구 (2025)  ※ 없으면 고령비율 없이 진행

출력
  data/processed/merged.csv
"""
import re
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "processed"
OUT.mkdir(parents=True, exist_ok=True)

SIDO_FULL = [
    "서울특별시", "부산광역시", "대구광역시", "인천광역시", "광주광역시", "대전광역시",
    "울산광역시", "세종특별자치시", "경기도", "강원특별자치도", "충청북도", "충청남도",
    "전북특별자치도", "전라남도", "경상북도", "경상남도", "제주특별자치도",
]
SIDO_SHORT = {
    "서울": "서울특별시", "부산": "부산광역시", "대구": "대구광역시", "인천": "인천광역시",
    "광주": "광주광역시", "대전": "대전광역시", "울산": "울산광역시", "세종": "세종특별자치시",
    "경기": "경기도", "강원": "강원특별자치도", "충북": "충청북도", "충남": "충청남도",
    "전북": "전북특별자치도", "전남": "전라남도", "경북": "경상북도", "경남": "경상남도",
    "제주": "제주특별자치도",
}
# 옛 시도 명칭도 허용 (인구 파일 등에서 나올 수 있음)
SIDO_ALIAS = {
    "강원도": "강원특별자치도", "전라북도": "전북특별자치도", "제주도": "제주특별자치도",
    **SIDO_SHORT, **{s: s for s in SIDO_FULL},
}


def clean_name(s: str) -> str:
    s = str(s).strip()
    s = re.sub(r"\(.*?\)", "", s)  # 미추홀구(남구) -> 미추홀구
    return s.strip()


# ---------------------------------------------------------------- 건강지표
HEALTH_FILES = {
    "smoking": "smoking_2025.csv",
    "obesity": "obesity_2025.csv",
    "hypertension": "hypertension_2025.csv",
    "diabetes": "diabetes_2025.csv",
}


def load_health(var: str, fname: str) -> pd.DataFrame:
    df = pd.read_csv(RAW / fname, header=None, skiprows=2, encoding="utf-8-sig")
    df.columns = ["sido", "sigungu", "sub", "n", "crude", "crude_se", "std", "std_se"]
    # 시군구 소계 행만 사용 (시 산하 구/보건소 단위 행은 제외)
    df = df[(df["sigungu"] != "소계") & (df["sub"] == "소계")].copy()
    df["sido"] = df["sido"].map(clean_name)
    df["sigungu"] = df["sigungu"].map(clean_name)
    df = df.rename(columns={"std": var, "std_se": f"{var}_se", "n": f"{var}_n"})
    return df[["sido", "sigungu", var, f"{var}_se", f"{var}_n"]]


# ---------------------------------------------------------------- 소득
def load_income() -> pd.DataFrame:
    xls = pd.ExcelFile(RAW / "income_by_residence.xlsx")
    rows, sido = [], None
    for sheet in xls.sheet_names:
        d = pd.read_excel(xls, sheet, header=None, skiprows=12)
        for name, people, amount in zip(d[0], d[4], d[5]):
            if not isinstance(name, str) or pd.isna(people):
                continue
            raw = name
            name = clean_name(name)
            if name == "전국" or name.startswith("기타"):
                continue  # 시트마다 반복되는 전국 행, 소재불명 기타 행
            if not raw.startswith(" "):  # 들여쓰기 없음 = 시도 행
                sido = SIDO_ALIAS.get(name, name)
                if sido == "세종특별자치시":  # 세종은 하위 시군구가 없음
                    rows.append((sido, "세종시", people, amount))
                continue
            rows.append((sido, name, people, amount))
    df = pd.DataFrame(rows, columns=["sido", "sigungu", "income_n", "income_total_mil"])
    # 1인당 평균 총급여(과세대상근로소득), 만원 단위
    df["income"] = df["income_total_mil"] / df["income_n"] * 100
    return df


# ---------------------------------------------------------------- 인구 (고령인구비율)
def load_population() -> pd.DataFrame | None:
    path = RAW / "population_2025.csv"
    if not path.exists():
        print("[경고] population_2025.csv 없음 - 고령인구비율 없이 진행")
        return None
    df = pd.read_csv(path, encoding="utf-8-sig")
    region_col, sex_col, age_col = df.columns[:3]
    year_col = "2025" if "2025" in df.columns else df.columns[-1]
    df = df[df[sex_col] == "계"]

    # 중구·동구·고성군처럼 이름이 겹치는 시군구가 있으므로 이름으로 groupby 하지 않고
    # 파일 순서대로 "연속된 같은 지역 블록"을 하나의 지역으로 본다.
    block = (df[region_col] != df[region_col].shift()).cumsum()
    rows, sido = [], None
    for _, g in df.groupby(block, sort=False):
        region = g[region_col].iloc[0]
        name = clean_name(region)
        # 세종은 1레벨·2레벨 이름이 같아 블록이 이어붙으므로 연령별 첫 행만 사용
        g = g.drop_duplicates(subset=[age_col])
        parts = name.split()
        if len(parts) >= 2 and parts[0] in SIDO_ALIAS:  # "강원특별자치도 춘천시" 형태
            sido, sg = SIDO_ALIAS[parts[0]], " ".join(parts[1:])
        elif name in SIDO_ALIAS:  # 시도 행
            sido = SIDO_ALIAS[name]
            if sido == "세종특별자치시":
                sg = "세종시"
            else:
                continue
        elif name == "전국":
            continue
        else:
            sg = name
        ages = g.set_index(age_col)[year_col].astype(float)
        total = ages.get("계")
        # 65세 이상 = 5세 구간(65-69 ~ 95-99) + 100세 이상
        # ("80세 이상", "85세 이상" 같은 누적 행은 중복이므로 제외)
        old = sum(
            v for k, v in ages.items()
            if (m := re.match(r"(\d+)\s*-\s*\d+세", str(k))) and int(m.group(1)) >= 65
        ) + ages.get("100세 이상", 0)
        rows.append((sido, sg, total, old))

    pop = pd.DataFrame(rows, columns=["sido", "sigungu", "pop_total", "pop_65plus"])
    # "수원시장안구"처럼 구 단위로 나뉜 경우 시 단위로 합산
    pop["sigungu"] = pop["sigungu"].str.replace(r"^(\S+시)\s*\S+구$", r"\1", regex=True)
    pop = pop.groupby(["sido", "sigungu"], as_index=False).sum()
    pop["aged_ratio"] = pop["pop_65plus"] / pop["pop_total"] * 100
    return pop


def main():
    health = None
    for var, fname in HEALTH_FILES.items():
        h = load_health(var, fname)
        health = h if health is None else health.merge(h, on=["sido", "sigungu"], how="outer", validate="one_to_one")

    income = load_income()
    merged = health.merge(income, on=["sido", "sigungu"], how="left", indicator=True, validate="one_to_one")
    miss = merged[merged["_merge"] != "both"][["sido", "sigungu"]]
    if len(miss):
        print("[경고] 소득 매칭 실패:", miss.values.tolist())
    merged = merged.drop(columns="_merge")

    pop = load_population()
    if pop is not None:
        merged = merged.merge(pop, on=["sido", "sigungu"], how="left", validate="one_to_one")
        miss = merged[merged["aged_ratio"].isna()][["sido", "sigungu"]]
        if len(miss):
            print("[경고] 인구 매칭 실패:", miss.values.tolist())

    merged["is_gangwon"] = merged["sido"] == "강원특별자치도"
    merged.to_csv(OUT / "merged.csv", index=False, encoding="utf-8-sig")
    print(f"저장: {OUT / 'merged.csv'}  ({len(merged)}개 시군구, 강원 {merged['is_gangwon'].sum()}개)")
    print(merged.describe().round(1).to_string())


if __name__ == "__main__":
    sys.exit(main())
