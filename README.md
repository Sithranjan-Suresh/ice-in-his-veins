# Ice in His Veins

**A statistically honest look at how NFL quarterbacks actually perform as game leverage rises — the Pressure Fingerprint.**

Instead of asking "is this player clutch," Ice in His Veins asks: does this specific quarterback's performance rise, hold steady, or degrade as leverage increases — and where exactly is the inflection point? Each QB gets a Pressure Fingerprint: a curve of EPA/play and CPOE across five leverage bins, with empirical-Bayes shrinkage and visible confidence bands so the uncertainty is shown, not hidden.

## Repository structure

- `/pipeline` — Python data pipeline (nflverse play-by-play → leverage scores → binned metrics → shrinkage → JSON)
- `/data` — precomputed static JSON output (committed for reproducibility; the frontend has no live backend)
- `/frontend` — React SPA that renders the Pressure Fingerprints

*Built for the AQX Sports Analytics Data Bowl 2.0.*
