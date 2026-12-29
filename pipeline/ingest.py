"""Stage 1 — Ingestion.

Pulls nflverse play-by-play for the season scope, filters to QB dropbacks
(pass attempts, sacks, scrambles) with valid EPA, and saves the slimmed result
as a Parquet snapshot. The snapshot is committed: nflverse revises its EPA and
CPOE models after the fact, so a fresh download gives slightly different
numbers. Re-download on purpose with `run_pipeline.py --refresh`.
"""
from pathlib import Path

import pandas as pd

SEASONS = [2023, 2024, 2025]

SNAPSHOT_DIR = Path(__file__).parent / "snapshot"
DROPBACKS_PARQUET = SNAPSHOT_DIR / "dropbacks_2023_2025.parquet"

# Columns kept for downstream stages. `id`/`name` are nflfastR's unified
# QB identifiers on dropbacks (passer on passes/sacks, rusher on scrambles).
COLUMNS = [
    "game_id",
    "play_id",
    "season",
    "week",
    "posteam",
    "defteam",
    "id",
    "name",
    "qb_dropback",
    "pass",
    "epa",
    "cpoe",
    "wp",
    "score_differential",
    "game_seconds_remaining",
    "qtr",
    "down",
    "ydstogo",
]


def load_dropbacks(seasons=SEASONS, force_refresh: bool = False) -> pd.DataFrame:
    """Return QB dropback plays with valid EPA for the given seasons."""
    if DROPBACKS_PARQUET.exists() and not force_refresh:
        return pd.read_parquet(DROPBACKS_PARQUET)

    import nfl_data_py as nfl  # only needed to refresh the snapshot

    pbp = nfl.import_pbp_data(seasons, downcast=True, cache=False)

    dropbacks = pbp[
        (pbp["qb_dropback"] == 1)
        & pbp["epa"].notna()
        & pbp["id"].notna()
        & pbp["wp"].notna()
        & pbp["down"].notna()
    ][COLUMNS].reset_index(drop=True)

    SNAPSHOT_DIR.mkdir(exist_ok=True)
    dropbacks.to_parquet(DROPBACKS_PARQUET, index=False)
    return dropbacks


if __name__ == "__main__":
    df = load_dropbacks()
    print(f"dropbacks: {len(df)} plays across seasons {sorted(df['season'].unique())}")
    print(f"unique QBs (by id): {df['id'].nunique()}")
    print(f"CPOE coverage: {df['cpoe'].notna().mean():.1%} of dropbacks")
