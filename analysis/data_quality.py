from pathlib import Path

import numpy as np
import pandas as pd
from preprocess import HEALTH_FILES, load_health, load_income, load_population

KEY = ["sido", "sigungu"]
HEALTH = list(HEALTH_FILES)
ROOT = Path(__file__).resolve().parents[1]


def audit(frame: pd.DataFrame) -> dict:
    """Check processed values against each source independently of the final merge."""
    indexed = frame.set_index(KEY, verify_integrity=True)
    checks = {}
    sources = {name: load_health(name, file) for name, file in HEALTH_FILES.items()}
    sources.update(income=load_income(), population=load_population())
    for name, source in sources.items():
        if source is None:
            raise ValueError(f"Missing required source: {name}")
        source = source.set_index(KEY, verify_integrity=True)
        missing = indexed.index.difference(source.index)
        if len(missing):
            raise ValueError(f"Unmatched {name}: {missing.tolist()}")
        values = source.loc[indexed.index]
        np.testing.assert_allclose(indexed[values.columns], values, rtol=1e-12)
        checks[name] = {
            "source_regions": len(source),
            "matched": len(values),
            "unused_regions": [list(key) for key in source.index.difference(indexed.index)],
        }
    numbers = frame.select_dtypes(include="number")
    if not np.isfinite(numbers).all().all():
        raise ValueError("Non-finite values in merged data")
    if not frame[HEALTH + ["aged_ratio"]].apply(lambda col: col.between(0, 100)).all().all():
        raise ValueError("Rate outside 0–100")
    for name in HEALTH:
        if not ((frame[f"{name}_se"] >= 0) & (frame[f"{name}_n"] > 0)).all():
            raise ValueError(f"Invalid survey SE or sample count: {name}")
    if not ((frame.income > 0) & (frame.income_n > 0) & (frame.pop_total > 0)).all():
        raise ValueError("Nonpositive income, filer count or population")
    if not frame.is_gangwon.eq(frame.sido.eq("강원특별자치도")).all():
        raise ValueError("Gangwon flag does not agree with jurisdiction")
    baseline = pd.read_json(ROOT / "analysis/output/regions.json")
    pd.testing.assert_index_equal(indexed.index, baseline.set_index(KEY, verify_integrity=True).index)
    for filename in ("regions", "meta", "clusters", "regression", "correlation"):
        left = ROOT / f"analysis/output/{filename}.json"
        right = ROOT / f"web/src/data/{filename}.json"
        if left.read_bytes() != right.read_bytes():
            raise ValueError(f"Legacy JSON differs from web copy: {filename}")
    return {
        "regions": len(frame),
        "gangwon": int(frame.is_gangwon.sum()),
        "duplicates": int(frame.duplicated(KEY).sum()),
        "missing": int(frame.isna().sum().sum()),
        "sources": checks,
    }
