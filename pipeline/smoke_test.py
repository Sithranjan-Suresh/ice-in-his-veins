"""Quick check that nflverse play-by-play data is reachable."""
import nfl_data_py as nfl

df = nfl.import_pbp_data([2024], downcast=True, cache=False)
print(f"rows: {len(df)}, cols: {len(df.columns)}")
print(df[["game_id", "wp", "epa", "cpoe", "down", "ydstogo"]].head())
