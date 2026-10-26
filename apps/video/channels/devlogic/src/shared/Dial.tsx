import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type DialStep = { at: number; value: number };
export type DialMark = { value: number; label: string; color?: string; at?: number };

/**
 * A control you can turn, or the readout of one you can't.
 *
 * `Slider` is a parameter being moved and is right when the value is the
 * point. A dial is right when the *existence* of the control is the point —
 * "a classifier has a dial, a chatbot gives you none". So there are three
 * states, not one: `knob` (a gripped knob with a pointer: adjustable, the
 * thing an engineer can set), `gauge` (a needle on a scale: it reads out a
 * disposition but nobody can turn it), and `missing` (the empty, dashed
 * socket where a knob should be). `steps` turn it to values at given frames;
 * `marks` name points on the arc ("preset", "matched"). The arc runs 270°,
 * `value` 0 at the left end, 1 at the right.
 */
export const Dial: React.FC<{
  mode?: "knob" | "gauge" | "missing";
  value?: number;
  steps?: DialStep[];
  turnOver?: number;
  minLabel?: string;
  maxLabel?: string;
  marks?: DialMark[];
  label?: React.ReactNode;
  sub?: string;
  missingLabel?: string;
  size?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  mode = "knob",
  value = 0.5,
  steps = [],
  turnOver = 22,
  minLabel,
  maxLabel,
  marks = [],
  label,
  sub,
  missingLabel = "no dial",
  size = 340,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  let v = value;
  for (const s of steps) {
    v = interpolate(frame, [s.at, s.at + turnOver], [v, s.value], { ...clamp, easing: EASE_IO });
  }
  const c = 100;
  const R = 84;
  const ang = (t: number) => ((-135 + 270 * t - 90) * Math.PI) / 180;
  const at = (t: number, r: number): [number, number] => [c + Math.cos(ang(t)) * r, c + Math.sin(ang(t)) * r];
  const arc = (t0: number, t1: number, r: number) => {
    const [x0, y0] = at(t0, r);
    const [x1, y1] = at(t1, r);
    const large = (t1 - t0) * 270 > 180 ? 1 : 0;
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
  };
  const [px, py] = at(v, mode === "gauge" ? 70 : 44);
  const [ex0, ey0] = at(0, R + 16);
  const [ex1, ey1] = at(1, R + 16);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 18,
        opacity: enter,
        translate: `0px ${interpolate(enter, [0, 1], [18, 0])}px`,
        ...style,
      }}
    >
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} viewBox="0 0 200 200" style={{ overflow: "visible" }}>
          <path d={arc(0, 1, R)} stroke="rgba(160,170,178,0.25)" strokeWidth="6" fill="none" strokeLinecap="round" />
          {mode !== "missing" ? (
            <path d={arc(0, Math.max(0.001, v), R)} stroke={accent} strokeWidth="6" fill="none" strokeLinecap="round" opacity={0.9} />
          ) : null}
          {Array.from({ length: 28 }, (_, i) => {
            const t = i / 27;
            const [x0, y0] = at(t, R - 10);
            const [x1, y1] = at(t, R - (i % 3 === 0 ? 18 : 14));
            return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} stroke={C.gray} strokeOpacity={0.5} strokeWidth="1.2" />;
          })}
          {mode === "knob" ? (
            <g>
              <circle cx={c} cy={c} r={56} fill={C.panel} stroke="rgba(255,255,255,0.14)" strokeWidth="1.5" />
              {Array.from({ length: 30 }, (_, i) => {
                const t = (i / 30) * Math.PI * 2 + ((v * 270 * Math.PI) / 180);
                return (
                  <line
                    key={i}
                    x1={c + Math.cos(t) * 52}
                    y1={c + Math.sin(t) * 52}
                    x2={c + Math.cos(t) * 56}
                    y2={c + Math.sin(t) * 56}
                    stroke="rgba(255,255,255,0.22)"
                    strokeWidth="2"
                  />
                );
              })}
              <circle cx={c} cy={c} r={40} fill={C.bg} stroke="rgba(255,255,255,0.08)" />
              <line x1={c} y1={c} x2={px} y2={py} stroke={accent} strokeWidth="6" strokeLinecap="round" />
              <circle cx={px} cy={py} r={5} fill={accent} />
            </g>
          ) : null}
          {mode === "gauge" ? (
            <g>
              <line x1={c} y1={c} x2={px} y2={py} stroke={accent} strokeWidth="4" strokeLinecap="round" />
              <circle cx={c} cy={c} r={9} fill={C.panel} stroke={accent} strokeWidth="3" />
            </g>
          ) : null}
          {mode === "missing" ? (
            <circle cx={c} cy={c} r={52} fill="none" stroke={C.gray} strokeOpacity={0.6} strokeWidth="2.5" strokeDasharray="7 7" />
          ) : null}
          {marks.map((m, i) => {
            const mp = interpolate(frame, [m.at ?? delay, (m.at ?? delay) + 12], [0, 1], clamp);
            const [x0, y0] = at(m.value, R + 4);
            const [x1, y1] = at(m.value, R - 20);
            return (
              <line
                key={i}
                x1={x0}
                y1={y0}
                x2={x1}
                y2={y1}
                stroke={m.color ?? C.white}
                strokeWidth="3"
                strokeLinecap="round"
                opacity={mp}
              />
            );
          })}
        </svg>
        {mode === "missing" ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.mono,
              fontSize: size * 0.065,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: C.gray,
            }}
          >
            {missingLabel}
          </div>
        ) : null}
        {[
          { text: minLabel, x: ex0, y: ey0 },
          { text: maxLabel, x: ex1, y: ey1 },
        ].map((l, i) =>
          l.text ? (
            <div
              key={i}
              style={{
                position: "absolute",
                left: (l.x / 200) * size - 120,
                top: (l.y / 200) * size + 6,
                width: 240,
                textAlign: "center",
                fontFamily: F.mono,
                fontSize: 20,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: C.gray,
              }}
            >
              {l.text}
            </div>
          ) : null,
        )}
        {marks.map((m, i) => {
          const mp = interpolate(frame, [m.at ?? delay, (m.at ?? delay) + 12], [0, 1], clamp);
          const [x, y] = at(m.value, R + 12);
          const xp = (x / 200) * size;
          const side: React.CSSProperties =
            Math.abs(x - 100) < 8
              ? { left: xp, translate: "-50% -100%" }
              : x < 100
                ? { right: size - xp + 6, translate: "0px -50%" }
                : { left: xp + 6, translate: "0px -50%" };
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                top: (y / 200) * size,
                ...side,
                fontFamily: F.mono,
                fontSize: 19,
                letterSpacing: 1,
                color: m.color ?? C.white,
                opacity: mp,
                whiteSpace: "nowrap",
              }}
            >
              {m.label}
            </div>
          );
        })}
      </div>
      {label ? <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, textAlign: "center" }}>{label}</div> : null}
      {sub ? (
        <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>{sub}</div>
      ) : null}
    </div>
  );
};
