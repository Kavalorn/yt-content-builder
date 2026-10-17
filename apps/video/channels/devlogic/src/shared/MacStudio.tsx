import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/**
 * A Mac Studio drawn in code: the short square aluminium box, its top face
 * seen slightly from above, the front ports and the dark foot it stands on.
 *
 * It exists because "this runs on a desk" is a claim about an object's size,
 * and a generic `server` icon or a laptop says the wrong size. `LaptopFrame`
 * and `PhoneFrame` are screens that hold content; this box has no screen —
 * what it carries is drawn around it (`children` sits on top of it, the
 * caption under it). `lit` warms the status light and the glow on the desk.
 */
export const MacStudio: React.FC<{
  width?: number;
  /** 0…1 — status light and the glow under the box. */
  lit?: number;
  accent?: string;
  label?: string;
  sub?: string;
  delay?: number;
  /** Drawn above the box (a chip, a memory badge). */
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ width = 340, lit = 0, accent = C.neon, label, sub, delay = 0, children, style }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const W = width;
  const top = W * 0.13;
  const body = W * 0.46;
  const foot = W * 0.035;
  const H = top + body + foot;
  const r = W * 0.07;
  const id = `ms-${Math.round(W)}`;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 18,
        opacity: e,
        translate: `0px ${(1 - e) * 24}px`,
        ...style,
      }}
    >
      {children}
      <svg width={W} height={H + 30} style={{ overflow: "visible" }}>
        <defs>
          <linearGradient id={`${id}-front`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#D9DEE3" />
            <stop offset="0.55" stopColor="#AEB5BC" />
            <stop offset="1" stopColor="#8B9299" />
          </linearGradient>
          <linearGradient id={`${id}-top`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#C3C9CF" />
            <stop offset="1" stopColor="#E9EDF0" />
          </linearGradient>
          <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={accent} stopOpacity={0.55 * lit} />
            <stop offset="1" stopColor={accent} stopOpacity={0} />
          </radialGradient>
        </defs>

        {/* desk glow and contact shadow */}
        <ellipse cx={W / 2} cy={H + 6} rx={W * 0.62} ry={W * 0.07} fill={`url(#${id}-glow)`} />
        <ellipse cx={W / 2} cy={H + 2} rx={W * 0.5} ry={W * 0.025} fill="#000" opacity={0.55} />

        {/* top face, foreshortened */}
        <path
          d={`M ${W * 0.06} ${r * 0.5} Q ${W * 0.06} 0 ${W * 0.06 + r} 0 L ${W * 0.94 - r} 0 Q ${W * 0.94} 0 ${W * 0.94} ${r * 0.5} L ${W} ${top + r} L 0 ${top + r} Z`}
          fill={`url(#${id}-top)`}
        />
        {/* front face */}
        <rect x={0} y={top} width={W} height={body} rx={r} fill={`url(#${id}-front)`} />
        <rect x={0} y={top} width={W} height={2} fill="#FFFFFF" opacity={0.6} />
        {/* foot */}
        <rect x={W * 0.08} y={top + body - 2} width={W * 0.84} height={foot + 2} rx={foot / 2} fill="#23272C" />

        {/* front ports: two USB-C, SD slot, status light */}
        {[0, 1].map((i) => (
          <rect
            key={i}
            x={W * (0.16 + i * 0.07)}
            y={top + body * 0.62}
            width={W * 0.045}
            height={W * 0.016}
            rx={W * 0.008}
            fill="#2B3036"
          />
        ))}
        <rect x={W * 0.7} y={top + body * 0.63} width={W * 0.12} height={W * 0.008} rx={W * 0.004} fill="#2B3036" />
        <circle
          cx={W * 0.07}
          cy={top + body * 0.65}
          r={W * 0.007}
          fill={lit > 0 ? accent : "#5E656C"}
          style={lit > 0.2 ? { filter: `drop-shadow(0 0 ${4 + 6 * lit}px ${accent})` } : undefined}
        />
      </svg>
      {label ? (
        <div style={{ fontFamily: F.bold, fontSize: Math.max(22, W * 0.085), color: C.white, marginTop: -16 }}>
          {label}
        </div>
      ) : null}
      {sub ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: Math.max(18, W * 0.06),
            letterSpacing: 2,
            color: C.gray,
            marginTop: -8,
          }}
        >
          {sub}
        </div>
      ) : null}
    </div>
  );
};
