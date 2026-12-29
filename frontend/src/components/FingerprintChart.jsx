import {
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useEffect, useState } from "react";
import { BIN_LABELS, METRICS, PLAYER_COLORS, binFields } from "../lib/format";
import "./FingerprintChart.css";

// tier names don't fit under the axis on a phone
const NARROW = "(max-width: 720px)";

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches);
  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const onChange = () => setNarrow(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return narrow;
}

function buildRows(players, metric, shrunk) {
  const fields = binFields(metric, shrunk);
  return [0, 1, 2, 3, 4].map((i) => {
    const row = { bin: BIN_LABELS[i] };
    players.forEach((p, idx) => {
      const bin = p.bins[i];
      row[`v${idx}`] = bin[fields.value];
      row[`band${idx}`] = bin[fields.ci];
      row[`n${idx}`] = bin[fields.n];
    });
    if (players.length > 0) {
      row.league = players[0].bins[i][fields.league];
    }
    return row;
  });
}

function ChartTooltip({ active, payload, label, players, metric }) {
  if (!active || !payload?.length) return null;
  const fmt = METRICS[metric].format;
  const row = payload[0]?.payload;
  return (
    <div className="chart-tooltip">
      <p className="tooltip-bin">Leverage {label}</p>
      {players.map((p, idx) => {
        if (row[`v${idx}`] == null) return null;
        const [lo, hi] = row[`band${idx}`];
        return (
          <p key={p.player_id} style={{ color: PLAYER_COLORS[idx] }}>
            {p.player_name}: <b>{fmt(row[`v${idx}`])}</b>
            <span className="tooltip-ci"> 95% CI [{fmt(lo)}, {fmt(hi)}]</span>
            <span className="tooltip-n"> · {row[`n${idx}`]} plays</span>
          </p>
        );
      })}
      <p className="tooltip-league">League avg: {fmt(row.league)}</p>
    </div>
  );
}

export default function FingerprintChart({ players, metric, shrunk }) {
  const narrow = useNarrow();

  if (players.length === 0) {
    return <div className="chart-empty">Select a quarterback to draw their Pressure Fingerprint.</div>;
  }

  const rows = buildRows(players, metric, shrunk);
  const single = players.length === 1 ? players[0] : null;
  // the player's own tier 3 average, raw or corrected to match the curve
  const baseline = single ? (single.bins[2][binFields(metric, shrunk).value]) : null;

  // US-4: state the gap at maximum leverage as text, not just visually.
  let gapText = null;
  if (players.length >= 2) {
    const last = rows[rows.length - 1];
    const ranked = players
      .map((p, idx) => ({ name: p.player_name, v: last[`v${idx}`] }))
      .sort((a, b) => b.v - a.v);
    const gap = ranked[0].v - ranked[ranked.length - 1].v;
    gapText = `At maximum leverage (tier 5), ${ranked[0].name} out-produces ${
      ranked[ranked.length - 1].name
    } by ${METRICS[metric].delta(gap)}.`;
  }

  return (
    <div className="chart-wrap">
      <ResponsiveContainer width="100%" height={380}>
        <ComposedChart data={rows} margin={{ top: 12, right: 44, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="rgba(103, 232, 249, 0.08)" vertical={false} />
          <XAxis dataKey="bin" interval={0} tickFormatter={(v) => (narrow ? `T${v[0]}` : v)} tick={{ fill: "#8fa8c7", fontSize: 11, fontFamily: "var(--font-mono)" }} tickLine={false} axisLine={{ stroke: "rgba(103, 232, 249, 0.16)" }} />
          <YAxis
            tick={{ fill: "#8fa8c7", fontSize: 11, fontFamily: "var(--font-mono)" }}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v) => METRICS[metric].format(v)}
          />
          <Tooltip content={<ChartTooltip players={players} metric={metric} />} />
          <Legend wrapperStyle={{ fontSize: 13 }} />

          {players.map((p, idx) => (
            <Area
              key={`band-${p.player_id}`}
              dataKey={`band${idx}`}
              stroke="none"
              fill={PLAYER_COLORS[idx]}
              fillOpacity={0.13}
              legendType="none"
              tooltipType="none"
              animationDuration={900}
              animationEasing="ease-out"
              name={`${p.player_name} 95% CI`}
            />
          ))}

          <Line
            dataKey="league"
            name="League average"
            stroke="#5a7396"
            strokeDasharray="6 5"
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />

          {baseline != null && (
            <ReferenceLine
              y={baseline}
              stroke={PLAYER_COLORS[0]}
              strokeDasharray="2 5"
              strokeOpacity={0.8}
              label={{
                value: `${single.player_name}'s baseline`,
                fill: "#8fa8c7",
                fontSize: 11,
                position: "insideBottomRight",
              }}
            />
          )}

          {players.map((p, idx) => (
            <Line
              key={p.player_id}
              dataKey={`v${idx}`}
              name={p.player_name}
              stroke={PLAYER_COLORS[idx]}
              strokeWidth={2.5}
              dot={{ r: 4, fill: PLAYER_COLORS[idx], strokeWidth: 0 }}
              activeDot={{ r: 6 }}
              animationDuration={900}
              animationEasing="ease-out"
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
      {gapText && <p className="chart-gap mono">{gapText}</p>}
    </div>
  );
}
