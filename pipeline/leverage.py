"""Stage 2 — Leverage score.

leverage = 10 * (closeness * tightness * urgency * criticality) ** (1/4)

See pipeline/README.md for the rationale behind each factor. The formula is a
weight-free geometric mean: all four dials must be high for a play to score
high, and there is no tunable coefficient.
"""
import numpy as np
import pandas as pd

SCORE_SCALE = 8.0        # one score (TD + 2pt) — tightness e-folding
CLOCK_SCALE = 1200.0     # seconds — urgency e-folding (20 minutes)


def leverage_score(
    wp: pd.Series,
    score_differential: pd.Series,
    game_seconds_remaining: pd.Series,
    down: pd.Series,
    ydstogo: pd.Series,
) -> pd.Series:
    """Vectorized 0–10 leverage score per play."""
    closeness = 1.0 - (2.0 * wp - 1.0).abs()
    tightness = np.exp(-score_differential.abs() / SCORE_SCALE)
    urgency = np.exp(-game_seconds_remaining / CLOCK_SCALE)
    criticality = (down + np.minimum(ydstogo, 10) / 10.0) / 5.0
    return 10.0 * (closeness * tightness * urgency * criticality) ** 0.25


def add_leverage(df: pd.DataFrame) -> pd.DataFrame:
    """Return a copy of the dropbacks frame with a `leverage` column."""
    out = df.copy()
    out["leverage"] = leverage_score(
        out["wp"],
        out["score_differential"],
        out["game_seconds_remaining"],
        out["down"],
        out["ydstogo"],
    )
    return out


if __name__ == "__main__":
    from ingest import load_dropbacks

    df = add_leverage(load_dropbacks())
    print("leverage distribution:")
    print(df["leverage"].describe().round(3))

    # Known-moment anchors
    anchors = pd.DataFrame(
        {
            "label": [
                "late one-score 4th-and-2 (tied-ish, 2 min left)",
                "kneel-down, 30-point lead, 1 min left",
                "opening-drive 1st-and-10, tied game",
            ],
            "wp": [0.50, 0.999, 0.55],
            "score_differential": [-3.0, 30.0, 0.0],
            "game_seconds_remaining": [120.0, 60.0, 3540.0],
            "down": [4.0, 1.0, 1.0],
            "ydstogo": [2.0, 10.0, 10.0],
        }
    )
    anchors["leverage"] = leverage_score(
        anchors["wp"],
        anchors["score_differential"],
        anchors["game_seconds_remaining"],
        anchors["down"],
        anchors["ydstogo"],
    )
    print("\nanchor plays:")
    print(anchors[["label", "leverage"]].round(2).to_string(index=False))

    # Highest-leverage real plays should read like famous tense moments
    top = df.nlargest(8, "leverage")[
        ["game_id", "name", "qtr", "game_seconds_remaining", "score_differential", "down", "ydstogo", "leverage"]
    ]
    print("\ntop real plays by leverage:")
    print(top.round(2).to_string(index=False))
