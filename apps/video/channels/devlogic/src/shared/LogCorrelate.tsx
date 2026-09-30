import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type LogLane = {
  label: string;
  sub?: string;
  icon?: IconName;
  /** Event instants, 0 (left) … 1 (right) along the shared time axis. */
  events: number[];
  accent?: string;
};

export type LogMatch = {
  /** Index into the top lane's `events`. */
  a: number;
  /** Index into the bottom lane's `events`. */
  b: number;
  at?: number;
};

/**
 * Two independent records of the same period — firewall alerts and training
 * logs, badge swipes and commits, a server's access log and a user's history —
 * on one time axis, with the entries that coincide joined.
 *
 * `ScheduleLanes` is about spans running at the same time, `EventLog` is one
 * stream read row by row, `TimeRuler` has no second record at all. The claim
 * here is the forensic one: neither log says what happened on its own, and
 * the answer appears only where their timestamps line up. So both lanes are
 * drawn with their noise — every event, most of them unmatched and grey — and
 * a match is a rule dropped between two ticks that lights both of them, one
 * at a time (`at`), the way an investigator connects the dots.
 */
export const LogCorrelate: React.FC<{
  lanes: [LogLane, LogLane];
  matches?: LogMatch[];
  matchColor?: string;
  matchLabel?: string;
  axisLabel?: string;
  width?: number;
  labelWidth?: number;
  laneHeight?: number;
  laneGap?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  lanes,
  matches = [],
  matchColor = C.danger,
  matchLabel,
  axisLabel = "time",
  width = 1500,
  labelWidth = 330,
  laneHeight = 96,
  laneGap = 120,
  delay = 0,
  stagger = 2,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const trackW = width - labelWidth;
  const laneTop = [0, laneHeight + laneGap];
  const height = laneHeight * 2 + laneGap + 56;

  const shown = matches.filter((m, i) => frame >= (m.at ?? delay + 30 + i * 12));
  const lit = [new Set(shown.map((m) => m.a)), new Set(shown.map((m) => m.b))];

  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {lanes.map((lane, li) => {
        const accent = lane.accent ?? C.gray;
        return (
          <React.Fragment key={lane.label}>
            <div
              style={{
                position: "absolute",
                left: 0,
                top: laneTop[li],
                width: labelWidth - 30,
                height: laneHeight,
                display: "flex",
                alignItems: "center",
                gap: 16,
                opacity: enter,
              }}
            >
              {lane.icon ? <Icon name={lane.icon} size={40} color={accent} /> : null}
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white, lineHeight: 1.1 }}>{lane.label}</span>
                {lane.sub ? (
                  <span style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, letterSpacing: 1 }}>{lane.sub}</span>
                ) : null}
              </div>
            </div>
            <div
              style={{
                position: "absolute",
                left: labelWidth,
                top: laneTop[li],
                width: trackW,
                height: laneHeight,
                borderRadius: 14,
                background: "rgba(14, 17, 21, 0.85)",
                border: `1px solid ${C.panel}`,
                opacity: enter,
              }}
            />
            {lane.events.map((x, ei) => {
              const at = delay + 8 + ei * stagger;
              const e = interpolate(frame, [at, at + 8], [0, 1], clamp);
              const on = lit[li].has(ei);
              const tint = on ? matchColor : accent;
              return (
                <div
                  key={ei}
                  style={{
                    position: "absolute",
                    left: labelWidth + 16 + x * (trackW - 32),
                    top: laneTop[li] + 16,
                    width: on ? 6 : 4,
                    height: laneHeight - 32,
                    translate: "-50% 0px",
                    borderRadius: 3,
                    background: tint,
                    opacity: e * (on ? 1 : 0.55),
                    boxShadow: on ? glow(tint, 0.9) : "none",
                  }}
                />
              );
            })}
          </React.Fragment>
        );
      })}

      {matches.map((m, i) => {
        const at = m.at ?? delay + 30 + i * 12;
        const d = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
        const xa = labelWidth + 16 + lanes[0].events[m.a] * (trackW - 32);
        const xb = labelWidth + 16 + lanes[1].events[m.b] * (trackW - 32);
        const y1 = laneTop[0] + laneHeight;
        const y2 = laneTop[1];
        return (
          <svg
            key={`${m.a}-${m.b}`}
            width={width}
            height={height}
            style={{ position: "absolute", inset: 0, overflow: "visible", opacity: d }}
          >
            <line
              x1={xa}
              y1={y1}
              x2={xa + (xb - xa) * d}
              y2={y1 + (y2 - y1) * d}
              stroke={matchColor}
              strokeWidth={3}
              strokeDasharray="8 6"
              style={{ filter: `drop-shadow(0 0 6px ${matchColor})` }}
            />
            <circle cx={xa} cy={y1} r={6} fill={matchColor} />
            <circle cx={xb} cy={y2} r={6} fill={matchColor} opacity={d >= 1 ? 1 : 0} />
          </svg>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: labelWidth,
          right: 0,
          top: laneTop[1] + laneHeight + 18,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: C.gray,
          opacity: enter,
        }}
      >
        <span>{axisLabel} →</span>
        {matchLabel && shown.length > 0 ? (
          <span style={{ color: matchColor }}>
            {matchLabel} · {shown.length}
          </span>
        ) : null}
      </div>
    </div>
  );
};
