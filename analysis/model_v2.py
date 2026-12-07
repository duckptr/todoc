import numpy as np
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.inspection import permutation_importance
from sklearn.linear_model import ElasticNet, Lasso, LinearRegression, Ridge
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
from sklearn.model_selection import GridSearchCV, GroupKFold, KFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from statistics_v2 import FEATURES

from analysis import HEALTH, SEED


def evaluate(frame):
    x = frame[FEATURES]
    groups = frame.sido
    candidates = {
        "OLS": (LinearRegression(), {}),
        "Ridge": (Ridge(), {"ridge__alpha": [0.1, 1, 10]}),
        "Lasso": (Lasso(), {"lasso__alpha": [0.01, 0.1, 0.5]}),
        "Elastic Net": (ElasticNet(), {"elasticnet__alpha": [0.01, 0.1, 0.5], "elasticnet__l1_ratio": [0.25, 0.75]}),
        "Random Forest": (
            RandomForestRegressor(n_estimators=100, random_state=SEED),
            {"randomforestregressor__max_depth": [2, 4], "randomforestregressor__min_samples_leaf": [5, 12]},
        ),
        "Gradient Boosting": (
            GradientBoostingRegressor(n_estimators=60, random_state=SEED),
            {"gradientboostingregressor__max_depth": [1, 2], "gradientboostingregressor__learning_rate": [0.03, 0.1]},
        ),
    }
    result = []
    for scheme in ("random", "province"):
        grouped = scheme == "province"
        outer = GroupKFold(5) if grouped else KFold(5, shuffle=True, random_state=SEED)
        inner = GroupKFold(3) if grouped else KFold(3, shuffle=True, random_state=SEED)
        for indicator in HEALTH:
            y = frame[indicator]
            for name, (model, grid) in candidates.items():
                predicted = np.empty(len(frame))
                folds = []
                for train, test in outer.split(x, y, groups if grouped else None):
                    search = GridSearchCV(
                        make_pipeline(StandardScaler(), model), grid, cv=inner, scoring="neg_mean_absolute_error",
                        error_score="raise",
                    )
                    search.fit(x.iloc[train], y.iloc[train], **({"groups": groups.iloc[train]} if grouped else {}))
                    prediction = search.predict(x.iloc[test])
                    predicted[test] = prediction
                    perm = permutation_importance(
                        search.best_estimator_, x.iloc[test], y.iloc[test], scoring="neg_mean_absolute_error",
                        n_repeats=15, random_state=SEED,
                    )
                    folds.append({
                        "n": len(test), "params": search.best_params_,
                        "train_mae": mean_absolute_error(y.iloc[train], search.predict(x.iloc[train])),
                        "test_mae": mean_absolute_error(y.iloc[test], prediction),
                        "importance": dict(zip(FEATURES, perm.importances_mean)),
                    })
                weights = [fold["n"] for fold in folds]
                result.append({
                    "scheme": scheme, "indicator": indicator, "model": name,
                    "mae": mean_absolute_error(y, predicted), "rmse": root_mean_squared_error(y, predicted),
                    "r2": r2_score(y, predicted),
                    "train_mae": np.average([fold["train_mae"] for fold in folds], weights=weights),
                    "importance": {
                        term: np.average([fold["importance"][term] for fold in folds], weights=weights)
                        for term in FEATURES
                    },
                    "folds": folds,
                })
    return result

