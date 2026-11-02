"""
분석: 상관분석 -> 회귀 잔차(기대 대비 건강수준) -> K-means 군집 -> 강원 맞춤 프로그램 매칭
결과는 web/src/data/*.json 과 analysis/output/ 에 저장한다.

실행: python analysis/preprocess.py && python analysis/analysis.py
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
import statsmodels.api as sm
from scipy import stats
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "processed" / "merged.csv"
OUT = ROOT / "analysis" / "output"
WEB = ROOT / "web" / "src" / "data"
OUT.mkdir(parents=True, exist_ok=True)
WEB.mkdir(parents=True, exist_ok=True)

SEED = 42
HEALTH = ["smoking", "obesity", "hypertension", "diabetes"]
LABEL = {
    "smoking": "현재흡연율",
    "obesity": "비만율",
    "hypertension": "고혈압 진단경험률",
    "diabetes": "당뇨병 진단경험률",
    "income": "1인당 평균 총급여",
    "aged_ratio": "고령인구비율",
    "burden": "건강부담지수",
}

# 지표별 권장 프로그램 (팀원 조사 결과로 구체화할 자리)
PROGRAMS = {
    "smoking": {
        "title": "찾아가는 금연 지원",
        "desc": "보건소 금연클리닉 이동 운영, 사업장·마을회관 방문 상담, 금연 성공 인센티브",
    },
    "obesity": {
        "title": "생활 속 신체활동·영양 개선",
        "desc": "걷기 챌린지, 마을 단위 운동교실, 모바일 헬스케어 연계 체중관리",
    },
    "hypertension": {
        "title": "고혈압 조기발견·관리",
        "desc": "경로당 순회 혈압 측정, 고혈압 등록관리, 저염 식생활 교육",
    },
    "diabetes": {
        "title": "당뇨병 예방·합병증 관리",
        "desc": "혈당 측정 및 당뇨 고위험군 선별, 방문건강관리, 합병증 검사 연계",
    },
}


def to_py(o):
    """numpy 타입을 JSON 직렬화 가능하게 변환"""
    if isinstance(o, (np.floating,)):
        return None if np.isnan(o) else round(float(o), 4)
    if isinstance(o, (np.integer,)):
        return int(o)
    if isinstance(o, np.bool_):
        return bool(o)
    if isinstance(o, float) and np.isnan(o):
        return None
    raise TypeError(type(o))


def dump(name, obj):
    for d in (OUT, WEB):
        with open(d / name, "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=1, default=to_py)


def main():
    df = pd.read_csv(DATA)
    has_aged = "aged_ratio" in df.columns and df["aged_ratio"].notna().all()
    predictors = ["income", "aged_ratio"] if has_aged else ["income"]
    if not has_aged:
        print("[경고] 고령인구비율 없음 - 소득만으로 모델링 (인구 파일 받으면 다시 실행)")

    # 소득은 로그 변환 (서초·강남 등 극단값 영향 완화)
    df["log_income"] = np.log(df["income"])
    X_cols = ["log_income"] + (["aged_ratio"] if has_aged else [])

    # 건강부담지수: 4개 지표 z-score 평균 (높을수록 나쁨)
    z = (df[HEALTH] - df[HEALTH].mean()) / df[HEALTH].std()
    for v in HEALTH:
        df[f"{v}_z"] = z[v]
    df["burden"] = z.mean(axis=1)

    # ------------------------------------------------------------ 1. 상관분석
    corr_vars = HEALTH + predictors
    corr = {"vars": corr_vars, "labels": [LABEL[v] for v in corr_vars], "pearson": [], "spearman": [], "p": []}
    for a in corr_vars:
        rp, rs, pp = [], [], []
        for b in corr_vars:
            r, p = stats.pearsonr(df[a], df[b])
            rho, _ = stats.spearmanr(df[a], df[b])
            rp.append(r); rs.append(rho); pp.append(p)
        corr["pearson"].append(rp); corr["spearman"].append(rs); corr["p"].append(pp)
    dump("correlation.json", corr)

    # ------------------------------------------------------------ 2. 회귀 + 잔차
    models = {}
    X = sm.add_constant(df[X_cols])
    for y in HEALTH + ["burden"]:
        m = sm.OLS(df[y], X).fit()
        df[f"{y}_pred"] = m.fittedvalues
        df[f"{y}_resid"] = m.resid
        # 표준화 잔차: +면 예측보다 나쁨, -면 예측보다 좋음
        df[f"{y}_resid_z"] = m.resid / m.resid.std()
        models[y] = {
            "label": LABEL[y],
            "r2": m.rsquared,
            "adj_r2": m.rsquared_adj,
            "n": int(m.nobs),
            "coef": {k: {"b": m.params[k], "p": m.pvalues[k], "se": m.bse[k]} for k in m.params.index},
        }
    dump("regression.json", models)

    # ------------------------------------------------------------ 3. K-means 군집
    feat = HEALTH + predictors
    Xs = StandardScaler().fit_transform(df[feat])
    sil = {}
    for k in range(2, 8):
        lab = KMeans(n_clusters=k, n_init=50, random_state=SEED).fit_predict(Xs)
        sil[k] = silhouette_score(Xs, lab)
    K = 4  # 해석 가능성 기준 고정. 실루엣 점수는 보고서에 함께 제시
    km = KMeans(n_clusters=K, n_init=50, random_state=SEED).fit(Xs)
    df["cluster_raw"] = km.labels_

    # 군집 번호를 건강부담지수 낮은 순으로 재정렬 (0 = 가장 양호)
    order = df.groupby("cluster_raw")["burden"].mean().sort_values().index.tolist()
    remap = {old: new for new, old in enumerate(order)}
    df["cluster"] = df["cluster_raw"].map(remap)

    nat_mean = df[feat].mean()
    nat_std = df[feat].std()
    profiles = []
    for c in range(K):
        g = df[df["cluster"] == c]
        means = g[feat].mean()
        zc = (means - nat_mean) / nat_std
        # 자동 설명: 평균보다 0.5 SD 이상 벗어난 특성
        tags = []
        for v in feat:
            if zc[v] >= 0.5:
                tags.append(f"{LABEL[v]} 높음")
            elif zc[v] <= -0.5:
                tags.append(f"{LABEL[v]} 낮음")
        profiles.append({
            "id": c,
            "n": len(g),
            "n_gangwon": int(g["is_gangwon"].sum()),
            "mean": means.to_dict(),
            "z": zc.to_dict(),
            "tags": tags,
            "burden": g["burden"].mean(),
            "members_gangwon": g.loc[g["is_gangwon"], "sigungu"].tolist(),
        })
    dump("clusters.json", {
        "k": K,
        "features": feat,
        "silhouette": {str(k): v for k, v in sil.items()},
        "profiles": profiles,
    })

    # ------------------------------------------------------------ 4. 강원 맞춤 프로그램
    def recommend(row):
        recs = []
        for v in HEALTH:
            q75 = df[v].quantile(0.75)
            worse_than_expected = row[f"{v}_resid_z"] >= 1.0
            high = row[v] >= q75
            if worse_than_expected or high:
                reason = []
                if high:
                    reason.append("전국 상위 25%")
                if worse_than_expected:
                    reason.append(f"예측보다 {row[v] - row[f'{v}_pred']:+.1f}%p")
                recs.append({
                    "indicator": v,
                    "priority": float(row[f"{v}_resid_z"]) + (0.5 if high else 0),
                    "reason": ", ".join(reason),
                    **PROGRAMS[v],
                })
        return sorted(recs, key=lambda r: -r["priority"])

    # ------------------------------------------------------------ 5. 내보내기
    keep = ["sido", "sigungu", "is_gangwon", "cluster", "burden", "burden_resid_z", "income"] + \
        (["aged_ratio"] if has_aged else []) + HEALTH + \
        [f"{v}_z" for v in HEALTH] + [f"{v}_pred" for v in HEALTH] + [f"{v}_resid_z" for v in HEALTH]
    records = []
    for _, r in df.iterrows():
        rec = {k: r[k] for k in keep}
        rec["rank_burden"] = int((df["burden"] > r["burden"]).sum() + 1)  # 1 = 가장 나쁨
        if r["is_gangwon"]:
            rec["programs"] = recommend(r)
        records.append(rec)
    dump("regions.json", records)

    dump("meta.json", {
        "has_aged_ratio": has_aged,
        "n_regions": len(df),
        "national": {v: {"mean": df[v].mean(), "median": df[v].median(), "q25": df[v].quantile(.25), "q75": df[v].quantile(.75)}
                     for v in feat},
        "gangwon": {v: df.loc[df["is_gangwon"], v].mean() for v in feat},
        "labels": LABEL,
    })
    df.to_csv(OUT / "regions_full.csv", index=False, encoding="utf-8-sig")

    # ------------------------------------------------------------ 콘솔 요약
    print("== 상관계수(Pearson) ==")
    print(pd.DataFrame(corr["pearson"], index=corr_vars, columns=corr_vars).round(2).to_string())
    print("\n== 회귀 (y ~ log소득" + (" + 고령비율" if has_aged else "") + ") ==")
    for y, m in models.items():
        cs = ", ".join(f"{k}: b={c['b']:.2f} p={c['p']:.3f}" for k, c in m["coef"].items() if k != "const")
        print(f"{LABEL[y]:10s} R2={m['r2']:.3f}  {cs}")
    print("\n== 실루엣 ==", {k: round(v, 3) for k, v in sil.items()})
    for p in profiles:
        print(f"군집{p['id']} n={p['n']} (강원 {p['n_gangwon']}) {p['tags']} {p['members_gangwon']}")
    g = df[df["is_gangwon"]].sort_values("burden_resid_z", ascending=False)
    print("\n== 강원: 예측 대비 건강부담 (양수 = 예측보다 나쁨) ==")
    print(g[["sigungu", "burden", "burden_resid_z", "cluster"]].round(2).to_string(index=False))


if __name__ == "__main__":
    main()
