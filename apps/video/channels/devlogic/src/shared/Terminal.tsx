import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/** Code / prompt window with a character-by-character typing reveal. */
export const Terminal: React.FC<{
  title?: string;
  lines: string[];
  delay?: number;
  typeAt?: number;
  cps?: number;
  accent?: string;
  width?: number | string;
  fontSize?: number;
  promptSymbol?: string;
}> = ({
  title = "terminal",
  lines,
  delay = 0,
  typeAt,
  cps = 26,
  accent = C.neon,
  width = 820,
  fontSize = 26,
  promptSymbol = "$",
}) => {
  const frame = useCurrentFrame();
  const start = typeAt ?? delay + 12;
  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const typed = Math.max(0, ((frame - start) / 30) * cps);
  let consumed = 0;

  return (
    <div
      style={{
        width,
        borderRadius: 18,
        overflow: "hidden",
        border: `1px solid ${accent}44`,
        background: `linear-gradient(160deg, rgba(26,30,35,0.97), rgba(18,22,26,0.97))`,
        boxShadow: `0 26px 70px rgba(0,0,0,0.6), 0 0 50px ${accent}18`,
        opacity: appear,
        translate: `0px ${(1 - appear) * 24}px`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "16px 22px",
          background: `${C.panel}aa`,
          borderBottom: `1px solid ${accent}22`,
        }}
      >
        {[C.danger, "#F2C14E", accent].map((c) => (
          <div
            key={c}
            style={{
              width: 12,
              height: 12,
              borderRadius: "50%",
              background: `${c}bb`,
            }}
          />
        ))}
        <div
          style={{
            marginLeft: 12,
            fontFamily: F.mono,
            fontSize: 20,
            color: C.gray,
          }}
        >
          {title}
        </div>
      </div>

      <div style={{ padding: "28px 30px", display: "flex", flexDirection: "column", gap: 12 }}>
        {lines.map((line, i) => {
          const visible = Math.max(0, Math.min(line.length, typed - consumed));
          consumed += line.length + 6;
          const isComment = line.startsWith("#");
          const showCursor = visible > 0 && visible < line.length;

          return (
            <div
              key={i}
              style={{
                fontFamily: F.mono,
                fontSize,
                lineHeight: 1.5,
                color: isComment ? C.gray : C.white,
                whiteSpace: "pre-wrap",
                minHeight: fontSize * 1.5,
              }}
            >
              {visible > 0 && !isComment && i === 0 ? (
                <span style={{ color: accent, marginRight: 12 }}>
                  {promptSymbol}
                </span>
              ) : null}
              {line.slice(0, Math.floor(visible))}
              {showCursor ? (
                <span
                  style={{
                    display: "inline-block",
                    width: fontSize * 0.55,
                    height: fontSize,
                    marginLeft: 2,
                    verticalAlign: "-3px",
                    background: accent,
                    opacity: Math.floor(frame / 8) % 2 === 0 ? 1 : 0.25,
                  }}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
