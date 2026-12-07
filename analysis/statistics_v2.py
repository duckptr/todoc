import itertools

import numpy as np
import statsmodels.api as sm
from scipy import stats
from statsmodels.stats.diagnostic import het_breuschpagan
from statsmodels.stats.multitest import multipletests
from statsmodels.stats.outliers_influence import variance_inflation_factor

from analysis import HEALTH, PROGRAMS

FEATURES = ["log_income", "aged_ratio"]
OUTCOMES = [*HEALTH, "burden"]


def prepare(frame):
    frame = frame.assign(log_income=np.log(frame.income))
    health = frame[HEALTH]
    return frame.assign(burden=((health - health.mean()) / health.std(ddof=1)).mean(axis=1))


def summarize(series):
    median = series.median()
    q1, q3 = series.quantile([0.25, 0.75])
    outlier = (series < q1 - 1.5 * (q3 - q1)) | (series > q3 + 1.5 * (q3 - q1))
    return {
        "n": len(series), "mean": series.mean(), "sd": series.std(), "min": series.min(),
        "q1": q1, "median": median, "q3": q3, "max": series.max(),
        "skew": series.skew(), "shapiro_p": stats.shapiro(series).pvalue,
        "iqr_outliers": int(outlier.sum()),
    }


def analyze(frame):
    x = sm.add_constant(frame[FEATURES])
    correlations = []
    for left, right in itertools.combinations([*HEALTH, "income", "aged_ratio"], 2):
        pearson = stats.pearsonr(frame[left], frame[right])
        spearman = stats.spearmanr(frame[left], frame[right])
        correlations.append({
            "left": left, "right": right, "pearson": pearson.statistic, "pearson_p": pearson.pvalue,
            "spearman": spearman.statistic, "spearman_p": spearman.pvalue,
        })
    for test in ("pearson", "spearman"):
        for row, value in zip(correlations, multipletests([r[f"{test}_p"] for r in correlations], method="holm")[1]):
            row[f"{test}_holm"] = value

    fits = {}
    models = {}
    for name in OUTCOMES:
        fit = sm.OLS(frame[name], x).fit()
        fits[name] = fit
        robust = fit.get_robustcov_results(cov_type="HC3", use_t=True)
        influence = fit.get_influence()
        cooks = influence.cooks_distance[0]
        cutoff = 4 / len(frame)
        flagged = cooks > cutoff
        trimmed = sm.OLS(frame.loc[~flagged, name], x.loc[~flagged]).fit()
        raw_x = sm.add_constant(frame[["income", "aged_ratio"]])
        raw_fit = sm.OLS(frame[name], raw_x).fit()
        coefficients = []
        for i, term in enumerate(x.columns):
            coefficients.append({
                "term": term, "beta": fit.params[term], "p": fit.pvalues[term],
                "hc3_se": robust.bse[i], "hc3_p": robust.pvalues[i],
                "hc3_ci": robust.conf_int()[i].tolist(), "without_flagged_beta": trimmed.params[term],
            })
        models[name] = {
            "r2": fit.rsquared, "adjusted_r2": fit.rsquared_adj, "raw_income_r2": raw_fit.rsquared,
            "breusch_pagan_p": het_breuschpagan(fit.resid, x)[1],
            "residuals": summarize(fit.resid), "coefficients": coefficients, "cooks_cutoff": cutoff,
            "influential": [
                {"sido": frame.sido[i], "sigungu": frame.sigungu[i], "cooks_d": cooks[i],
                 "leverage": influence.hat_matrix_diag[i], "studentized": influence.resid_studentized_external[i]}
                for i in np.flatnonzero(flagged)
            ],
        }
    terms = [coef for name in HEALTH for coef in models[name]["coefficients"] if coef["term"] != "const"]
    for coef, p in zip(terms, multipletests([c["hc3_p"] for c in terms], method="holm")[1]):
        coef["hc3_holm"] = p
    result = {
        "distributions": {name: summarize(frame[name]) for name in [*OUTCOMES, "income", *FEATURES]},
        "correlations": correlations,
        "vif": {name: variance_inflation_factor(x.values, i) for i, name in enumerate(x.columns) if i},
        "models": models,
    }
    return result, fits


def regions(frame, fits):
    standardized = {name: model.resid / model.resid.std(ddof=1) for name, model in fits.items()}
    scenarios = {"expanded": (0.70, 0.75), "reference": (0.75, 1.0), "strict": (0.80, 1.25)}
    cuts = {scenario: frame[HEALTH].quantile(q) for scenario, (q, _) in scenarios.items()}
    average = frame[FEATURES].mean()
    result = []
    for i, row in frame.iterrows():
        estimates = {}
        programs = []
        for name, model in fits.items():
            observed = row[name]
            expected = model.fittedvalues[i]
            estimate = {
                "observed": observed, "expected": expected, "difference": observed - expected,
                "residual_z": standardized[name][i],
                "contributions": {term: model.params[term] * (row[term] - average[term]) for term in FEATURES},
                "reference_mean": frame[name].mean(),
            }
            if name in HEALTH:
                se = row[f"{name}_se"]
                estimate.update(survey_se=se, survey_n=int(row[f"{name}_n"]))
                estimate["survey_ci_approx"] = [
                    max(0, observed - stats.norm.ppf(0.975) * se),
                    min(100, observed + stats.norm.ppf(0.975) * se),
                ]
                if row.is_gangwon:
                    triggers = {
                        key: {"high_rate": observed >= cuts[key][name], "high_residual": standardized[name][i] >= z}
                        for key, (_, z) in scenarios.items()
                    }
                    reference = triggers["reference"]
                    programs.append({
                        "indicator": name, "title": PROGRAMS[name]["title"], "triggers": triggers,
                        "national_cutoff": cuts["reference"][name],
                        "priority": int(reference["high_rate"]) + int(reference["high_residual"]),
                    })
            estimates[name] = estimate
        result.append({
            "sido": row.sido, "sigungu": row.sigungu, "gangwon": bool(row.is_gangwon),
            "estimates": estimates,
            "programs": sorted(programs, key=lambda p: (-p["priority"], -estimates[p["indicator"]]["residual_z"])),
        })
    return result

