import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type FeedSource = {
  /** Brand mark + name; omit for an unnamed app (drawn as a placeholder). */
  node?: React.ReactNode;
  /** Share of traffic, 0…1 — wire thickness and dot count. */
  weight: number;
};

const bez = (t: number, p0: number, p1: number, p2: number, p3: number) => {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
};

/**
 * Many apps sending work into one model: a column of sources on the left,
 * a wire from each into the target on the right, tokens moving along every
 * wire at once. `focus` names one source on `focusAt` — the top sender.
 */
export const TrafficFeed: React.FC<{
  sources: FeedSource[];
  target: React.ReactNode;
  focus?: number;
  focusAt?: number;
  focusTag?: string;
  flowAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
}> = ({
  sources,
  target,
  focus = 0,
  focusAt = 40,
  focusTag,
  flowAt = 10,
  width = 1560,
  height = 620,
  accent = C.neon,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const srcW = 440;
  const tgtW = 380;
  const x0 = srcW;
  const x3 = width - tgtW;
  const ty = height / 2;
  const rowH = height / sources.length;
  const focusP = interpolate(frame, [focusAt, focusAt + 12], [0, 1], { ...clamp, easing: EASE });
  const tgtP = interpolate(frame, [delay + 6, delay + 20], [0, 1], { ...clamp, easing: EASE });
  const pulse = 0.5 + 0.5 * Math.sin(frame / 6);

  return (
    <div style={{ position: "relative", width, height }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {sources.map((s, i) => {
          const y0 = rowH * i + rowH / 2;
          const at = delay + i * 4;
          const wireP = interpolate(frame, [at + 4, at + 22], [0, 1], { ...clamp, easing: EASE });
          const lit = i === focus ? focusP : 0;
          const color = lit > 0.5 ? accent : C.teal;
          const cx1 = x0 + (x3 - x0) * 0.5;
          const cx2 = x3 - (x3 - x0) * 0.5;
          const d = `M ${x0} ${y0} C ${cx1} ${y0}, ${cx2} ${ty}, ${x3} ${ty}`;
          const dots = 3 + Math.round(s.weight * 6);
          const speed = 0.012 + s.weight * 0.008;
          return (
            <g key={i} opacity={wireP}>
              <path
                d={d}
                fill="none"
                stroke={color}
                strokeOpacity={0.22 + lit * 0.45}
                strokeWidth={2 + s.weight * 9}
                strokeLinecap="round"
              />
              {frame >= flowAt
                ? Array.from({ length: dots }, (_, j) => {
                    const t = (((frame - flowAt) * speed + j / dots) % 1 + 1) % 1;
                    const x = bez(t, x0, cx1, cx2, x3);
                    const y = bez(t, y0, y0, ty, ty);
                    return (
                      <circle
                        key={j}
                        cx={x}
                        cy={y}
                        r={3 + s.weight * 4}
                        fill={lit > 0.5 ? accent : C.gray}
                        opacity={interpolate(t, [0, 0.08, 0.9, 1], [0, 1, 1, 0])}
                      />
                    );
                  })
                : null}
            </g>
          );
        })}
      </svg>

      {sources.map((s, i) => {
        const y0 = rowH * i + rowH / 2;
        const at = delay + i * 4;
        const p = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
        const lit = i === focus ? focusP : 0;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              top: y0 - 42,
              width: srcW - 30,
              height: 84,
              boxSizing: "border-box",
              borderRadius: 18,
              background: C.panelSoft,
              border: `2px solid ${lit > 0.5 ? accent : `${C.gray}33`}`,
              boxShadow: lit > 0.5 ? glow(accent, 0.6) : "none",
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "0 24px",
              opacity: p,
              translate: `${(1 - p) * -30}px 0px`,
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 20, color: lit > 0.5 ? accent : C.gray }}>#{i + 1}</span>
            {s.node ? (
              <div style={{ position: "relative", flex: 1, height: "100%" }}>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    opacity: 1 - lit,
                  }}
                >
                  <Placeholder w={0.7} />
                </div>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", opacity: lit }}>
                  {s.node}
                </div>
              </div>
            ) : (
              <Placeholder w={0.35 + s.weight * 0.4} />
            )}
          </div>
        );
      })}

      {focusTag ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: rowH * focus + rowH / 2 - 42 - 50,
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: accent,
            opacity: focusP,
          }}
        >
          {focusTag}
        </div>
      ) : null}

      <div
        style={{
          position: "absolute",
          left: x3 + 20,
          top: ty - 110,
          width: tgtW - 20,
          height: 220,
          boxSizing: "border-box",
          borderRadius: 26,
          background: C.panelSoft,
          border: `2px solid ${accent}`,
          boxShadow: glow(accent, 0.5 + pulse * 0.6),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: tgtP,
        }}
      >
        {target}
      </div>
    </div>
  );
};

const Placeholder: React.FC<{ w: number }> = ({ w }) => (
  <div style={{ width: `${w * 100}%`, height: 14, borderRadius: 7, background: `${C.gray}33` }} />
);
