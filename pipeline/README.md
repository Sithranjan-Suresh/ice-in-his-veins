# Pipeline

Offline batch pipeline: nflverse play-by-play → leverage scores → binned metrics → empirical-Bayes shrinkage → static JSON in `/data`.

Run end-to-end with:

```
python pipeline/run_pipeline.py
```

## Data notes (exploration pass, 2023–2025 seasons)

Source: nflverse play-by-play via `nfl_data_py`, filtered to QB dropbacks
(`qb_dropback == 1`: pass attempts, sacks, scrambles) with valid `epa`, `wp`,
`down`, and QB `id`. Result: **63,555 dropbacks, 188 QBs**.

- `wp`, `epa`, `score_differential`, `game_seconds_remaining`, `down`, `ydstogo`:
  fully populated after the ingest filter (0% null).
- `cpoe`: null on **15.7% of dropbacks** — sacks, scrambles, spikes/throwaways,
  and other plays without a chartable pass attempt. Handling: these plays are
  **excluded from CPOE aggregates only**; they still count toward EPA/play and
  bin sample sizes for EPA. CPOE bins report their own (smaller) `n`.
- Marquee QB dropback counts (2023–2025): Mahomes 2,184 · Allen 1,993 ·
  Prescott 1,691 · Jackson 1,594 · Burrow 1,407 · C. Williams 1,406 (2024–2025
  only, rookie season 2024).
- `wp` spans the full 0–1 range; `epa` spans roughly −12.7 to +8.9 per play.

## Leverage score formula

*(finalized in Task 7 — see below)*
