"""Stage 3.5 — Curated QB list.

The curated list is fixed here at data-prep time (product spec edge case:
players with insufficient samples are excluded up front, never rendered with
broken curves). Eligibility rule: at least MIN_TOTAL_DROPBACKS over the season
scope and at least MIN_BIN_PLAYS in every leverage bin for EPA.
"""
import pandas as pd

MIN_TOTAL_DROPBACKS = 800
MIN_BIN_PLAYS = 40

# nflverse GSIS ids — marquee six plus two high-volume additions (Hurts, Stroud)
CURATED_QBS = {
    "00-0033873": "Patrick Mahomes",
    "00-0036442": "Joe Burrow",
    "00-0034857": "Josh Allen",
    "00-0034796": "Lamar Jackson",
    "00-0033077": "Dak Prescott",
    "00-0039918": "Caleb Williams",
    "00-0036389": "Jalen Hurts",
    "00-0039163": "C.J. Stroud",
    "00-0039851": "Drake Maye",
}


def validate_curated(df_binned: pd.DataFrame) -> pd.DataFrame:
    """Check every curated QB against the eligibility rule; raise if any fails."""
    rows = []
    for pid, pname in CURATED_QBS.items():
        sub = df_binned[df_binned["id"] == pid]
        per_bin = sub.groupby("bin_index").size().reindex(range(1, 6), fill_value=0)
        rows.append(
            {
                "player_id": pid,
                "player_name": pname,
                "total": len(sub),
                **{f"bin{b}": per_bin[b] for b in range(1, 6)},
            }
        )
    report = pd.DataFrame(rows)
    ok = (report["total"] >= MIN_TOTAL_DROPBACKS) & (
        report[[f"bin{b}" for b in range(1, 6)]].min(axis=1) >= MIN_BIN_PLAYS
    )
    if not ok.all():
        raise ValueError(f"curated QBs failing eligibility:\n{report[~ok]}")
    return report


if __name__ == "__main__":
    from ingest import load_dropbacks
    from leverage import add_leverage
    from binning import compute_bin_edges, assign_bins

    df = add_leverage(load_dropbacks())
    df = assign_bins(df, compute_bin_edges(df["leverage"]))
    print(validate_curated(df).to_string(index=False))
