import json
from itertools import combinations

import numpy as np
from data_quality import ROOT
from sklearn.cluster import AgglomerativeClustering, KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import adjusted_rand_score, calinski_harabasz_score, davies_bouldin_score, silhouette_score
from sklearn.preprocessing import StandardScaler
from statistics_v2 import FEATURES

from analysis import HEALTH, SEED


def cluster(frame):
    features = [*HEALTH, *FEATURES]
    raw = frame[features]
    scaled = StandardScaler().fit_transform(raw)
    diagnostics = []
    chosen = None
    for k in range(2, 8):
        fit = KMeans(n_clusters=k, n_init=50, random_state=SEED).fit(scaled)
        starts = [KMeans(n_clusters=k, n_init=1, random_state=seed).fit_predict(scaled) for seed in range(20)]
        bootstrap = []
        for seed in range(20):
            sample = np.random.default_rng(seed).integers(len(raw), size=len(raw))
            scaler = StandardScaler().fit(raw.iloc[sample])
            model = KMeans(n_clusters=k, n_init=20, random_state=seed).fit(scaler.transform(raw.iloc[sample]))
            bootstrap.append(adjusted_rand_score(fit.labels_, model.predict(scaler.transform(raw))))
        diagnostics.append({
            "k": k, "inertia": fit.inertia_, "silhouette": silhouette_score(scaled, fit.labels_),
            "davies_bouldin": davies_bouldin_score(scaled, fit.labels_),
            "calinski_harabasz": calinski_harabasz_score(scaled, fit.labels_),
            "seed_ari_median": np.median([adjusted_rand_score(a, b) for a, b in combinations(starts, 2)]),
            "bootstrap_ari_median": np.median(bootstrap), "bootstrap_ari_min": np.min(bootstrap),
        })
        if k == 4:
            chosen = fit.labels_
    levels = frame.assign(group=chosen).groupby("group").burden.mean().sort_values().index
    labels = np.array([{group: i for i, group in enumerate(levels)}[label] for label in chosen])
    legacy = json.loads((ROOT / "analysis/output/regions.json").read_text(encoding="utf-8"))
    ward = AgglomerativeClustering(n_clusters=4).fit_predict(scaled)
    pca = PCA(n_components=2)
    scores = pca.fit_transform(scaled)
    return {
        "k": 4, "features": features, "diagnostics": diagnostics,
        "legacy_ari": adjusted_rand_score([row["cluster"] for row in legacy], labels),
        "ward_ari": adjusted_rand_score(ward, labels),
        "ward_silhouette": silhouette_score(scaled, ward),
        "pca_variance": pca.explained_variance_ratio_.tolist(),
        "profiles": [
            {"group": i, "n": int((labels == i).sum()), "mean": raw[labels == i].mean().to_dict(),
             "z": dict(zip(features, scaled[labels == i].mean(axis=0)))}
            for i in range(4)
        ],
        "points": [
            {"sido": row.sido, "sigungu": row.sigungu, "group": labels[i], "pc1": scores[i, 0], "pc2": scores[i, 1]}
            for i, row in frame.iterrows()
        ],
    }

