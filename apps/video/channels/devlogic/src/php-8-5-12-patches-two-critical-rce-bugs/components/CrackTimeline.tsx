import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";

export type CrackNode = {
  /** Position along the rail, 0 … 1. */
  x: number;
  date: string;
  label: string;
  at: number;
};

/**
 * The disclosure story compressed to a single rail: a horizontal line drawn
 * left to right, and dated nodes that each snap on with a jagged crack glyph —
 * the recurring visual of a process coming apart. Used for the Act 1 teaser
 * and nowhere else, so it stays with the video.
 */
export const CrackTimeline: React.FC<{
  nodes: CrackNode[];
  drawAt: number;
  width?: number;
}> = ({ nodes, drawAt, width = 1500 }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const draw = interpolate(frame, [drawAt, drawAt + 24], [0, 1], { ...clamp, easing: EASE_IO });
  const railY = 180;

  return (
    <div style={{ position: "relative", width, height: 320 }}>
      <svg width={width} height={320} style={{ position: "absolute", inset: 0 }}>
        <line
          x1={0}
          y1={railY}
          x2={width * draw}
          y2={railY}
          stroke={C.teal}
          strokeWidth={3}
        />
      </svg>

      {nodes.map((n) => {
        const e = interpolate(frame, [n.at, n.at + 16], [0, 1], { ...clamp, easing: EASE });
        const px = n.x * width;
        return (
          <div key={n.date} style={{ position: "absolute", left: px, top: 0, opacity: e }}>
            {/* crack glyph */}
            <svg
              width={44}
              height={60}
              style={{ position: "absolute", left: -22, top: railY - 30 }}
            >
              <path
                d="M22 2 L13 24 L27 30 L11 58"
                fill="none"
                stroke={C.danger}
                strokeWidth={3}
                strokeLinejoin="round"
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0 0 8px ${C.danger}aa)` }}
              />
            </svg>
            <div
              style={{
                position: "absolute",
                left: -12,
                top: railY - 6,
                width: 12,
                height: 12,
                borderRadius: 6,
                background: C.danger,
                boxShadow: glow(C.danger, 0.8),
              }}
            />
            <div
              style={{
                position: "absolute",
                left: -120,
                top: railY + 30,
                width: 240,
                textAlign: "center",
                translate: `0px ${interpolate(e, [0, 1], [12, 0])}px`,
              }}
            >
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 22,
                  color: C.white,
                  textShadow: textGlow(C.danger, 0.4),
                }}
              >
                {n.date}
              </div>
              <div style={{ fontFamily: F.regular, fontSize: 18, color: C.gray, marginTop: 6 }}>
                {n.label}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
