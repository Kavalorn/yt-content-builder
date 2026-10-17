import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type NamePart = {
  text: string;
  /** What this segment means. A part with a caption is "decoded" at `at`. */
  caption?: string;
  sub?: string;
  accent?: string;
  at?: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A model name read like a part number: the string as one line of mono type,
 * then the segments that carry meaning ("24B", "A2B") pulled apart from the
 * rest, lit, underlined, and given what they stand for underneath.
 *
 * `Title` / `Highlight` can underline a word, but the claim here is that the
 * name itself is a spec sheet — so the rest of the string stays on screen,
 * greyed, and every decoded segment keeps its exact place in it. The viewer
 * learns to read the next name they meet ("35B-A3B") without being told.
 */
export const ModelName: React.FC<{
  parts: NamePart[];
  size?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ parts, size = 120, accent = C.neon, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const inP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const firstAt = Math.min(...parts.filter((p) => p.caption).map((p) => p.at ?? delay + 20));
  const dim = interpolate(frame, [firstAt, firstAt + 12], [0, 1], clamp);

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        opacity: inP,
        translate: `0 ${(1 - inP) * 18}px`,
        paddingBottom: size * 1.05,
        ...style,
      }}
    >
      {parts.map((p, i) => {
        const tint = p.accent ?? accent;
        const at = p.at ?? delay + 20;
        const d = p.caption ? interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE }) : 0;
        const color = p.caption
          ? d > 0.3
            ? tint
            : C.white
          : `rgba(255,255,255,${1 - dim * 0.62})`;
        return (
          <div
            key={i}
            style={{
              position: "relative",
              marginLeft: d * size * 0.22,
              marginRight: d * size * 0.22,
            }}
          >
            <span
              style={{
                fontFamily: F.mono,
                fontWeight: 700,
                fontSize: size,
                lineHeight: 1.1,
                color,
                textShadow: d > 0.3 ? textGlow(tint, d) : "none",
                whiteSpace: "pre",
              }}
            >
              {p.text}
            </span>
            {p.caption ? (
              <>
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: size * 1.14,
                    height: 5,
                    borderRadius: 3,
                    background: tint,
                    boxShadow: glow(tint, 0.8),
                    transformOrigin: "left center",
                    scale: `${d} 1`,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: size * 1.3,
                    translate: `-50% ${(1 - d) * 14}px`,
                    opacity: d,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                    whiteSpace: "nowrap",
                  }}
                >
                  <span style={{ fontFamily: F.bold, fontSize: size * 0.36, color: tint }}>{p.caption}</span>
                  {p.sub ? (
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: size * 0.2,
                        color: C.gray,
                        letterSpacing: 2,
                        textTransform: "uppercase",
                      }}
                    >
                      {p.sub}
                    </span>
                  ) : null}
                </div>
              </>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
