import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow } from "./theme";

export type MirrorTarget = {
  /** Name, or a brand mark standing in for it. */
  node: React.ReactNode;
  /** Vertical centre, 0…1 of the field. */
  y: number;
  accent?: string;
  /** Shadow copy: dashed lane, dimmer dots. */
  shadow?: boolean;
  at?: number;
  /** Small element after the node — a lock, a tag. */
  tag?: React.ReactNode;
};

/**
 * One live stream copied, in full, to every consumer on the right.
 *
 * `RouteSplit` divides a flow — its lanes are shares that add up to the
 * whole. Mirroring is the opposite: every consumer sees every request, which
 * is what "run both on your traffic" and shadow deployment mean. So all
 * lanes carry the same dots at the same phase (the copy is visible as
 * lock-step motion), lanes are equal width, and a `shadow` lane is dashed —
 * it receives everything and is allowed to act on nothing.
 */
export const MirrorFork: React.FC<{
  source: string;
  sourceSub?: string;
  targets: MirrorTarget[];
  /** Frame the dots start moving. */
  flowAt?: number;
  width?: number;
  height?: number;
  sourceWidth?: number;
  nodeWidth?: number;
  dots?: number;
  /** Fraction of a lane travelled per frame. */
  speed?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  source,
  sourceSub,
  targets,
  flowAt,
  width = 1500,
  height = 560,
  sourceWidth = 340,
  nodeWidth = 420,
  dots = 6,
  speed = 0.014,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const srcIn = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const fa = flowAt ?? delay + 20;
  const x1 = sourceWidth;
  const y1 = height / 2;
  const x2 = width - nodeWidth;

  const point = (y2: number, t: number) => {
    const mx = (x1 + x2) / 2;
    const u = 1 - t;
    const x = u * u * u * x1 + 3 * u * u * t * mx + 3 * u * t * t * mx + t * t * t * x2;
    const y = u * u * u * y1 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y2;
    return { x, y };
  };

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {targets.map((tg, i) => {
          const at = tg.at ?? delay + 10 + i * 6;
          const draw = interpolate(frame, [at, at + 20], [0, 1], { ...clamp, easing: EASE_IO });
          const y2 = tg.y * height;
          const mx = (x1 + x2) / 2;
          const a = tg.accent ?? accent;
          return (
            <path
              key={i}
              d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`}
              fill="none"
              stroke={a}
              strokeOpacity={tg.shadow ? 0.55 : 0.8}
              strokeWidth={3}
              strokeDasharray={tg.shadow ? "10 10" : undefined}
              opacity={draw}
            />
          );
        })}
      </svg>

      {frame >= fa
        ? targets.map((tg, i) => {
            const y2 = tg.y * height;
            const a = tg.accent ?? accent;
            return Array.from({ length: dots }).map((_, d) => {
              const t = (((frame - fa) * speed + d / dots) % 1 + 1) % 1;
              const p = point(y2, t);
              const fade = interpolate(frame, [fa, fa + 10], [0, 1], clamp);
              return (
                <div
                  key={`${i}-${d}`}
                  style={{
                    position: "absolute",
                    left: p.x,
                    top: p.y,
                    width: 14,
                    height: 14,
                    borderRadius: 7,
                    translate: "-50% -50%",
                    background: tg.shadow ? "transparent" : a,
                    border: `2px solid ${a}`,
                    boxShadow: glow(a, 0.6),
                    opacity: fade * Math.min(1, t * 8, (1 - t) * 8),
                  }}
                />
              );
            });
          })
        : null}

      <div
        style={{
          position: "absolute",
          left: 0,
          top: y1,
          width: sourceWidth - 20,
          translate: `0px calc(-50% + ${(1 - srcIn) * 14}px)`,
          opacity: srcIn,
          padding: "24px 28px",
          boxSizing: "border-box",
          borderRadius: 20,
          background: "rgba(26, 30, 35, 0.92)",
          border: `2px solid ${C.white}55`,
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{source}</div>
        {sourceSub ? (
          <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, letterSpacing: 1 }}>{sourceSub}</div>
        ) : null}
      </div>

      {targets.map((tg, i) => {
        const at = tg.at ?? delay + 10 + i * 6;
        const e = interpolate(frame, [at + 8, at + 22], [0, 1], { ...clamp, easing: EASE });
        const a = tg.accent ?? accent;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x2 + 16,
              top: tg.y * height,
              width: nodeWidth - 16,
              boxSizing: "border-box",
              translate: `${(1 - e) * 16}px -50%`,
              opacity: e,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
              padding: "18px 24px",
              borderRadius: 18,
              background: "rgba(26, 30, 35, 0.92)",
              border: `2px ${tg.shadow ? "dashed" : "solid"} ${a}`,
              boxShadow: tg.shadow ? "none" : glow(a, 0.6),
            }}
          >
            {tg.node}
            {tg.tag ?? null}
          </div>
        );
      })}
    </div>
  );
};
