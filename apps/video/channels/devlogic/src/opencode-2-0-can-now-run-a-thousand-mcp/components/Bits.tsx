import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Icon + label box used for the actors of this film: model, tools, server,
 * clients. `dim` greys it out without removing it. */
export const NodeBox: React.FC<{
  label: React.ReactNode;
  sub?: string;
  icon?: IconName;
  accent?: string;
  delay?: number;
  width?: number;
  dim?: number;
  size?: number;
  style?: React.CSSProperties;
}> = ({ label, sub, icon, accent = C.neon, delay = 0, width, dim = 0, size = 34, style }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const tint = dim > 0.5 ? C.gray : accent;
  return (
    <div
      style={{
        width,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "22px 28px",
        borderRadius: 16,
        background: `${C.bgDeep}e8`,
        border: `1.5px solid ${tint}${dim > 0.5 ? "55" : "aa"}`,
        boxShadow: dim > 0.5 ? "none" : glow(tint, 0.35),
        opacity: e * (1 - dim * 0.55),
        translate: `0px ${(1 - e) * 18}px`,
        ...style,
      }}
    >
      {icon ? <Icon name={icon} size={size * 1.2} color={tint} /> : null}
      <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
        <span style={{ fontFamily: F.bold, fontSize: size, color: C.white, whiteSpace: "nowrap" }}>{label}</span>
        {sub ? (
          <span style={{ fontFamily: F.mono, fontSize: size * 0.6, color: C.gray, whiteSpace: "nowrap" }}>{sub}</span>
        ) : null}
      </div>
    </div>
  );
};

/** A line drawn through its parent (which must be `position: relative`). */
export const Strike: React.FC<{ at: number; color?: string; thickness?: number; angle?: number }> = ({
  at,
  color = C.danger,
  thickness = 6,
  angle = -4,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        position: "absolute",
        left: -12,
        right: -12,
        top: "50%",
        height: thickness,
        marginTop: -thickness / 2,
        borderRadius: thickness,
        background: color,
        boxShadow: glow(color, 0.6),
        transform: `rotate(${angle}deg) scaleX(${p})`,
        transformOrigin: "left center",
        opacity: p > 0 ? 1 : 0,
      }}
    />
  );
};

/** Straight arrow with an optional label riding on it. */
export const Arrow: React.FC<{
  length: number;
  at: number;
  color?: string;
  label?: string;
  vertical?: boolean;
  /** Point right-to-left instead. */
  reverse?: boolean;
  style?: React.CSSProperties;
}> = ({ length, at, color = C.neon, label, vertical = false, reverse = false, style }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  const w = vertical ? 40 : length;
  const h = vertical ? length : 40;
  const tip = Math.max(0, length * p - 4);
  return (
    <div style={{ position: "relative", width: w, height: h, flexShrink: 0, ...style }}>
      <svg width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {reverse && !vertical ? (
          <>
            <line x1={length} y1={20} x2={length - tip} y2={20} stroke={color} strokeWidth={4} />
            {p > 0.6 ? (
              <path
                d={`M ${length - tip + 12} 8 L ${length - tip - 2} 20 L ${length - tip + 12} 32`}
                fill="none"
                stroke={color}
                strokeWidth={4}
              />
            ) : null}
          </>
        ) : vertical ? (
          <>
            <line x1={20} y1={0} x2={20} y2={tip} stroke={color} strokeWidth={4} />
            {p > 0.6 ? <path d={`M 8 ${tip - 12} L 20 ${tip + 2} L 32 ${tip - 12}`} fill="none" stroke={color} strokeWidth={4} /> : null}
          </>
        ) : (
          <>
            <line x1={0} y1={20} x2={tip} y2={20} stroke={color} strokeWidth={4} />
            {p > 0.6 ? <path d={`M ${tip - 12} 8 L ${tip + 2} 20 L ${tip - 12} 32`} fill="none" stroke={color} strokeWidth={4} /> : null}
          </>
        )}
      </svg>
      {label ? (
        <span
          style={{
            position: "absolute",
            left: vertical ? 48 : 0,
            right: vertical ? undefined : 0,
            top: vertical ? h / 2 - 14 : -22,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 22,
            color,
            opacity: p,
            whiteSpace: "nowrap",
          }}
        >
          {label}
        </span>
      ) : null}
    </div>
  );
};

/** A keyboard key. */
export const KeyCap: React.FC<{ children: React.ReactNode; pressAt?: number; accent?: string }> = ({
  children,
  pressAt,
  accent = C.neon,
}) => {
  const frame = useCurrentFrame();
  const down =
    pressAt === undefined ? 0 : interpolate(frame, [pressAt, pressAt + 4, pressAt + 10], [0, 1, 0], clamp);
  const lit = pressAt !== undefined && frame >= pressAt;
  return (
    <div
      style={{
        padding: "16px 30px",
        borderRadius: 14,
        background: lit ? `${accent}22` : C.panel,
        border: `2px solid ${lit ? accent : `${C.gray}66`}`,
        borderBottomWidth: 8 - down * 5,
        translate: `0px ${down * 5}px`,
        boxShadow: lit ? glow(accent, 0.5) : "none",
        fontFamily: F.mono,
        fontSize: 32,
        color: lit ? accent : C.white,
      }}
    >
      {children}
    </div>
  );
};
