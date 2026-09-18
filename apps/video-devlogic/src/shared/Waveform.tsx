import React from "react";
import { random, useCurrentFrame } from "remotion";
import { C } from "./theme";

/**
 * Animated speech waveform — the visual signature of the whole video.
 * `robotic` gives a stepped, mechanical profile (old-school TTS),
 * the default gives an organic, human-sounding envelope.
 */
export const Waveform: React.FC<{
  bars?: number;
  width?: number | string;
  height?: number;
  color?: string;
  amplitude?: number;
  speed?: number;
  seed?: string;
  robotic?: boolean;
  gap?: number;
  glowStrength?: number;
  style?: React.CSSProperties;
}> = ({
  bars = 64,
  width = "100%",
  height = 160,
  color = C.neon,
  amplitude = 1,
  speed = 1,
  seed = "wave",
  robotic = false,
  gap = 6,
  glowStrength = 1,
  style,
}) => {
  const frame = useCurrentFrame();
  const t = frame / 30;

  return (
    <div
      style={{
        width,
        height,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap,
        ...style,
      }}
    >
      {new Array(bars).fill(0).map((_, i) => {
        const base = random(`${seed}-${i}`);
        // falls off towards the edges so the shape reads as a "clip"
        const edge = Math.sin((i / (bars - 1)) * Math.PI) ** 0.55;
        const v = robotic
          ? 0.22 + Math.round(base * 3) / 8
          : 0.08 +
            base * 0.4 +
            0.52 *
              Math.abs(Math.sin(t * speed * 2.2 + i * 0.26)) *
              (0.35 + 0.65 * base);
        const h = Math.max(3, v * edge * amplitude * height);

        return (
          <div
            key={i}
            style={{
              flex: 1,
              height: h,
              borderRadius: robotic ? 0 : 999,
              background: `linear-gradient(180deg, ${color} 0%, ${color}88 100%)`,
              boxShadow: `0 0 ${10 * glowStrength}px ${color}66`,
            }}
          />
        );
      })}
    </div>
  );
};
