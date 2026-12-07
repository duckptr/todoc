import json
from collections import defaultdict
from itertools import combinations

import numpy as np
from data_quality import ROOT
from statsmodels.stats.multitest import multipletests

from analysis import SEED

PERMUTATIONS = 999


def adjacency(names):
    geo = json.loads((ROOT / "web/src/data/gangwon.geo.json").read_text(encoding="utf-8"))
    if geo["type"] != "FeatureCollection" or "crs" in geo:
        raise ValueError("Expected GeoJSON longitude/latitude FeatureCollection")
    owners = defaultdict(set)
    codes = {}
    for feature in geo["features"]:
        name = feature["properties"]["name"]
        code = feature["properties"]["code"]
        if name in codes or code in codes.values() or not (code.isdigit() and len(code) == 5):
            raise ValueError(f"Invalid or duplicate map key: {name}, {code}")
        codes[name] = code
        geometry = feature["geometry"]
        if geometry["type"] not in {"Polygon", "MultiPolygon"}:
            raise ValueError(f"Unsupported geometry for {name}")
        polygons = [geometry["coordinates"]] if geometry["type"] == "Polygon" else geometry["coordinates"]
        for polygon in polygons:
            for ring in polygon:
                points = np.array(ring)
                if (
                    len(points) < 4 or not np.array_equal(points[0], points[-1])
                    or not np.isfinite(points).all()
                    or not ((points[:, 0] >= 124) & (points[:, 0] <= 132)).all()
                    or not ((points[:, 1] >= 33) & (points[:, 1] <= 39)).all()
                    or np.isclose(np.sum(points[:-1, 0] * points[1:, 1] - points[1:, 0] * points[:-1, 1]), 0)
                ):
                    raise ValueError(f"Invalid geographic ring: {name}")
                for a, b in zip(ring, ring[1:]):
                    if a != b:
                        owners[tuple(sorted((tuple(a), tuple(b))))].add(name)
    if set(names) != set(codes):
        raise ValueError("Gangwon map and tabular region names differ")
    index = {name: i for i, name in enumerate(names)}
    binary = np.zeros((len(names), len(names)))
    for group in owners.values():
        for a, b in combinations(group, 2):
            binary[index[a], index[b]] = binary[index[b], index[a]] = 1
    return codes, binary


def moran(values, weights, rng):
    n = len(values)
    z = values - values.mean()
    squared = z @ z
    lag = weights @ z
    observed = n / weights.sum() * (z @ lag) / squared
    shuffled = np.array([rng.permutation(z) for _ in range(PERMUTATIONS)])
    simulation = n / weights.sum() * np.sum((shuffled @ weights.T) * shuffled, axis=1) / squared
    # Global randomization expectation with zero diagonal.
    expected = -1 / (n - 1)
    p = (1 + np.count_nonzero(abs(simulation - expected) >= abs(observed - expected))) / (PERMUTATIONS + 1)
    local = []
    for i in range(n):
        other = np.delete(z, i)
        nonself = np.delete(weights[i], i)
        statistic = (n - 1) * z[i] * lag[i] / squared
        conditional = (n - 1) * z[i] * np.array([rng.permutation(other) @ nonself for _ in range(PERMUTATIONS)]) / squared
        center = -(z[i] ** 2) / squared
        p_local = (1 + np.count_nonzero(abs(conditional - center) >= abs(statistic - center) - 1e-12)) / (PERMUTATIONS + 1)
        quadrant = ("H" if z[i] >= 0 else "L") + ("H" if lag[i] >= 0 else "L")
        local.append({"i": statistic, "p": p_local, "quadrant": quadrant})
    for row, adjusted in zip(local, multipletests([row["p"] for row in local], method="holm")[1]):
        row["holm_p"] = adjusted
    return {"i": observed, "p": p, "local": local}


def spatial(frame, fits):
    mask = frame.is_gangwon
    names = frame.loc[mask, "sigungu"].to_list()
    codes, binary = adjacency(names)
    rows = [
        {"name": name, "legacy_code": codes[name], "neighbors": [names[j] for j in np.flatnonzero(binary[i])]}
        for i, name in enumerate(names)
    ]
    degree = binary.sum(axis=1)
    if (degree == 0).any():
        return {"regions": rows, "permutations": PERMUTATIONS, "status": "islands", "measures": {}}
    reachable = {0}
    for _ in names:
        reachable |= {int(j) for i in reachable for j in np.flatnonzero(binary[i])}
    if len(reachable) != len(names):
        return {"regions": rows, "permutations": PERMUTATIONS, "status": "disconnected", "measures": {}}
    weights = binary / degree[:, None]
    rng = np.random.default_rng(SEED)
    measures = {
        f"{name}_{kind}": moran(series.loc[mask].to_numpy(), weights, rng)
        for name, fit in fits.items()
        for kind, series in (("observed", frame[name]), ("residual", fit.resid))
    }
    for measure, p in zip(measures.values(), multipletests([m["p"] for m in measures.values()], method="holm")[1]):
        measure["holm_p"] = p
    return {"regions": rows, "permutations": PERMUTATIONS, "status": "ok", "measures": measures}

