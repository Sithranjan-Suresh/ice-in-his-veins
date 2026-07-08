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

**One sentence:** A play's leverage is the geometric mean of four dials, each
between 0 and 1 — how close the game is to a coin flip, how tight the score is,
how little time remains, and how decisive the down-and-distance is — scaled to
0–10.

```
leverage = 10 × (closeness × tightness × urgency × criticality)^(1/4)

closeness   = 1 − |2·wp − 1|              # win probability near 50/50 → 1
tightness   = exp(−|score_diff| / 8)      # one-score game → near 1 (8 ≈ TD + 2pt)
urgency     = exp(−seconds_remaining / 1200)   # clock pressure, 20-min e-folding
criticality = (down + min(ydstogo, 10)/10) / 5 # later downs, longer distance → 1
```

Why this form and not weighted categories:

- **No weights to hand-pick.** The geometric mean treats all four factors
  symmetrically; there is no tunable coefficient a skeptic can accuse of being
  fit to a narrative.
- **All dials must be high for high leverage.** A geometric mean (unlike an
  average) collapses toward zero if any factor is near zero — a 4th-and-goal in
  a 30-point blowout is correctly *not* high leverage, and a tied game at
  kickoff is only mid-leverage because there's still time to recover.
- **Each factor has a natural functional form**, not an arbitrary one:
  closeness is the linear distance of win probability from certainty;
  tightness decays exponentially with score margin using one score (8 points)
  as the scale; urgency decays exponentially with clock (20-minute e-folding,
  so the 4th quarter dominates); criticality rises linearly through the down
  sequence with a within-down distance adjustment.

Sanity anchors (computed, see `leverage.py`):
a late one-score 4th-and-2 scores ≈ 8.5/10; a kneel-down with a 30-point lead
scores ≈ 0.7/10; an opening-drive snap in a tied game scores ≈ 3.7/10.

Plays are then assigned to **5 league-wide quantile bins** of this score, so
bins are consistent across players and each bin has comparable league-wide
sample size.
