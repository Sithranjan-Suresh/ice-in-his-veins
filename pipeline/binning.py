"""Stage 3 — Binning.

Assigns each play to one of 5 leverage bins using league-wide quantiles
(20/40/60/80th percentiles of the leverage score across ALL dropbacks), so bin
boundaries are identical for every player and each bin holds ~20% of
league-wide plays before any per-player split.
"""
import numpy as np
import pandas as pd

N_BINS = 5


def compute_bin_edges(leverage: pd.Series) -> list[float]:
    """League-wide quantile edges, endpoints clamped to the 0–10 scale."""
    qs = np.linspace(0, 1, N_BINS + 1)
    edges = leverage.quantile(qs).tolist()
    edges[0] = 0.0
    edges[-1] = 10.0
    return edges


def assign_bins(df: pd.DataFrame, edges: list[float]) -> pd.DataFrame:
    """Return a copy with a 1-indexed `bin_index` column."""
    out = df.copy()
    out["bin_index"] = pd.cut(
        out["leverage"], bins=edges, labels=False, include_lowest=True
    ).astype(int) + 1
    return out


if __name__ == "__main__":
    from ingest import load_dropbacks
    from leverage import add_leverage

    df = add_leverage(load_dropbacks())
    edges = compute_bin_edges(df["leverage"])
    df = assign_bins(df, edges)

    print("bin edges:", [round(e, 3) for e in edges])
    print("\nplays per bin (league-wide):")
    print(df["bin_index"].value_counts().sort_index())
    print("\nmean leverage per bin:")
    print(df.groupby("bin_index")["leverage"].mean().round(2))
