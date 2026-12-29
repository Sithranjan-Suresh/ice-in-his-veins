# Pipeline

Turns nflverse play-by-play into the JSON files in `/data`: leverage scores, tier averages, empirical-Bayes shrinkage, and 95% intervals.

```
python pipeline/run_pipeline.py             # from the committed snapshot
python pipeline/run_pipeline.py --refresh   # download new data first
```

## Data notes (2023 to 2025 seasons)

The source is nflverse play-by-play, filtered to dropbacks (`qb_dropback == 1`:
pass attempts, sacks, scrambles) with a valid `epa`, `wp`, `down` and passer
`id`. That leaves **63,554 dropbacks by 188 passers**, saved in `snapshot/`.

- `wp`, `epa`, `score_differential`, `game_seconds_remaining`, `down` and
  `ydstogo` have no missing values after the filter.
- `cpoe` is missing on **15.6% of dropbacks**: sacks, scrambles, throwaways and
  other plays without a chartable pass. Those plays are left out of the CPOE
  averages but still count toward EPA, so each tier has its own CPOE sample size.
- Dropbacks per quarterback run from 1,171 (Maye, 2024 and 2025 only) to 2,184
  (Mahomes).
- `epa` runs from about −10.7 to +7.2 per play.

## Leverage score formula

A play's leverage is the geometric mean of four factors, each between 0 and 1,
scaled to 0 to 10.

```
leverage = 10 × (closeness × tightness × urgency × criticality)^(1/4)

closeness   = 1 − |2·wp − 1|              # win probability near 50/50 → 1
tightness   = exp(−|score_diff| / 8)      # one-score game → near 1 (8 ≈ TD + 2pt)
urgency     = exp(−seconds_remaining / 1200)   # clock pressure, 20-min e-folding
criticality = (down + min(ydstogo, 10)/10) / 5 # later downs, longer distance → 1
```

Why this form:

- **No weights.** The geometric mean treats all four factors the same, so there
  is no coefficient to tune toward a result.
- **One low factor pulls the whole score down.** A 4th-and-goal in a 30-point
  blowout is not high leverage. A tied game at kickoff is only medium leverage,
  because there is still time to recover.
- **Each factor has a simple shape.** Closeness falls linearly as win
  probability moves away from 50%. Tightness decays with the score margin, using
  one score (8 points) as the scale. Urgency decays with time left, on a
  20-minute scale. Criticality rises with the down, plus a distance adjustment.

The two scales, 8 points and 20 minutes, are choices I made, not values fit to data.

Three example plays, printed by `leverage.py`: a late one-score 4th-and-2 scores
about 8.5, a kneel-down with a 30-point lead about 0.7, and an opening-drive snap
in a tied game about 3.7.

Plays are then split into five tiers at the league-wide quintiles of this score.

## Shrinkage and intervals

For each metric and tier, `shrunk = w·raw + (1 − w)·league`, with `w = n / (n + k)`.
`k` is the play-to-play variance divided by the variance between quarterbacks,
both estimated from the data (`shrinkage.py`).

A shift is a tier's shrunk average minus the same quarterback's tier 3 average.
Both are estimates, so the shift's standard error is
`sqrt(se_tier² + se_tier3²)` (`insights.py`). An earlier version left out the
tier 3 error, which made the intervals too narrow.
