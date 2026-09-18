import React from "react";
import { Interactive, interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

const rise = (frame: number, delay: number, distance = 26) => ({
  opacity: interpolate(frame, [delay, delay + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  }),
  translate: `0px ${interpolate(frame, [delay, delay + 18], [distance, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  })}px`,
});

/** Small uppercase eyebrow label with a neon tick. */
export const Kicker: React.FC<{
  children: React.ReactNode;
  delay?: number;
  accent?: string;
}> = ({ children, delay = 0, accent = C.neon }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        fontFamily: F.regular,
        fontSize: 22,
        letterSpacing: 6,
        textTransform: "uppercase",
        color: accent,
        ...rise(frame, delay, 12),
      }}
    >
      <span
        style={{
          width: interpolate(frame, [delay, delay + 20], [0, 46], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
          height: 2,
          background: accent,
          boxShadow: `0 0 12px ${accent}`,
        }}
      />
      {children}
    </div>
  );
};

/** Primary headline. */
export const Title: React.FC<{
  children: React.ReactNode;
  delay?: number;
  size?: number;
  accent?: string;
  align?: React.CSSProperties["textAlign"];
  name?: string;
  style?: React.CSSProperties;
}> = ({
  children,
  delay = 0,
  size = 78,
  accent,
  align = "center",
  name = "Title",
  style,
}) => {
  const frame = useCurrentFrame();
  return (
    <Interactive.Div
      name={name}
      style={{
        fontFamily: F.bold,
        fontSize: size,
        lineHeight: 1.08,
        color: accent ?? C.white,
        textAlign: align,
        textShadow: accent ? textGlow(accent) : "0 6px 30px rgba(0,0,0,0.6)",
        ...rise(frame, delay),
        ...style,
      }}
    >
      {children}
    </Interactive.Div>
  );
};

/** Secondary / supporting line. */
export const Sub: React.FC<{
  children: React.ReactNode;
  delay?: number;
  size?: number;
  color?: string;
  align?: React.CSSProperties["textAlign"];
  style?: React.CSSProperties;
}> = ({ children, delay = 0, size = 30, color = C.gray, align = "center", style }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        fontFamily: F.regular,
        fontSize: size,
        lineHeight: 1.4,
        color,
        textAlign: align,
        // Long supporting lines otherwise run to the frame edge at 1920.
        maxWidth: 1480,
        ...rise(frame, delay, 16),
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Inline keyword with a neon wipe-in underline. */
export const Highlight: React.FC<{
  children: React.ReactNode;
  delay?: number;
  accent?: string;
}> = ({ children, delay = 0, accent = C.neon }) => {
  const frame = useCurrentFrame();
  return (
    <span style={{ position: "relative", color: accent, whiteSpace: "nowrap" }}>
      {children}
      <span
        style={{
          position: "absolute",
          left: 0,
          bottom: -8,
          height: 4,
          borderRadius: 4,
          background: accent,
          boxShadow: `0 0 14px ${accent}`,
          width: `${interpolate(frame, [delay, delay + 16], [0, 100], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          })}%`,
        }}
      />
    </span>
  );
};

/** Monospaced technical detail. */
export const Mono: React.FC<{
  children: React.ReactNode;
  delay?: number;
  size?: number;
  color?: string;
  style?: React.CSSProperties;
}> = ({ children, delay = 0, size = 22, color = C.gray, style }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        fontFamily: F.mono,
        fontSize: size,
        letterSpacing: 1,
        color,
        ...rise(frame, delay, 10),
        ...style,
      }}
    >
      {children}
    </div>
  );
};
