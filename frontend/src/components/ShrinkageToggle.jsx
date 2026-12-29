import "./ShrinkageToggle.css";

// Switches the curves and their bands between raw tier averages and the
// versions corrected for sample size.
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
