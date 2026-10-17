import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

/** The git era is drawn in slate, never in a brand orange: git is the
 * incumbent here, not a product being advertised. */
export const GIT = "#56626C";
export const GIT_LIGHT = "#8C98A2";

/** 0 → 1 between two frames, clamped and eased. */
export const ramp = (frame: number, at: number, dur = 14, ease = EASE) =>
  interpolate(frame, [at, at + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

/** On between `a` and `b`, with short fades at both ends. */
export const win = (frame: number, a: number, b: number, f = 10) =>
  interpolate(frame, [a, a + f, b - f, b], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/** Library brand marks for this film. Anthropic's mark is black, so it
 * gets the light tile `Logo` provides — the ground changes, the mark does not. */
export const Brand: React.FC<{
  name: "anthropic" | "claude" | "google" | "meta";
  size?: number;
  delay?: number;
  label?: string;
  style?: React.CSSProperties;
}> = ({ name, size = 64, delay = 0, label, style }) => (
  <Logo
    name={name}
    dir="yt-video-54"
    size={size}
    delay={delay}
    label={label}
    plate={name === "anthropic"}
    style={style}
  />
);

/** A scion is the shoot grafted onto an old rootstock — the mark is that
 * shoot, drawn in neon. */
export const Sprout: React.FC<{ size?: number; color?: string }> = ({ size = 60, color = C.neon }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
    <path d="M24 44V22" />
    <path d="M24 26c0-8 6-13 15-13 0 9-6 13-15 13Z" fill={`${color}33`} />
    <path d="M24 22c0-7-5-11-13-11 0 8 5 11 13 11Z" fill={`${color}22`} />
    <path d="M14 44h20" />
  </svg>
);

export const ScionMark: React.FC<{ size?: number; delay?: number; color?: string }> = ({
  size = 80,
  delay = 0,
  color = C.neon,
}) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, delay, 16);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: size * 0.22,
        opacity: e,
        translate: `0px ${(1 - e) * 16}px`,
      }}
    >
      <div style={{ filter: `drop-shadow(0 0 ${size * 0.2}px ${color}88)` }}>
        <Sprout size={size * 1.05} color={color} />
      </div>
      <span
        style={{
          fontFamily: F.bold,
          fontSize: size,
          color: C.white,
          letterSpacing: -1,
          textShadow: textGlow(color, 0.7),
        }}
      >
        Scion
      </span>
    </div>
  );
};

export const GitTag: React.FC<{ size?: number; delay?: number; color?: string }> = ({
  size = 60,
  delay = 0,
  color = GIT_LIGHT,
}) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, delay, 14);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: size * 0.25,
        opacity: e,
        translate: `0px ${(1 - e) * 14}px`,
      }}
    >
      <Icon name="branch" size={size} color={color} strokeWidth={1.8} />
      <span style={{ fontFamily: F.mono, fontSize: size * 0.95, color, fontWeight: 700 }}>git</span>
    </div>
  );
};

export const Plane: React.FC<{ size?: number; color?: string }> = ({ size = 80, color = C.gray }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" fill="none" stroke={color} strokeWidth={2.4} strokeLinejoin="round">
    <path d="M44 24c0-2-2-3-4-3H30L19 5h-5l6 16H11l-4-5H3l3 8-3 8h4l4-5h9l-6 16h5l11-16h10c2 0 4-1 4-3Z" fill={`${color}22`} />
  </svg>
);

export const WifiOff: React.FC<{ size?: number; color?: string }> = ({ size = 40, color = C.danger }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
    <path d="M2 8.5a15 15 0 0 1 20 0" opacity={0.5} />
    <path d="M5.5 12a10 10 0 0 1 13 0" opacity={0.5} />
    <path d="M9 15.5a5 5 0 0 1 6 0" opacity={0.5} />
    <circle cx="12" cy="19" r="1.2" fill={color} />
    <path d="M3 3l18 18" />
  </svg>
);

export const Laptop: React.FC<{ width?: number; color?: string; children?: React.ReactNode }> = ({
  width = 360,
  color = GIT_LIGHT,
  children,
}) => {
  const h = width * 0.62;
  return (
    <div style={{ width, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div
        style={{
          width: width * 0.86,
          height: h,
          borderRadius: 14,
          border: `3px solid ${color}`,
          background: C.bgDeep,
          padding: 14,
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {children}
      </div>
      <div
        style={{
          width,
          height: 16,
          borderRadius: "0 0 14px 14px",
          background: color,
          opacity: 0.85,
        }}
      />
    </div>
  );
};

/** A server / node box with an icon and a label: the brick every
 * architecture diagram in this film is made of. */
export const NodeBox: React.FC<{
  label: string;
  sub?: string;
  icon?: IconName;
  color?: string;
  width?: number;
  height?: number;
  lit?: number;
  dim?: number;
  size?: number;
  style?: React.CSSProperties;
}> = ({ label, sub, icon, color = C.teal, width = 240, height, lit = 0, dim = 0, size = 26, style }) => (
  <div
    style={{
      width,
      height,
      boxSizing: "border-box",
      padding: "16px 18px",
      borderRadius: 16,
      background: lit > 0 ? `${color}1f` : C.panelSoft,
      border: `2px solid ${color}${lit > 0 ? "ff" : "88"}`,
      boxShadow: lit > 0 ? glow(color, 0.5 * lit) : "none",
      display: "flex",
      alignItems: "center",
      gap: 14,
      opacity: 1 - dim * 0.6,
      ...style,
    }}
  >
    {icon ? <Icon name={icon} size={size * 1.5} color={color} strokeWidth={1.7} /> : null}
    <div style={{ minWidth: 0 }}>
      <div style={{ fontFamily: F.bold, fontSize: size, color: C.white, whiteSpace: "nowrap" }}>{label}</div>
      {sub ? (
        <div style={{ fontFamily: F.mono, fontSize: size * 0.7, color: C.gray, marginTop: 4, whiteSpace: "nowrap" }}>
          {sub}
        </div>
      ) : null}
    </div>
  </div>
);

/** Small source line pinned to the bottom of a scene. */
export const SourceLine: React.FC<{ children: React.ReactNode; opacity?: number }> = ({ children, opacity = 1 }) => (
  <div
    style={{
      position: "absolute",
      bottom: 34,
      right: 60,
      fontFamily: F.mono,
      fontSize: 18,
      color: C.gray,
      opacity: opacity * 0.75,
    }}
  >
    {children}
  </div>
);
