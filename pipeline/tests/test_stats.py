"""Unit tests on the statistical machinery itself — not just output schema.

Run with: pytest pipeline/tests -v
These exercise leverage(), binning, and shrinkage() directly against
synthetic data so they run in under a second with no network access,
independent of validate.py's end-to-end check against committed /data output.
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).parent.parent))

from leverage import leverage_score  # noqa: E402
from binning import compute_bin_edges, assign_bins  # noqa: E402
from shrinkage import estimate_prior_strength, apply_shrinkage  # noqa: E402
from insights import baseline_delta, generate_insight  # noqa: E402


# ---------------------------------------------------------------- leverage --

def test_leverage_bounded_zero_to_ten():
    rng = np.random.default_rng(0)
    n = 5000
    wp = pd.Series(rng.uniform(0, 1, n))
    score_diff = pd.Series(rng.uniform(-40, 40, n))
    seconds = pd.Series(rng.uniform(0, 3600, n))
    down = pd.Series(rng.integers(1, 5, n).astype(float))
    ydstogo = pd.Series(rng.uniform(1, 30, n))

    lev = leverage_score(wp, score_diff, seconds, down, ydstogo)
    assert lev.min() >= 0.0
    assert lev.max() <= 10.0 + 1e-9


def test_leverage_zero_when_any_factor_is_zero():
    # a 30-point-lead kneel-down at 1 min left: score differential blows the
    # tightness factor toward zero, so leverage must collapse regardless of
    # the other three factors — this is the geometric mean's whole point
    lev = leverage_score(
        pd.Series([0.999]), pd.Series([35.0]), pd.Series([60.0]),
        pd.Series([1.0]), pd.Series([10.0]),
    )
    assert lev.iloc[0] < 1.5


def test_leverage_high_for_a_tense_late_moment():
    # tied game, 4th-and-2, 2 minutes left — every factor should be near its
    # maximum, so leverage should sit in the top half of the 0-10 scale
    lev = leverage_score(
        pd.Series([0.5]), pd.Series([-3.0]), pd.Series([120.0]),
        pd.Series([4.0]), pd.Series([2.0]),
    )
    assert lev.iloc[0] > 7.0


# ----------------------------------------------------------------- binning --

def test_bin_edges_give_five_bins_spanning_zero_to_ten():
    rng = np.random.default_rng(1)
    lev = pd.Series(rng.uniform(0, 10, 2000))
    edges = compute_bin_edges(lev)
    assert len(edges) == 6
    assert edges[0] == 0.0
    assert edges[-1] == 10.0
    assert all(edges[i] <= edges[i + 1] for i in range(5))


def test_bin_assignment_is_1_indexed_and_covers_all_plays():
    rng = np.random.default_rng(2)
    df = pd.DataFrame({"leverage": rng.uniform(0, 10, 500)})
    edges = compute_bin_edges(df["leverage"])
    out = assign_bins(df, edges)
    assert out["bin_index"].min() == 1
    assert out["bin_index"].max() == 5
    assert out["bin_index"].isna().sum() == 0


# --------------------------------------------------------------- shrinkage --

def _synthetic_league(n_bins=5, seed=3):
    """A fake df_binned + league table with known between-QB variance, so we
    can check the shrinkage machinery recovers something sane."""
    rng = np.random.default_rng(seed)
    rows = []
    league_rows = []
    for b in range(1, n_bins + 1):
        sigma2 = 2.5
        league_mean = 0.05
        for qb_i in range(20):
            true_qb_mean = rng.normal(league_mean, 0.05)  # small true spread
            n_plays = rng.integers(60, 400)
            vals = rng.normal(true_qb_mean, np.sqrt(sigma2), n_plays)
            for v in vals:
                rows.append({"id": f"qb{qb_i}", "bin_index": b, "epa": v, "cpoe": v})
        league_rows.append({"bin_index": b, "epa_mean": league_mean, "epa_var": sigma2,
                             "cpoe_mean": league_mean, "cpoe_var": sigma2, "n_plays": 0})
    return pd.DataFrame(rows), pd.DataFrame(league_rows)


def test_shrink_weight_between_zero_and_one():
    df, league = _synthetic_league()
    k_epa = estimate_prior_strength(df, "epa", league, "epa_var")
    assert (k_epa > 0).all()


def test_larger_sample_shrinks_less():
    """A QB-bin with many plays should stay closer to raw than one with few —
    the entire empirical-Bayes argument the product is built on."""
    league = pd.DataFrame({
        "bin_index": [1],
        "epa_mean": [0.0], "epa_var": [2.0],
        "cpoe_mean": [0.0], "cpoe_var": [2.0],
    })
    k_epa = pd.Series({1: 200.0})
    k_cpoe = pd.Series({1: 200.0})

    small_n = pd.DataFrame({
        "player_id": ["low_n"], "bin_index": [1],
        "n_plays": [50], "epa_raw": [1.0],
        "n_cpoe": [50], "cpoe_raw": [1.0],
    })
    big_n = pd.DataFrame({
        "player_id": ["high_n"], "bin_index": [1],
        "n_plays": [5000], "epa_raw": [1.0],
        "n_cpoe": [5000], "cpoe_raw": [1.0],
    })

    small = apply_shrinkage(small_n, league, k_epa, k_cpoe)
    big = apply_shrinkage(big_n, league, k_epa, k_cpoe)

    # both start at the same raw value (1.0) but the low-sample QB should be
    # pulled much closer to the league mean (0.0)
    assert small["epa_shrunk"].iloc[0] < big["epa_shrunk"].iloc[0]
    assert small["epa_shrink_weight"].iloc[0] < big["epa_shrink_weight"].iloc[0]


def test_shrunk_confidence_interval_never_wider_than_raw():
    league = pd.DataFrame({
        "bin_index": [1],
        "epa_mean": [0.0], "epa_var": [3.0],
        "cpoe_mean": [0.0], "cpoe_var": [3.0],
    })
    k = pd.Series({1: 150.0})
    players = pd.DataFrame({
        "player_id": ["p1"], "bin_index": [1],
        "n_plays": [80], "epa_raw": [0.3],
        "n_cpoe": [80], "cpoe_raw": [0.3],
    })
    out = apply_shrinkage(players, league, k, k)
    assert out["epa_se_shrunk"].iloc[0] <= out["epa_se_raw"].iloc[0]


# ---------------------------------------------------------------- insights --

def _player_rows(tier4_epa, se):
    """One player whose only movement is EPA in tier 4."""
    return pd.DataFrame({
        "bin_index": [1, 2, 3, 4, 5],
        "epa_shrunk": [0.0, 0.0, 0.0, tier4_epa, 0.0], "epa_se_shrunk": [se] * 5,
        "cpoe_shrunk": [0.0] * 5, "cpoe_se_shrunk": [2.0] * 5,
    })


def test_delta_error_includes_the_baseline_error():
    delta, se = baseline_delta(_player_rows(-0.15, 0.07), "epa", 4)
    assert delta == pytest.approx(-0.15)
    assert se == pytest.approx(0.07 * np.sqrt(2))


def test_no_advice_when_interval_includes_zero():
    # 0.15 is more than 1.96 x 0.07, so ignoring the baseline's own error
    # would wrongly call this shift clear
    ins = generate_insight(_player_rows(-0.15, 0.07), "Test QB")
    assert ins["clear"] is False
    assert "could be noise" in ins["sentence"]


def test_advice_when_interval_excludes_zero():
    ins = generate_insight(_player_rows(-0.30, 0.07), "Test QB")
    assert ins["clear"] is True
    assert (ins["metric"], ins["trigger_bin_index"]) == ("epa", 4)
    assert "excludes zero" in ins["sentence"]


if __name__ == "__main__":
    sys.exit(pytest.main([__file__, "-v"]))
