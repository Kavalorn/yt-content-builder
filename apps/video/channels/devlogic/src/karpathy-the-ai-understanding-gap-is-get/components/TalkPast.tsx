import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { C, EASE, F } from "../../shared/theme";

const CROWD = [
  { x: 0, y: 40 },
  { x: 92, y: 0 },
  { x: 70, y: 110 },
  { x: 170, y: 64 },
  { x: 10, y: 170 },
  { x: 150, y: 180 },
];

const Crowd: React.FC<{ color: string; flip?: boolean; enter: number }> = ({ color, flip, enter }) => (
  <div
    style={{
      position: "relative",
      width: 260,
      height: 280,
      opacity: enter,
      transform: `scaleX(${flip ? -1 : 1})`,
    }}
  >
    {CROWD.map((p, i) => (
      <PersonGlyph
        key={i}
        size={92}
        color={color}
        fill={0.7}
        style={{ position: "absolute", left: p.x, top: p.y }}
      />
    ))}
  </div>
);

const Bubble: React.FC<{ color: string }> = ({ color }) => (
  <div
    style={{
      width: 150,
      height: 72,
      borderRadius: 22,
      border: `2px solid ${color}`,
      background: `${color}1c`,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      gap: 9,
      padding: "0 22px",
    }}
  >
    <div style={{ height: 8, borderRadius: 4, background: color, opacity: 0.8 }} />
    <div style={{ height: 8, width: "65%", borderRadius: 4, background: color, opacity: 0.55 }} />
  </div>
);

/**
 * Two crowds facing each other, each sending speech bubbles that drift past
 * the other side and dissolve before landing — the "two groups talking past
 * each other" picture the funnel replaced.
 */
export const TalkPast: React.FC<{
  at: number;
  width?: number;
  height?: number;
  left?: string;
  right?: string;
  leftLabel?: string;
  rightLabel?: string;
}> = ({
  at,
  width = 1600,
  height = 520,
  left = C.gray,
  right = C.neon,
  leftLabel,
  rightLabel,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  const lane = width - 2 * 300;
  const bubbles: React.ReactNode[] = [];
  const life = 62;

  for (let k = 0; k < 8; k++) {
    for (const side of [0, 1] as const) {
      const start = at + 10 + k * 22 + side * 11;
      const t = (frame - start) / life;
      if (t < 0 || t > 1) continue;
      const x = side === 0 ? 300 + t * (lane - 150) : width - 300 - 150 - t * (lane - 150);
      // Each side's bubbles curve away from the other's lane — they never meet.
      const baseY = side === 0 ? 70 : 250;
      const y = baseY + (side === 0 ? -1 : 1) * t * t * 60;
      const o = interpolate(t, [0, 0.12, 0.7, 1], [0, 1, 1, 0], clamp);
      bubbles.push(
        <div key={`${k}-${side}`} style={{ position: "absolute", left: x, top: y, opacity: o }}>
          <Bubble color={side === 0 ? left : right} />
        </div>,
      );
    }
  }

  const label = (text: string | undefined, color: string) =>
    text ? (
      <div
        style={{
          marginTop: 22,
          textAlign: "center",
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 3,
          color,
          opacity: enter,
        }}
      >
        {text}
      </div>
    ) : null;

  return (
    <div style={{ position: "relative", width, height }}>
      <div style={{ position: "absolute", left: 0, top: 120 }}>
        <Crowd color={left} enter={enter} />
        {label(leftLabel, left)}
      </div>
      <div style={{ position: "absolute", right: 0, top: 120 }}>
        <Crowd color={right} flip enter={enter} />
        {label(rightLabel, right)}
      </div>
      {bubbles}
    </div>
  );
};
