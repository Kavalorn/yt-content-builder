import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

export type RingSlice = {
  /** Share of the whole; slices are normalised against their sum. */
  value: number;
  /** Big figure printed next to the slice ("95%"). */
  display?: string;
  label?: string;
  color?: string;
  /** Frame the slice starts sweeping in. */
  at?: number;
};

/**
 * One whole cut into a few slices, drawn as a ring — the "95% handled, 5%
 * that matters" shape.
 *
 * `ShareStrip` is the right call when there are many slices and their order
 * matters; a ring is right when there are two or three and the claim is the
 * *proportion* itself, read in one glance. The focused slice does not grow
 * (rule 5): it slides a fixed distance outward along its own bisector and
 * glows, while the others dim — so a hairline 5 % still becomes the thing the
 * eye lands on. Labels sit outside the ring on each slice's bisector.
 */
export const SplitRing: React.FC<{
  slices: RingSlice[];
  size?: number;
  thickness?: number;
  /** Frames each slice takes to sweep in. */
  sweep?: number;
  focus?: number | null;
  focusAt?: number;
  /** Outward slide of the focused slice, px. */
  pop?: number;
  dimOthers?: number;
  center?: React.ReactNode;
  centerAt?: number;
  /** Rotation of the first slice's start, degrees from 12 o'clock. */
  startAngle?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  slices,
  size = 560,
  thickness = 84,
  sweep = 26,
  focus = null,
  focusAt = 0,
  pop = 30,
  dimOthers = 0.55,
  center,
  centerAt,
  startAngle = 0,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2 - pop;
  const cx = size / 2;
  const circ = 2 * Math.PI * r;
  const ramp = (from: number, len: number) =>
    interpolate(frame, [from, from + len], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
  const focusK = focus === null ? 0 : ramp(focusAt, 16);
  const centerK = ramp(centerAt ?? delay, 16);

  let acc = 0;
  const geo = slices.map((s, i) => {
    const start = acc / total;
    acc += s.value;
    const share = s.value / total;
    const at = s.at ?? delay + i * 10;
    const k = ramp(at, sweep);
    // Bisector in screen coordinates: 0 = 12 o'clock, clockwise.
    const mid = ((start + share / 2) * 360 + startAngle - 90) * (Math.PI / 180);
    return { s, i, start, share, k, at, mid };
  });

  return (
    <div style={{ position: "relative", width: size, height: size, ...style }}>
      <svg width={size} height={size} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <circle cx={cx} cy={cx} r={r} fill="none" stroke={C.panel} strokeOpacity={0.35} strokeWidth={thickness} />
        {geo.map(({ s, i, start, share, k, mid }) => {
          if (k <= 0) return null;
          const color = s.color ?? C.teal;
          const focused = focus === i;
          const shift = focused ? pop * focusK : 0;
          const opacity = focus === null || focused ? 1 : 1 - (1 - dimOthers) * focusK;
          // A hair of gap between slices so two equal colours still read as two.
          const len = Math.max(0, share * circ * k - (slices.length > 1 ? 4 : 0));
          return (
            <g
              key={i}
              transform={`translate(${Math.cos(mid) * shift} ${Math.sin(mid) * shift})`}
              opacity={opacity}
            >
              <circle
                cx={cx}
                cy={cx}
                r={r}
                fill="none"
                stroke={color}
                strokeWidth={thickness}
                strokeDasharray={`${len} ${circ}`}
                strokeDashoffset={-start * circ}
                transform={`rotate(${startAngle - 90} ${cx} ${cx})`}
                style={{
                  filter: focused && focusK > 0 ? `drop-shadow(0 0 ${18 * focusK}px ${color})` : undefined,
                }}
              />
            </g>
          );
        })}
      </svg>

      {geo.map(({ s, i, k, mid }) => {
        if (!s.display && !s.label) return null;
        const focused = focus === i;
        const R = r + thickness / 2 + 34 + (focused ? pop * focusK : 0);
        const x = cx + Math.cos(mid) * R;
        const y = cx + Math.sin(mid) * R;
        const right = Math.cos(mid) >= -0.05;
        const color = s.color ?? C.teal;
        const opacity =
          interpolate(k, [0.6, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) *
          (focus === null || focused ? 1 : 1 - (1 - dimOthers) * focusK);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              transform: `translate(${right ? 0 : -100}%, -50%)`,
              textAlign: right ? "left" : "right",
              opacity,
              whiteSpace: "nowrap",
            }}
          >
            {s.display ? (
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 84,
                  lineHeight: 1,
                  color: focused ? color : C.white,
                  textShadow: focused ? textGlow(color, focusK) : undefined,
                }}
              >
                {s.display}
              </div>
            ) : null}
            {s.label ? (
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 26,
                  letterSpacing: 2,
                  color: focused ? C.white : C.gray,
                  marginTop: 8,
                  textTransform: "uppercase",
                }}
              >
                {s.label}
              </div>
            ) : null}
          </div>
        );
      })}

      {center ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: centerK,
          }}
        >
          {center}
        </div>
      ) : null}
    </div>
  );
};
