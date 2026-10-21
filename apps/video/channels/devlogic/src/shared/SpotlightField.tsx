import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow, textGlow } from "./theme";

export type SpotItem = {
  label: React.ReactNode;
  sub?: string;
  mark?: React.ReactNode;
  /** Figure printed big on the card. */
  value?: string;
  accent?: string;
  at?: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A selective claim drawn as a spotlight: a row of contenders on one stage, a
 * beam that falls on only some of them, and the moment it widens (`widenAt`)
 * to show the rest of the field standing in the dark the whole time.
 *
 * For launch-day comparisons that are true but chosen — "beats every rival it
 * names" — where the point is not any figure but which names were let into
 * the light. Everything outside the beam is on screen from the first frame,
 * only dimmed, so the widening reveals nothing that was not already there.
 * `TierBoard` strikes rows out and `AccessMap` wires pairs; neither has the
 * notion of what a claim chose to look at.
 */
export const SpotlightField: React.FC<{
  items: SpotItem[];
  /** First and last index inside the beam before it widens. */
  beam: [number, number];
  widenAt?: number;
  widenOver?: number;
  beamLabel?: string;
  wideLabel?: string;
  width?: number;
  height?: number;
  cardWidth?: number;
  cardHeight?: number;
  accent?: string;
  /** Colour the cards outside the first beam take once they are lit. */
  outsideAccent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  items,
  beam,
  widenAt = Infinity,
  widenOver = 26,
  beamLabel,
  wideLabel,
  width = 1640,
  height = 700,
  cardWidth = 210,
  cardHeight = 250,
  accent = C.neon,
  outsideAccent = C.qwen,
  delay = 0,
  stagger = 4,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = items.length;
  const gap = (width - n * cardWidth) / Math.max(1, n - 1);
  const cardX = (i: number) => i * (cardWidth + gap);
  const cardTop = height - cardHeight;
  const widen = Number.isFinite(widenAt) ? interpolate(frame, [widenAt, widenAt + widenOver], [0, 1], { ...clamp, easing: EASE_IO }) : 0;
  const lamp = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });

  const srcX = width / 2;
  const srcY = 0;
  const pad = 26;
  const narrowL = cardX(beam[0]) - pad;
  const narrowR = cardX(beam[1]) + cardWidth + pad;
  const left = interpolate(widen, [0, 1], [narrowL, -pad]);
  const right = interpolate(widen, [0, 1], [narrowR, width + pad]);
  const floor = height + 20;

  return (
    <div style={{ position: "relative", width, height: height + 40, ...style }}>
      <svg width={width} height={height + 40} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          <linearGradient id="spot-beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accent} stopOpacity={0.34} />
            <stop offset="100%" stopColor={accent} stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <polygon
          points={`${srcX - 18},${srcY} ${srcX + 18},${srcY} ${right},${floor} ${left},${floor}`}
          fill="url(#spot-beam)"
          opacity={lamp}
        />
        <ellipse
          cx={(left + right) / 2}
          cy={floor}
          rx={(right - left) / 2}
          ry={18}
          fill={accent}
          opacity={0.12 * lamp}
        />
        <rect x={srcX - 40} y={srcY - 26} width={80} height={26} rx={8} fill={C.panel} stroke={accent} strokeWidth={2} opacity={lamp} />
      </svg>

      {[beamLabel, wideLabel].map((lbl, k) =>
        lbl ? (
          <div
            key={k}
            style={{
              position: "absolute",
              left: srcX + 70,
              top: -28,
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 2.5,
              textTransform: "uppercase",
              color: k === 0 ? accent : outsideAccent,
              opacity: lamp * (k === 0 ? 1 - widen : widen),
              whiteSpace: "nowrap",
            }}
          >
            {lbl}
          </div>
        ) : null,
      )}

      {items.map((it, i) => {
        const inside = i >= beam[0] && i <= beam[1];
        const at = it.at ?? delay + i * stagger;
        const p = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
        const light = inside ? 1 : widen;
        const tint = it.accent ?? (inside ? C.white : outsideAccent);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: cardX(i),
              top: cardTop,
              width: cardWidth,
              height: cardHeight,
              borderRadius: 20,
              padding: "24px 18px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              textAlign: "center",
              background: "linear-gradient(160deg, rgba(42,50,58,0.92), rgba(26,30,35,0.9))",
              border: `1px solid ${light > 0.5 && !inside ? outsideAccent + "aa" : C.gray + "33"}`,
              boxShadow: light > 0.5 && !inside ? glow(outsideAccent, 0.5) : "0 20px 50px rgba(0,0,0,0.4)",
              opacity: p * interpolate(light, [0, 1], [0.22, 1]),
              translate: `0 ${(1 - p) * 18}px`,
              filter: `grayscale(${1 - light})`,
            }}
          >
            <div style={{ height: 64, display: "flex", alignItems: "center" }}>{it.mark}</div>
            <div style={{ fontFamily: F.bold, fontSize: 26, lineHeight: 1.15, color: C.white }}>{it.label}</div>
            {it.sub ? (
              <div style={{ fontFamily: F.mono, fontSize: 16, color: C.gray, letterSpacing: 1.5, textTransform: "uppercase" }}>{it.sub}</div>
            ) : null}
            {it.value ? (
              <div style={{ fontFamily: F.bold, fontSize: 44, color: tint, textShadow: light > 0.5 ? textGlow(tint, 0.6) : "none" }}>
                {it.value}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
