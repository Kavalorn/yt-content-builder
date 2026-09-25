import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type Spoke = {
  label: string;
  sub?: string;
  /** Status tag under the label. */
  tag?: string;
  /** Previous status — shown struck until `tagAt`, then replaced by `tag`. */
  tagFrom?: string;
  tagAt?: number;
  accent?: string;
  at?: number;
};

/**
 * One thing at the centre and every surface it is delivered through, wired
 * to it.
 *
 * `FlowChain` asserts order — each node turns into the next — and a
 * distribution list has none: the API, the IDE plugin and the desktop app are
 * peers, all fed from the same source. `RouteSplit` has exactly two
 * destinations and makes their share the claim. Here the claim is breadth:
 * how many places one model (or service, or dataset) reaches, drawn so the
 * count is visible at a glance, with a live pulse on each wire so the hub
 * reads as the source rather than as one more box. A spoke's status can
 * change on screen (`tagFrom` → `tag`), because "this one just left beta" is
 * usually the news.
 */
export const HubSpokes: React.FC<{
  hub: { label: string; sub?: string; accent?: string };
  spokes: Spoke[];
  width?: number;
  height?: number;
  cardWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  hub,
  spokes,
  width = 1600,
  height = 760,
  cardWidth = 340,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const cx = width / 2;
  const cy = height / 2;
  const rx = width / 2 - cardWidth / 2 - 10;
  const ry = height / 2 - 80;
  const hubTint = hub.accent ?? accent;
  const hubP = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });

  const points = spokes.map((s, i) => {
    const a = -Math.PI / 2 + (i / spokes.length) * Math.PI * 2;
    return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry, at: s.at ?? delay + 12 + i * stagger };
  });

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {points.map((p, i) => {
          const len = Math.hypot(p.x - cx, p.y - cy);
          const draw = interpolate(frame, [p.at, p.at + 14], [0, 1], { ...clamp, easing: EASE });
          const tint = spokes[i].accent ?? accent;
          const t = ((frame - p.at) / 45) % 1;
          return (
            <g key={spokes[i].label}>
              <line
                x1={cx}
                y1={cy}
                x2={p.x}
                y2={p.y}
                stroke={`${tint}77`}
                strokeWidth={2}
                strokeDasharray={len}
                strokeDashoffset={len * (1 - draw)}
              />
              {draw >= 1 ? (
                <circle
                  cx={cx + (p.x - cx) * t}
                  cy={cy + (p.y - cy) * t}
                  r={6}
                  fill={tint}
                  style={{ filter: `drop-shadow(0 0 8px ${tint})` }}
                  opacity={interpolate(t, [0, 0.15, 0.85, 1], [0, 1, 1, 0])}
                />
              ) : null}
            </g>
          );
        })}
      </svg>

      <div
        style={{
          position: "absolute",
          left: cx,
          top: cy,
          translate: `-50% ${-50 + (1 - hubP) * 8}%`,
          padding: "30px 46px",
          borderRadius: 22,
          background: `linear-gradient(160deg, ${hubTint}30, ${C.bgDeep}ee)`,
          border: `2px solid ${hubTint}`,
          boxShadow: glow(hubTint, 1.2),
          textAlign: "center",
          opacity: hubP,
          zIndex: 2,
        }}
      >
        <div style={{ fontFamily: F.bold, fontSize: 48, color: C.white, textShadow: textGlow(hubTint, 0.8), whiteSpace: "nowrap" }}>
          {hub.label}
        </div>
        {hub.sub ? (
          <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: hubTint, marginTop: 8, textTransform: "uppercase" }}>
            {hub.sub}
          </div>
        ) : null}
      </div>

      {spokes.map((s, i) => {
        const p = points[i];
        const tint = s.accent ?? accent;
        const inP = interpolate(frame, [p.at + 6, p.at + 20], [0, 1], { ...clamp, easing: EASE });
        const flip = s.tagFrom
          ? interpolate(frame, [s.tagAt ?? 0, (s.tagAt ?? 0) + 12], [0, 1], clamp)
          : 1;
        return (
          <div
            key={s.label}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              width: cardWidth,
              translate: `-50% calc(-50% + ${(1 - inP) * 18}px)`,
              padding: "22px 26px",
              borderRadius: 16,
              background: `${C.panel}ee`,
              border: `1px solid ${flip > 0 && s.tagFrom ? tint : `${tint}66`}`,
              boxShadow: s.tagFrom && flip > 0 ? glow(tint, flip) : "none",
              opacity: inP,
              zIndex: 3,
              textAlign: "center",
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, whiteSpace: "nowrap" }}>{s.label}</div>
            {s.sub ? (
              <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, marginTop: 6, letterSpacing: 1.5 }}>
                {s.sub}
              </div>
            ) : null}
            {s.tag ? (
              <div style={{ display: "grid", marginTop: 12, justifyItems: "center" }}>
                {s.tagFrom ? (
                  <span
                    style={{
                      gridArea: "1 / 1",
                      fontFamily: F.mono,
                      fontSize: 18,
                      letterSpacing: 2,
                      textTransform: "uppercase",
                      color: C.gray,
                      textDecoration: "line-through",
                      opacity: 1 - flip,
                    }}
                  >
                    {s.tagFrom}
                  </span>
                ) : null}
                <span
                  style={{
                    gridArea: "1 / 1",
                    padding: "4px 14px",
                    borderRadius: 999,
                    fontFamily: F.mono,
                    fontSize: 18,
                    letterSpacing: 2,
                    textTransform: "uppercase",
                    color: C.bg,
                    background: tint,
                    opacity: flip,
                  }}
                >
                  {s.tag}
                </span>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
