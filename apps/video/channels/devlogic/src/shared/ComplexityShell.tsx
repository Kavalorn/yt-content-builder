import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

/**
 * Essential against accidental complexity: the part of a program that *is* the
 * problem, drawn as a solid core, and the mess around it that only comes from
 * tools and approach, drawn as hatched pieces orbiting it.
 *
 * `LayerStack` is a physical cross-section and `Ledger` a checklist; neither
 * can show complexity *moving* — which is the whole claim whenever someone
 * says a language, a framework or a code generator "removes" or "adds" it.
 * `mode="shed"` starts with the clutter in place and drops it piece by piece
 * until the core stands alone; `mode="grow"` starts with the bare core and
 * accretes clutter outward from it, wiring each new piece back in so the
 * tangle is visible and the core visibly dims under it. Two of these side by
 * side, one of each mode around the same core, is the before/after.
 */
export const ComplexityShell: React.FC<{
  core: string;
  coreSub?: string;
  clutter: string[];
  mode: "shed" | "grow";
  at?: number;
  every?: number;
  coreAt?: number;
  title?: string;
  titleAccent?: string;
  accent?: string;
  clutterColor?: string;
  width?: number;
  height?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  core,
  coreSub,
  clutter,
  mode,
  at = 30,
  every = 10,
  coreAt,
  title,
  titleAccent = C.gray,
  accent = C.neon,
  clutterColor,
  width = 760,
  height = 560,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const mess = clutterColor ?? (mode === "grow" ? C.danger : C.gray);

  const top = title ? 70 : 0;
  const cx = width / 2;
  const cy = top + (height - top) / 2;
  const rx = width * 0.36;
  const ry = (height - top) * 0.36;
  // Narrow enough that pieces on the ellipse's flanks clear the core.
  const coreW = width * 0.36;
  const coreH = 112;

  const n = clutter.length;
  const pos = (i: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n + 0.35;
    return { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
  };
  const step = (i: number) =>
    interpolate(frame, [at + i * every, at + i * every + 16], [0, 1], { ...clamp, easing: EASE });
  const grown = n === 0 ? 0 : clutter.reduce((s, _, i) => s + step(i), 0) / n;
  const lit = coreAt === undefined ? 0 : interpolate(frame, [coreAt, coreAt + 16], [0, 1], { ...clamp, easing: EASE });
  const buried = mode === "grow" ? grown : 0;

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      {title ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            textAlign: "center",
            fontFamily: F.bold,
            fontSize: 34,
            color: titleAccent,
          }}
        >
          {title}
        </div>
      ) : null}

      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {clutter.map((_, i) => {
          const p = pos(i);
          const q = pos((i + 2) % n);
          const v = mode === "grow" ? step(i) : 1 - step(i);
          return (
            <g key={i} opacity={v * (mode === "grow" ? 0.75 : 0.35)}>
              <line x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={mess} strokeWidth={2} />
              {mode === "grow" ? (
                <path
                  d={`M ${p.x} ${p.y} Q ${cx + (p.y - cy) * 0.6} ${cy - (p.x - cx) * 0.4}, ${q.x} ${q.y}`}
                  fill="none"
                  stroke={mess}
                  strokeWidth={1.5}
                  strokeDasharray="5 6"
                />
              ) : null}
            </g>
          );
        })}
      </svg>

      <div
        style={{
          position: "absolute",
          left: cx - coreW / 2,
          top: cy - coreH / 2,
          width: coreW,
          height: coreH,
          borderRadius: 16,
          background: `linear-gradient(180deg, ${accent}${lit > 0.5 ? "40" : "26"}, ${accent}10)`,
          border: `2px solid ${accent}`,
          boxShadow: glow(accent, 0.4 + lit * 0.9),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          opacity: 1 - buried * 0.45,
        }}
      >
        <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{core}</div>
        {coreSub ? (
          <div style={{ fontFamily: F.mono, fontSize: 17, letterSpacing: 3, color: accent, textTransform: "uppercase" }}>
            {coreSub}
          </div>
        ) : null}
      </div>

      {clutter.map((label, i) => {
        const p = pos(i);
        const t = step(i);
        const shown = mode === "grow" ? t : 1 - t;
        const dx = mode === "grow" ? (cx - p.x) * (1 - t) : 0;
        const dy = mode === "grow" ? (cy - p.y) * (1 - t) : t * 90;
        return (
          <div
            key={label}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              translate: `calc(-50% + ${dx}px) calc(-50% + ${dy}px)`,
              padding: "10px 18px",
              borderRadius: 10,
              border: `1px solid ${mess}99`,
              background: `repeating-linear-gradient(45deg, ${mess}26 0 6px, ${C.bgDeep}E6 6px 12px)`,
              fontFamily: F.mono,
              fontSize: 21,
              color: mode === "grow" ? C.white : C.gray,
              whiteSpace: "nowrap",
              opacity: shown,
            }}
          >
            {label}
          </div>
        );
      })}
    </div>
  );
};
