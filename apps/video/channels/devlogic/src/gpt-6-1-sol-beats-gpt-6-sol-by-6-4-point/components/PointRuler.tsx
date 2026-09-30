import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

/**
 * A 0–100 scale with a measuring block of `size` points floating above it —
 * the size of a gain in percentage points, shown against the whole scale
 * without claiming where on it the score sits.
 */
export const PointRuler: React.FC<{
  size: number;
  label: string;
  delay?: number;
  blockAt?: number;
  strong?: number;
  width?: number;
  accent?: string;
}> = ({ size, label, delay = 0, blockAt, strong = 0, width = 1500, accent = C.neon }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const rule = interpolate(frame, [delay, delay + 22], [0, 1], { ...clamp, easing: EASE });
  const bAt = blockAt ?? delay + 24;
  const block = interpolate(frame, [bAt, bAt + 14], [0, 1], { ...clamp, easing: EASE });
  const bw = (size / 100) * width;

  return (
    <div style={{ position: "relative", width, height: 330 }}>
      <div
        style={{
          position: "absolute",
          left: width * 0.62,
          top: 0,
          width: bw,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          opacity: block,
          translate: `0 ${(1 - block) * -24}px`,
        }}
      >
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 64,
            color: accent,
            textShadow: textGlow(accent, 0.8 + strong),
            whiteSpace: "nowrap",
            marginBottom: 14,
          }}
        >
          {label}
        </span>
        <div
          style={{
            width: bw,
            height: 110,
            borderRadius: 6,
            background: `${accent}cc`,
            boxShadow: glow(accent, 0.8 + strong * 1.2),
          }}
        />
      </div>

      <div style={{ position: "absolute", left: 0, top: 230, width, height: 60 }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width,
            height: 3,
            background: C.gray,
            transformOrigin: "left center",
            scale: `${rule} 1`,
          }}
        />
        {Array.from({ length: 101 }, (_, i) => {
          const major = i % 10 === 0;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: (i / 100) * width - 1,
                top: 0,
                width: 2,
                height: major ? 26 : 12,
                background: major ? C.gray : `${C.gray}77`,
                opacity: rule >= i / 100 ? 1 : 0,
              }}
            />
          );
        })}
        {[0, 50, 100].map((v) => (
          <div
            key={v}
            style={{
              position: "absolute",
              left: (v / 100) * width,
              top: 36,
              translate: "-50% 0",
              fontFamily: F.mono,
              fontSize: 24,
              color: C.gray,
              opacity: rule,
            }}
          >
            {v}
          </div>
        ))}
      </div>
    </div>
  );
};
