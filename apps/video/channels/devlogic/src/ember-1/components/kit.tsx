import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/**
 * Scene-local layout kit for the Ember-1 film. Deliberately not in
 * `src/shared/`: a `Frame` that hard-codes this film's side padding and a
 * `Meter` that assumes this film's two-colour vocabulary are only reusable
 * inside a film that reads tokens the same way. What is shared is in
 * `src/shared/`; this is the ruler the seven act files hold themselves to.
 */

/** Full-frame column with the film's standard side padding. */
export const Frame: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ children, style }) => (
  <AbsoluteFill
    style={{ justifyContent: "center", padding: "0 110px", ...style }}
  >
    {children}
  </AbsoluteFill>
);

/** Vertical breathing room between blocks. */
export const Gap: React.FC<{ h?: number }> = ({ h = 34 }) => (
  <div style={{ height: h }} />
);

export const row: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 30,
};

export const centerRow: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 30,
};

export const column: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: 22,
};

/** Small mono caption — the film's voice for anything technical. */
export const note: React.CSSProperties = {
  fontFamily: F.mono,
  fontSize: 21,
  letterSpacing: 1.4,
  color: C.gray,
};

/** Hairline that wipes in from the left. */
export const Rule: React.FC<{
  delay?: number;
  width?: number | string;
  color?: string;
}> = ({ delay = 0, width = "100%", color = C.teal }) => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{
        width,
        height: 1.5,
        transform: `scaleX(${grow})`,
        transformOrigin: "left center",
        background: `linear-gradient(90deg, ${color}, ${color}00)`,
      }}
    />
  );
};

/**
 * Horizontal meter: a label, a track, and a fill the caller animates by
 * passing `pct`. No motion of its own beyond the entrance, because every
 * claim in this film that uses a meter also has to drive the fill from a
 * narration timestamp (the effort dial, the token cut, the quality tie).
 */
export const Meter: React.FC<{
  label: React.ReactNode;
  pct: number;
  color?: string;
  value?: React.ReactNode;
  width?: number | string;
  height?: number;
  delay?: number;
  track?: string;
  labelWidth?: number;
}> = ({
  label,
  pct,
  color = C.neon,
  value,
  width = "100%",
  height = 44,
  delay = 0,
  track = "#232B33",
  labelWidth = 300,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 22,
        width,
        opacity: enter,
        translate: `0 ${(1 - enter) * 14}px`,
      }}
    >
      <div
        style={{
          width: labelWidth,
          fontFamily: F.bold,
          fontSize: 28,
          color: C.white,
        }}
      >
        {label}
      </div>
      <div
        style={{
          flex: 1,
          height,
          borderRadius: 6,
          background: track,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${Math.max(0, Math.min(1, pct)) * 100}%`,
            height: "100%",
            borderRadius: 6,
            background: `linear-gradient(90deg, ${color}88, ${color})`,
            boxShadow: `0 0 18px ${color}55`,
          }}
        />
      </div>
      <div
        style={{
          width: 230,
          textAlign: "right",
          fontFamily: F.bold,
          fontSize: 30,
          color,
        }}
      >
        {value}
      </div>
    </div>
  );
};