# Ice in His Veins — Engineering Specification

No code. Design only — an engineer should be able to implement directly from this document without further design decisions.

## Overall Architecture

```
┌─────────────────────────┐
│   nflverse play-by-play  │   (public data, via nfl_data_py or
│   data (CSV/Parquet)     │    nflverse GitHub data releases)
└─────────────┬────────────┘
              │  offline, one-time (pre-hackathon-submission) batch job
              ▼
┌─────────────────────────┐
│  Data Pipeline (Python)  │
│  - filter to curated QBs │
│  - compute leverage score│
│  - bin into 5 leverage   │
│    tiers                 │
│  - compute EPA/play,     │
│    CPOE per bin           │
│  - apply empirical-Bayes │
│    shrinkage per bin      │
│  - compute confidence     │
│    bands per bin          │
│  - generate actionable    │
│    insight sentences      │
└─────────────┬────────────┘
              │  writes static JSON, one file per player
              ▼
┌─────────────────────────┐
│  /data/players/*.json     │  (static assets, committed to repo)
│  /data/league_avg.json    │
└─────────────┬────────────┘
              │  fetched at runtime by frontend (static fetch, no live backend)
              ▼
┌─────────────────────────┐
│  Frontend (React SPA)     │
│  - Hero screen             │
│  - Fingerprint view        │
│  - Comparison view         │
│  - Methodology card        │
│  - Insight panel           │
└─────────────────────────┘
              │
              ▼
        Deployed static site
     (Vercel / Netlify / GitHub Pages)
```

No live backend server is required at demo time. All computation happens once, offline, in the data pipeline; the frontend consumes precomputed static JSON. This eliminates server-uptime risk during judging and keeps the entire submission reproducible from a single pipeline script plus a static frontend build.

## Data Model

**Leverage bins**: 5 fixed bins per player, defined by quantile or fixed thresholds of the leverage score (to be finalized during data exploration — quantile-based bins are preferred so each bin has a comparable sample size before shrinkage).

**Per-player JSON schema** (`/data/players/{player_id}.json`):
```
{
  "player_id": string,
  "player_name": string,
  "team": string,
  "season_scope": string,        // e.g., "2023-2025" — state the seasons included
  "total_plays": integer,
  "baseline_epa": float,          // player's own median-leverage EPA/play
  "baseline_cpoe": float,
  "bins": [
    {
      "bin_index": integer (1-5),
      "leverage_range": [float, float],
      "n_plays": integer,
      "epa_per_play_raw": float,
      "epa_per_play_shrunk": float,
      "cpoe_raw": float,
      "cpoe_shrunk": float,
      "confidence_interval_epa": [float, float],
      "confidence_interval_cpoe": [float, float],
      "league_avg_epa": float,
      "league_avg_cpoe": float
    }
    // ... 5 bins total
  ],
  "actionable_insight": {
    "sentence": string,             // pre-generated, e.g., "Blitzing [Player] above leverage level 7 drops CPOE by X%"
    "trigger_bin_index": integer,   // which bin the insight is anchored to
    "metric_delta": float
  }
}
```

**League baseline JSON** (`/data/league_avg.json`): same bin structure, aggregated across all qualifying QBs league-wide, used as the comparison line on every fingerprint chart.

**Player index JSON** (`/data/players_index.json`): lightweight list of `{player_id, player_name, team, headshot_url}` for populating selection dropdowns without loading full per-player data upfront.

## Metric Computation — Algorithm Detail

1. **Leverage score per play**: derived from win probability (distance from 0.5, scaled), score differential, time remaining, and down/distance — combined using a single documented formula (finalize exact functional form during build; the constraint is that it must be a formula, not four independently hand-weighted categories, and must be stated in full on the Methodology Card).
2. **Binning**: assign each play to one of 5 quantile-based leverage bins, computed league-wide so bins are consistent across players.
3. **Raw metric per bin**: EPA/play and CPOE, computed as simple means within each player-bin group.
4. **Empirical-Bayes shrinkage**: for each player-bin, shrink the raw mean toward the league-wide mean for that bin, with shrinkage weight inversely proportional to `n_plays` in that bin (standard empirical-Bayes / James-Stein-style shrinkage — low-sample bins pull harder toward league average, high-sample bins stay close to raw).
5. **Confidence intervals**: computed per bin from the shrunk estimate's standard error, scaled by sample size — rendered as the band width on the frontend chart.
6. **Actionable insight generation**: for each player, identify the bin index where the shrunk metric first crosses a defined degradation/improvement threshold relative to their own baseline; generate the sentence template from that bin's data. This must be computed from real thresholds, not authored per player, to satisfy product spec US-5's acceptance criteria.

## Frontend Architecture

- **Framework**: React SPA (functional components, hooks-based state).
- **Routing**: single-page, no routing library needed — view state (hero / fingerprint / comparison) managed via local component state, not URL routes, since there's no need for deep-linkable sub-pages at this scope.
- **Component hierarchy**:
  - `App`
    - `HeroScreen` (gauge animation, headline finding, CTA into main app)
    - `MainDashboard`
      - `PlayerSelector` (reads `players_index.json`)
      - `FingerprintChart` (renders one or more player curves, reads per-player JSON)
      - `ShrinkageToggle` (controls raw vs. shrunk display in `FingerprintChart`)
      - `MethodologyCard` (static content, formula + explanation)
      - `InsightPanel` (renders `actionable_insight.sentence` for the currently selected player)
      - `ComparisonControls` (add/remove players from the chart, max reasonable limit e.g. 3)
- **Charting**: use a charting library capable of rendering line/area charts with confidence bands (shaded area between CI bounds) — this is a standard layered line + area chart, no custom rendering engine needed.
- **State management**: local React state is sufficient at this scope — selected player(s), shrinkage toggle state, and loaded JSON data held in `MainDashboard`. No global state library needed.
- **Data fetching**: static `fetch()` calls to the JSON files at build/runtime; no loading spinner needed beyond a brief skeleton state given file sizes are small (precomputed, per-player, not raw play-by-play).

## Backend Architecture

There is no live backend service for the deployed submission. The "backend" is the offline data pipeline:

- **Pipeline structure**: a sequence of Python scripts/notebook stages — (1) data ingestion from nflverse source, (2) leverage score computation, (3) binning, (4) shrinkage + confidence interval computation, (5) actionable insight generation, (6) JSON export to `/data`.
- **Reproducibility**: pipeline must be re-runnable end-to-end from raw nflverse data to final JSON output, since "statistically sound methods" scoring may involve a judge asking how the numbers were derived — a clean, re-runnable pipeline script is itself evidence of rigor.
- **No LLM integration required** for the core metric — this is a deterministic statistical pipeline. If time allows, an LLM call could be used only to phrase the actionable-insight sentence template in natural language from the computed threshold values (P2, not required — a string template is sufficient and lower-risk for a live demo).

## External Integrations

- **nflverse data** (via `nfl_data_py` Python package, or direct download from the nflverse data GitHub releases) — public, free, no API key or auth required. This is the sole external data dependency.
- No sponsor APIs (none exist for this hackathon).
- No authentication system required anywhere in the product.

## Deployment Strategy

- **What "submitted and running" looks like**: a single static frontend build (React, bundled via standard build tooling) deployed to a static host (Vercel, Netlify, or GitHub Pages), with the precomputed `/data/*.json` files served alongside it as static assets. Public URL included in the GitHub README.
- **Repository structure**: `/pipeline` (data processing scripts, re-runnable), `/data` (generated JSON output, committed for reproducibility and so the frontend has no external runtime dependency), `/frontend` (React app), `/README.md` (project pitch, headline finding, methodology summary, screenshots, live link).
- **Submission-readiness checklist**: pipeline runs end-to-end without errors → JSON output validated against schema above → frontend deployed and loads within a few seconds on a cold link click → README leads with the headline finding and a screenshot, per the "no video demo required" but presentation-graded submission format.
