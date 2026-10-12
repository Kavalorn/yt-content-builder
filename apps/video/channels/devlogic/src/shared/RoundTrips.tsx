import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type TripParty = { label: string; sub?: string; icon?: IconName };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const PartyBox: React.FC<{ p: TripParty; x: number; w: number; tint: string }> = ({ p, x, w, tint }) => (
  <div
    style={{
      position: "absolute",
      left: x - w / 2,
      top: 0,
      width: w,
      height: 96,
      borderRadius: 14,
      border: `1px solid ${tint}`,
      background: `${tint}14`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 12,
    }}
  >
    {p.icon ? <Icon name={p.icon} size={34} color={tint} /> : null}
    <div style={{ display: "flex", flexDirection: "column" }}>
      <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{p.label}</span>
      {p.sub ? <span style={{ fontFamily: F.regular, fontSize: 19, color: C.gray }}>{p.sub}</span> : null}
    </div>
  </div>
);

/**
 * A sequence diagram of calls between two parties — a model and its tools,
 * a client and a server — and how many times control goes back and forth.
 *
 * `FlowChain` is a pipeline that runs once, left to right; `ControlLoop` is a
 * cycle with a time budget. Neither shows the thing that makes tool use
 * expensive: every call is a separate round trip, and every result comes back
 * through the caller before the next call can be made. `sequential` draws
 * exactly that, one arrow pair per trip. `batched` is the code-mode shape:
 * one script goes across, the `trips` calls happen on the far side as ticks
 * on its lifeline, and one result comes back. The counter at the foot counts
 * how many times the caller had to act.
 */
export const RoundTrips: React.FC<{
  left: TripParty;
  right: TripParty;
  mode?: "sequential" | "batched";
  trips?: number;
  callLabel?: string;
  resultLabel?: string;
  scriptLabel?: string;
  counterLabel?: string;
  at?: number;
  every?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  left,
  right,
  mode = "sequential",
  trips = 4,
  callLabel = "call",
  resultLabel = "result",
  scriptLabel = "script",
  counterLabel = "turns",
  at = 20,
  every = 10,
  width = 780,
  height = 620,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const boxW = 250;
  const lx = boxW / 2;
  const rx = width - boxW / 2;
  const top = 130;
  const bottom = height - 80;

  type Arrow = { y: number; dir: 1 | -1; label: string; t: number; color: string; chip?: string };
  const arrows: Arrow[] = [];
  const ticks: { y: number; t: number }[] = [];
  let turnsAt: number[] = [];

  if (mode === "sequential") {
    const step = (bottom - top) / (trips * 2);
    for (let k = 0; k < trips; k++) {
      arrows.push({ y: top + step * (2 * k + 0.5), dir: 1, label: callLabel, t: at + 2 * k * every, color: accent });
      arrows.push({ y: top + step * (2 * k + 1.5), dir: -1, label: resultLabel, t: at + (2 * k + 1) * every, color: C.teal });
    }
    turnsAt = Array.from({ length: trips }, (_, k) => at + 2 * k * every);
  } else {
    const callY = top + 40;
    const resultY = bottom - 30;
    arrows.push({ y: callY, dir: 1, label: "", t: at, color: accent, chip: scriptLabel });
    const span = resultY - callY - 80;
    for (let k = 0; k < trips; k++) {
      ticks.push({ y: callY + 40 + (span / Math.max(1, trips - 1)) * k, t: at + every + k * Math.round(every / 2) });
    }
    arrows.push({ y: resultY, dir: -1, label: resultLabel, t: at + every + trips * Math.round(every / 2) + 6, color: C.teal });
    turnsAt = [at];
  }

  const turns = turnsAt.filter((t) => frame >= t).length;

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {[lx, rx].map((x) => (
          <line key={x} x1={x} y1={100} x2={x} y2={bottom + 10} stroke={`${C.gray}55`} strokeWidth={2} strokeDasharray="8 8" />
        ))}
        {ticks.map((tk, k) => {
          const o = interpolate(frame, [tk.t, tk.t + 6], [0, 1], clamp);
          return <rect key={k} x={rx - 18} y={tk.y - 5} width={36} height={10} rx={3} fill={accent} opacity={o} />;
        })}
      </svg>
      <PartyBox p={left} x={lx} w={boxW} tint={accent} />
      <PartyBox p={right} x={rx} w={boxW} tint={C.teal} />

      {arrows.map((a, k) => {
        const p = interpolate(frame, [a.t, a.t + 8], [0, 1], { ...clamp, easing: EASE });
        const x0 = lx + 6;
        const len = rx - lx - 12;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: x0,
              top: a.y - 1.5,
              width: len,
              height: 3,
              opacity: p > 0 ? 1 : 0,
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: a.color,
                boxShadow: glow(a.color, 0.4),
                transform: `scaleX(${p})`,
                transformOrigin: a.dir === 1 ? "left" : "right",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: -9,
                [a.dir === 1 ? "right" : "left"]: -4,
                width: 0,
                height: 0,
                borderTop: "10px solid transparent",
                borderBottom: "10px solid transparent",
                [a.dir === 1 ? "borderLeft" : "borderRight"]: `16px solid ${a.color}`,
                opacity: p > 0.9 ? 1 : 0,
              }}
            />
            {a.label ? (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: -34,
                  textAlign: "center",
                  fontFamily: F.mono,
                  fontSize: 19,
                  color: a.color,
                  opacity: p,
                }}
              >
                {a.label}
              </div>
            ) : null}
            {a.chip ? (
              <div
                style={{
                  position: "absolute",
                  left: "50%",
                  top: -24,
                  translate: "-50% 0",
                  padding: "8px 18px",
                  borderRadius: 10,
                  background: C.bg,
                  border: `1px solid ${a.color}`,
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: a.color,
                  whiteSpace: "nowrap",
                  opacity: p,
                  boxShadow: glow(a.color, 0.5),
                }}
              >
                {a.chip}
              </div>
            ) : null}
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          display: "flex",
          justifyContent: "center",
          alignItems: "baseline",
          gap: 14,
          fontFamily: F.mono,
          fontSize: 26,
          color: C.gray,
        }}
      >
        {counterLabel}
        <span style={{ fontFamily: F.bold, fontSize: 48, color: mode === "batched" ? accent : C.qwen }}>{turns}</span>
      </div>
    </div>
  );
};
