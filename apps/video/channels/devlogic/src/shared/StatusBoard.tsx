import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

/**
 * An observability wall: one tile per service, each with a live sparkline and
 * a status light — all green, until a failure spreads across it.
 *
 * `Deluge` is an attack arriving from outside and `SwitchFabric` is one
 * dependency taking its dependants down; this is what the on-call engineer
 * actually *looks at*. The cascade is the point: from `cascadeAt` the tiles
 * flip one after another in order of distance from `origin`, so a viewer sees
 * a failure travel rather than a dashboard that is simply red. Sparklines
 * scroll on their own, so a healthy board still reads as live, not frozen.
 */
export const StatusBoard: React.FC<{
  services: string[];
  cols?: number;
  tileWidth?: number;
  tileHeight?: number;
  gap?: number;
  cascadeAt?: number;
  cascadeEvery?: number;
  /** Tile the cascade starts from. */
  origin?: number;
  okLabel?: string;
  failLabel?: string;
  /** Dims the whole board, 0…1 — for when something else takes the foreground. */
  dim?: number;
  seed?: number;
  accent?: string;
  failColor?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  services,
  cols = 4,
  tileWidth = 340,
  tileHeight = 160,
  gap = 20,
  cascadeAt,
  cascadeEvery = 5,
  origin = 0,
  okLabel = "healthy",
  failLabel = "down",
  dim = 0,
  seed = 3,
  accent = C.neon,
  failColor = C.danger,
  delay = 0,
  stagger = 3,
  style,
}) => {
  const frame = useCurrentFrame();
  const oc = origin % cols;
  const or = Math.floor(origin / cols);
  // Cascade order: ring by ring outward from the origin tile.
  const order = services
    .map((_, i) => ({ i, d: Math.hypot((i % cols) - oc, Math.floor(i / cols) - or) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map((x) => x.i);

  const pts = 28;
  const sw = tileWidth - 48;
  const sh = 52;

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, ${tileWidth}px)`,
        gap,
        opacity: 1 - dim * 0.7,
        ...style,
      }}
    >
      {services.map((name, i) => {
        const enter = interpolate(frame, [delay + i * stagger, delay + i * stagger + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        // No cascade → the tile never fails; interpolate() rejects an infinite range.
        const failAt = cascadeAt === undefined ? 0 : cascadeAt + order.indexOf(i) * cascadeEvery;
        const fail =
          cascadeAt === undefined
            ? 0
            : interpolate(frame, [failAt, failAt + 8], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
        const color = fail > 0.5 ? failColor : accent;
        const shift = frame * 0.12 + i * 7;
        const base = Math.floor(shift);
        const frac = shift - base;
        const sample = (k: number) => random(`sb-${seed}-${i}-${base + k}`);
        const line = Array.from({ length: pts }, (_, k) => {
          const v = sample(k) * (1 - frac) + sample(k + 1) * frac;
          const calm = 0.35 + v * 0.3;
          // Once failing, the tail of the line climbs into the red.
          const tail = Math.max(0, (k - pts * 0.55) / (pts * 0.45));
          const y = calm + (0.95 - calm) * tail * fail;
          return `${(k / (pts - 1)) * sw},${sh - y * sh}`;
        }).join(" ");
        const blink = fail > 0 ? 0.55 + 0.45 * Math.abs(Math.sin((frame - failAt) / 4)) : 1;

        return (
          <div
            key={name}
            style={{
              width: tileWidth,
              height: tileHeight,
              padding: "18px 24px",
              borderRadius: 18,
              background: `linear-gradient(160deg, ${C.panel}ee, ${C.bg}dd)`,
              border: `1.5px solid ${color}${fail > 0.5 ? "cc" : "55"}`,
              boxShadow: fail > 0.5 ? glow(failColor, 0.8) : undefined,
              opacity: enter,
              transform: `translateY(${(1 - enter) * 18}px)`,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>{name}</span>
              <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: fail > 0.5 ? failColor : C.gray }}>
                  {fail > 0.5 ? failLabel : okLabel}
                </span>
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 7,
                    background: color,
                    opacity: blink,
                    boxShadow: `0 0 12px ${color}`,
                  }}
                />
              </span>
            </div>
            <svg width={sw} height={sh} style={{ overflow: "visible" }}>
              <polyline points={line} fill="none" stroke={color} strokeWidth={3} strokeLinejoin="round" />
            </svg>
          </div>
        );
      })}
    </div>
  );
};
