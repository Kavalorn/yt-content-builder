import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type VisLane = {
  label: string;
  sub?: string;
  icon?: IconName;
  accent?: string;
  /** `past` — everything after "now" is hidden from it; `all` — it is known across the whole window. */
  sees: "past" | "all";
  at?: number;
  /** This lane's own moment for the visibility split; defaults to `visibleAt`. */
  splitAt?: number;
  /** Tag drawn in the lane's future half — "tomorrow's weather". */
  note?: string;
  noteAt?: number;
  noteColor?: string;
};

export type VisFlow = {
  /** Lane index the information leaves. */
  from: number;
  /** Lane index it arrives at. */
  to: number;
  at?: number;
  /** A direction that is not allowed: drawn struck through. */
  blocked?: boolean;
};

const wave = (seed: number, w: number, h: number) => {
  const pts: string[] = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const v =
      0.5 +
      0.22 * Math.sin(t * 9 + seed * 1.7) +
      0.12 * Math.sin(t * 23 + seed * 3.1) +
      0.06 * Math.sin(t * 51 + seed);
    pts.push(`${i ? "L" : "M"} ${(t * w).toFixed(1)} ${(h * (1 - v)).toFixed(1)}`);
  }
  return pts.join(" ");
};

/**
 * Inputs on one shared time window, and which part of the window each of them
 * is allowed to see: lanes split at "now", the future half hatched over for
 * the inputs that may only look back and left open for the ones known in
 * advance, plus the directions information may travel between lanes.
 *
 * `ScheduleLanes` and `TrackLanes` share a time axis but carry no notion of
 * visibility; `ForwardBackward` has direction but no time. This is an
 * attention mask drawn for people — covariates and targets, causal and
 * bidirectional inputs, what a model may peek at — so the claim "it can use
 * tomorrow's weather without seeing tomorrow's answer" is a picture.
 */
export const VisibilityLanes: React.FC<{
  lanes: VisLane[];
  /** Position of "now" along the track, 0…1. */
  now?: number;
  nowLabel?: string;
  /** Frame the visibility split is applied; before it every lane is drawn whole. */
  visibleAt?: number;
  hiddenLabel?: string;
  flows?: VisFlow[];
  /** Mono caption under the flow arrows. */
  flowLabel?: string;
  width?: number;
  laneHeight?: number;
  labelWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  lanes,
  now = 0.62,
  nowLabel = "now",
  visibleAt,
  hiddenLabel = "hidden",
  flows = [],
  flowLabel,
  width = 1600,
  laneHeight = 120,
  labelWidth = 430,
  accent = C.neon,
  delay = 0,
  stagger = 12,
  style,
}) => {
  const frame = useCurrentFrame();
  const gutter = 130;
  const laneGap = 30;
  const trackW = width - labelWidth - gutter;
  const nowX = trackW * now;
  const totalH = lanes.length * laneHeight + (lanes.length - 1) * laneGap;
  const laneMid = (i: number) => i * (laneHeight + laneGap) + laneHeight / 2;
  const vAt = visibleAt ?? delay + lanes.length * stagger + 20;
  const nowP = interpolate(frame, [delay + 10, delay + 26], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ position: "relative", width, height: totalH + 70, paddingTop: 50, ...style }}>
      {/* now label */}
      <div
        style={{
          position: "absolute",
          left: labelWidth + gutter + nowX,
          top: 0,
          translate: "-50% 0",
          padding: "6px 18px",
          borderRadius: 999,
          border: `1px solid ${C.gray}66`,
          background: C.bgDeep,
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 2,
          color: C.gray,
          textTransform: "uppercase",
          opacity: nowP,
          whiteSpace: "nowrap",
          zIndex: 3,
        }}
      >
        {nowLabel}
      </div>

      <div style={{ position: "relative", height: totalH }}>
        {lanes.map((l, i) => {
          const a = l.accent ?? accent;
          const at = l.at ?? delay + i * stagger;
          const enter = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
          const draw = interpolate(frame, [at + 4, at + 34], [0, 1], { ...clamp, easing: EASE });
          const sAt = l.splitAt ?? vAt;
          const split = interpolate(frame, [sAt, sAt + 18], [0, 1], { ...clamp, easing: EASE });
          const hide = l.sees === "past" ? split : 0;
          const lit = l.sees === "all" ? split : 0;
          const nP =
            l.note === undefined
              ? 0
              : interpolate(frame, [l.noteAt ?? vAt, (l.noteAt ?? vAt) + 12], [0, 1], { ...clamp, easing: EASE });
          const nc = l.noteColor ?? a;
          return (
            <div
              key={l.label}
              style={{
                position: "absolute",
                left: 0,
                top: i * (laneHeight + laneGap),
                width,
                height: laneHeight,
                display: "flex",
                alignItems: "center",
                opacity: enter,
                translate: `0 ${(1 - enter) * 16}px`,
              }}
            >
              <div style={{ width: labelWidth, display: "flex", alignItems: "center", gap: 20, paddingRight: 20 }}>
                {l.icon ? (
                  <div
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 16,
                      border: `1.5px solid ${a}88`,
                      background: `${a}14`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    <Icon name={l.icon} size={36} color={a} />
                  </div>
                ) : null}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white, whiteSpace: "nowrap" }}>
                    {l.label}
                  </span>
                  {l.sub ? (
                    <span style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, letterSpacing: 1 }}>{l.sub}</span>
                  ) : null}
                </div>
              </div>
              <div style={{ width: gutter }} />
              <div
                style={{
                  position: "relative",
                  width: trackW,
                  height: laneHeight,
                  borderRadius: 14,
                  background: C.panelSoft,
                  border: `1px solid ${a}44`,
                  overflow: "hidden",
                }}
              >
                {/* the known future, lit */}
                <div
                  style={{
                    position: "absolute",
                    left: nowX,
                    top: 0,
                    bottom: 0,
                    right: 0,
                    background: `${a}24`,
                    opacity: lit,
                  }}
                />
                <svg width={trackW} height={laneHeight} style={{ position: "absolute", inset: 0 }}>
                  <path
                    d={wave(i + 1, trackW, laneHeight)}
                    fill="none"
                    stroke={a}
                    strokeWidth={3.5}
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={1 - draw}
                    style={{ filter: `drop-shadow(0 0 6px ${a}88)` }}
                  />
                </svg>
                {/* the future it may not see */}
                <div
                  style={{
                    position: "absolute",
                    left: nowX,
                    top: 0,
                    bottom: 0,
                    right: 0,
                    background: `repeating-linear-gradient(135deg, ${C.bgDeep} 0 12px, #12161B 12px 24px)`,
                    transformOrigin: "left center",
                    scale: `${hide} 1`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <span
                    style={{
                      fontFamily: F.mono,
                      fontSize: 22,
                      letterSpacing: 3,
                      color: C.gray,
                      textTransform: "uppercase",
                      opacity: hide > 0.9 && !l.note ? 1 : 0,
                    }}
                  >
                    {hiddenLabel}
                  </span>
                </div>
                {l.note ? (
                  <div
                    style={{
                      position: "absolute",
                      left: nowX + (trackW - nowX) / 2,
                      top: "50%",
                      translate: `-50% calc(-50% + ${(1 - nP) * 10}px)`,
                      padding: "8px 20px",
                      borderRadius: 10,
                      background: C.bgDeep,
                      border: `1.5px solid ${nc}`,
                      boxShadow: glow(nc, 0.5),
                      fontFamily: F.bold,
                      fontSize: 26,
                      color: nc,
                      whiteSpace: "nowrap",
                      opacity: nP,
                    }}
                  >
                    {l.note}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}

        {/* now divider across every lane */}
        <div
          style={{
            position: "absolute",
            left: labelWidth + gutter + nowX - 1,
            top: -14,
            height: totalH + 28,
            width: 0,
            borderLeft: `2px dashed ${C.gray}`,
            opacity: nowP * 0.8,
            zIndex: 2,
          }}
        />

        {/* information flow between lanes */}
        <svg
          width={gutter}
          height={totalH}
          style={{ position: "absolute", left: labelWidth, top: 0, overflow: "visible", zIndex: 2 }}
        >
          {flows.map((f, k) => {
            const p = interpolate(frame, [f.at ?? vAt, (f.at ?? vAt) + 18], [0, 1], { ...clamp, easing: EASE });
            const fx = 34 + k * 30;
            const y1 = laneMid(f.from);
            const y2 = laneMid(f.to);
            const dir = Math.sign(y2 - y1) || 1;
            const tip = y2 - dir * (laneHeight / 2 - 10);
            const base = y1 + dir * (laneHeight / 2 - 10);
            const fc = f.blocked ? C.danger : accent;
            const midY = (base + tip) / 2;
            return (
              <g key={`${f.from}-${f.to}-${k}`} opacity={p > 0 ? 1 : 0}>
                {f.blocked ? (
                  <path
                    d={`M ${fx} ${base} L ${fx} ${tip}`}
                    stroke={fc}
                    strokeWidth={3}
                    strokeDasharray="6 6"
                    fill="none"
                    opacity={p}
                  />
                ) : (
                  <path
                    d={`M ${fx} ${base} L ${fx} ${tip}`}
                    stroke={fc}
                    strokeWidth={3}
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={1 - p}
                    fill="none"
                    style={{ filter: `drop-shadow(0 0 6px ${fc})` }}
                  />
                )}
                <path
                  d={`M ${fx - 9} ${tip - dir * 14} L ${fx} ${tip} L ${fx + 9} ${tip - dir * 14}`}
                  stroke={fc}
                  strokeWidth={3}
                  fill="none"
                  opacity={f.blocked ? p : interpolate(p, [0.8, 1], [0, 1], clamp)}
                />
                {f.blocked ? (
                  <g opacity={p} transform={`translate(${fx} ${midY})`}>
                    <circle r={16} fill={C.bgDeep} stroke={fc} strokeWidth={2.5} />
                    <path d="M -7 -7 L 7 7 M 7 -7 L -7 7" stroke={fc} strokeWidth={3} />
                  </g>
                ) : null}
              </g>
            );
          })}
        </svg>
      </div>

      {flowLabel ? (
        <div
          style={{
            position: "absolute",
            left: labelWidth - 40,
            top: totalH + 66,
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            color: accent,
            textTransform: "uppercase",
            opacity: flows.length
              ? interpolate(frame, [flows[0].at ?? vAt, (flows[0].at ?? vAt) + 14], [0, 1], clamp)
              : 0,
            whiteSpace: "nowrap",
          }}
        >
          {flowLabel}
        </div>
      ) : null}
    </div>
  );
};
