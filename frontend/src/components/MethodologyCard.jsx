import "./MethodologyCard.css";

// Plain-language methodology, kept in exact sync with pipeline/README.md and
// the code in pipeline/leverage.py and pipeline/shrinkage.py. Every number in
// the UI traces back to what is stated here.
export default function MethodologyCard() {
  return (
    <div className="methodology">
      <h3 className="panel-title">How the numbers are made</h3>

      <div className="method-block">
        <h4>1 · Leverage score (0–10)</h4>
        <p>
          Every play gets a leverage score: the geometric mean of four dials,
          each between 0 and 1 — how close the game is to a coin flip, how
          tight the score is, how little time remains, and how decisive the
          down-and-distance is. No hand-picked weights: if any dial is near
          zero (say, a 30-point blowout), leverage collapses toward zero no
          matter what the others say.
        </p>
        <pre className="formula">
{`leverage = 10 × (closeness × tightness × urgency × criticality)^(1/4)

closeness   = 1 − |2·win_prob − 1|
tightness   = e^(−|score_diff| / 8)          # 8 ≈ one score
urgency     = e^(−seconds_left / 1200)       # 4th quarter dominates
criticality = (down + min(yds_to_go,10)/10) / 5`}
        </pre>
        <p className="method-note">
          Plays are split into 5 league-wide quintile bins of this score, so
          every player is measured against identical situations.
        </p>
      </div>

      <div className="method-block">
        <h4>2 · Honest averages (shrinkage)</h4>
        <p>
          A QB may have only ~150 plays in the coldest bin — small samples lie.
          So each bin average is pulled toward the league average for that same
          bin, and the fewer plays a QB has there, the harder the pull (the
          statistical name is empirical-Bayes shrinkage: let the data itself
          say how much any one QB can really differ from the pack). Toggle it
          off to see the raw, noisier numbers.
        </p>
      </div>

      <div className="method-block">
        <h4>3 · Uncertainty, shown</h4>
        <p>
          The shaded band around every curve is a 95% confidence interval.
          Where the band is wide, the data is thin and the point estimate
          shouldn't be trusted on its own — that's the honesty the metric is
          built on.
        </p>
      </div>

      <p className="method-source">
        Data: nflverse play-by-play, 2023–2025, QB dropbacks only ·
        63,555 plays · pipeline re-runnable end-to-end from raw data.
      </p>
    </div>
  );
}
