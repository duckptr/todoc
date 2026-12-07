import pandas as pd
from data_quality import ROOT, audit


def test_processed_source_contract():
    result = audit(pd.read_csv(ROOT / "data/processed/merged.csv"))
    assert result["regions"] == 229
    assert result["gangwon"] == 18
    assert all(source["matched"] == result["regions"] for source in result["sources"].values())
