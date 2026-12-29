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
          each between 0 and 1. They measure how close the game is to a coin
          flip, how tight the score is, how little time remains, and how
          decisive the down and distance is. The dials aren't weighted. If one
          is near zero, as in a 30-point blowout, the whole score drops
          toward zero.
        </p>
        <pre className="formula">
{`leverage = 10 × (closeness × tightness × urgency × criticality)^(1/4)

closeness   = 1 − |2·win_prob − 1|
tightness   = e^(−|score_diff| / 8)
urgency     = e^(−seconds_left / 1200)
criticality = (down + min(yds_to_go,10)/10) / 5`}
        </pre>
        <p className="method-note">
          Plays are split into 5 league-wide quintile bins of this score, so
          every player is measured with the same cutoffs.
        </p>
      </div>

      <div className="method-block">
        <h4>2 · Small-sample correction (shrinkage)</h4>
        <p>
          A QB can have as few as 143 plays in a tier, and averages from small
          samples swing a lot. So each tier average is pulled toward the league
          average for that tier, and the fewer plays a QB has there, the harder
          the pull. This is called empirical-Bayes shrinkage: the data sets how
          much QBs really differ from each other. Turn it off to see the raw
          numbers.
        </p>
      </div>

      <div className="method-block">
        <h4>3 · Uncertainty</h4>
        <p>
          The shaded band around every curve is a 95% confidence interval.
          A wide band means there isn't much data, so don't trust the point
          on its own. A shift between tiers counts as clear only if its own 95%
          interval excludes zero, and that interval includes the error in both
          tiers.
        </p>
      </div>

      <p className="method-source">
        Data: nflverse play-by-play, 2023–2025, QB dropbacks only ·
        63,554 plays · the pipeline and its input data are in the repo.
      </p>
    </div>
  );
}
