import json

import numpy as np
import pytest
from data_quality import ROOT
from run_v2 import build, json_scalar
from test_golden import assert_same
from threadpoolctl import threadpool_limits


@pytest.fixture(scope="module")
def report():
    with threadpool_limits(1):
        return json.loads(json.dumps(build(), allow_nan=False, default=json_scalar))


def test_v2_reproduces_committed_report(report):
    committed = json.loads((ROOT / "analysis/output/v2/report.json").read_text(encoding="utf-8"))
    assert_same(report, committed)


def test_regional_contributions_and_baseline(report):
    legacy = json.loads((ROOT / "analysis/output/regions.json").read_text(encoding="utf-8"))
    for old, new in zip(legacy, report["regions"], strict=True):
        assert (old["sido"], old["sigungu"]) == (new["sido"], new["sigungu"])
        assert old["burden"] == pytest.approx(new["estimates"]["burden"]["observed"], abs=0.0001)
        assert old["burden_resid_z"] == pytest.approx(new["estimates"]["burden"]["residual_z"], abs=0.0001)
        for outcome in new["estimates"].values():
            assert outcome["expected"] == pytest.approx(outcome["reference_mean"] + sum(outcome["contributions"].values()))
            assert outcome["difference"] == pytest.approx(outcome["observed"] - outcome["expected"])


def test_models_clusters_and_spatial_contract(report):
    assert len(report["evaluation"]) == 48
    for result in report["evaluation"]:
        assert len(result["folds"]) == 5
        assert sum(fold["n"] for fold in result["folds"]) == len(report["regions"])
        assert 0 <= result["mae"] <= result["rmse"]
        assert np.isfinite(result["r2"])
    assert sum(group["n"] for group in report["clusters"]["profiles"]) == len(report["regions"])
    spatial = report["spatial"]
    assert spatial["status"] == "ok"
    neighbors = {r["name"]: set(r["neighbors"]) for r in spatial["regions"]}
    assert len(neighbors) == report["quality"]["gangwon"]
    for name, adjacent in neighbors.items():
        assert adjacent and name not in adjacent
        assert all(name in neighbors[other] for other in adjacent)
    assert len(spatial["measures"]) == 10
    for measure in spatial["measures"].values():
        assert 0 < measure["p"] <= measure["holm_p"] <= 1
        assert len(measure["local"]) == len(neighbors)
