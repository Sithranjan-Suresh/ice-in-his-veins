import "./ShrinkageToggle.css";

// The signature interactive moment: flipping this visibly morphs the curves
// between raw bin averages and shrunk (small-sample-honest) estimates, and
// the confidence bands change width with it.
export default function ShrinkageToggle({ shrunk, onChange }) {
  return (
    <label className="shrink-toggle">
      <span className={`shrink-label ${shrunk ? "" : "muted"}`}>
        Small-sample correction
      </span>
      <button
        role="switch"
        aria-checked={shrunk}
        className={`switch ${shrunk ? "on" : ""}`}
        onClick={() => onChange(!shrunk)}
      >
        <span className="knob" />
      </button>
      <span className="shrink-state mono">{shrunk ? "on" : "raw"}</span>
    </label>
  );
}
