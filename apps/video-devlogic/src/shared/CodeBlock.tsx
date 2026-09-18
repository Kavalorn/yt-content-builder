import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type CodeLine = {
  text: string;
  /** highlight state: bad = red wash, good = neon wash */
  mark?: "bad" | "good";
  /** trailing annotation rendered to the right of the line */
  note?: string;
  indent?: number;
};

/**
 * Syntax-neutral code panel with per-line highlighting and margin notes.
 * Deliberately not a full syntax highlighter — at video scale, colour-coding
 * *which line is the bug* communicates far more than tokenising keywords.
 */
export const CodeBlock: React.FC<{
  lines: CodeLine[];
  title?: string;
  delay?: number;
  /** frame at which the marked lines light up (defaults to just after entry) */
  markAt?: number;
  accent?: string;
  size?: number;
  width?: number | string;
}> = ({
  lines,
  title,
  delay = 0,
  markAt,
  accent = C.neon,
  size = 26,
  width = 1180,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const m = interpolate(
    frame,
    [markAt ?? delay + 16, (markAt ?? delay + 16) + 12],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
  );

  return (
    <div
      style={{
        width,
        borderRadius: 14,
        overflow: "hidden",
        background: "#0B1016",
        border: `1px solid ${accent}22`,
        boxShadow: "0 30px 90px rgba(0,0,0,0.6)",
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [22, 0])}px`,
      }}
    >
      {title ? (
        <div
          style={{
            padding: "13px 22px",
            background: C.panel,
            borderBottom: `1px solid ${accent}1a`,
            fontFamily: F.mono,
            fontSize: 17,
            letterSpacing: 1.5,
            color: C.gray,
          }}
        >
          {title}
        </div>
      ) : null}

      <div style={{ padding: "18px 0" }}>
        {lines.map((l, i) => {
          const wash =
            l.mark === "bad"
              ? `rgba(255,107,107,${0.14 * m})`
              : l.mark === "good"
                ? `rgba(21,242,214,${0.11 * m})`
                : "transparent";
          const bar =
            l.mark === "bad" ? C.danger : l.mark === "good" ? C.neon : null;

          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "5px 26px",
                background: wash,
                borderLeft: bar
                  ? `3px solid ${bar}${Math.round(m * 255)
                      .toString(16)
                      .padStart(2, "0")}`
                  : "3px solid transparent",
              }}
            >
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: size,
                  lineHeight: 1.5,
                  whiteSpace: "pre",
                  color: l.mark === "bad" ? "#FFD9D9" : C.white,
                  opacity: l.mark ? 1 : 0.72,
                }}
              >
                {" ".repeat((l.indent ?? 0) * 2)}
                {l.text}
              </span>
              {l.note ? (
                <span
                  style={{
                    fontFamily: F.mono,
                    fontSize: size * 0.72,
                    letterSpacing: 1,
                    color: bar ?? C.gray,
                    opacity: m,
                    border: `1px solid ${(bar ?? C.gray) + "55"}`,
                    borderRadius: 5,
                    padding: "2px 9px",
                    boxShadow: bar ? glow(bar, 0.4) : undefined,
                    whiteSpace: "nowrap",
                  }}
                >
                  {l.note}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
