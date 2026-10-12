import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type TranscriptRow = {
  role: "system" | "user" | "assistant" | "tool";
  text: string;
  at?: number;
  /** Chip on the right edge — what changed, which turn. */
  tag?: string;
  /** Lock icon: fixed for the whole session. */
  pinned?: boolean;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const ROLE_TINT: Record<TranscriptRow["role"], string> = {
  system: C.neon,
  user: C.white,
  assistant: C.teal,
  tool: C.gray,
};

/**
 * An agent session as its transcript: role-tagged rows in the order they
 * happened, system messages included.
 *
 * `ChatUI` is the product surface a person sees, with no system prompt in
 * it; `TokenStream` is one generation. This is the harness's view — the place
 * where *when* an instruction arrived is visible, because a system row sits at
 * the turn it was added, not only at the top. `highlight` rings rows at
 * `highlightAt`; everything else is dimmed by `dimOthers`.
 */
export const Transcript: React.FC<{
  rows: TranscriptRow[];
  title?: string;
  highlight?: number[];
  highlightAt?: number;
  dimOthers?: number;
  width?: number;
  rowHeight?: number;
  size?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  rows,
  title = "transcript",
  highlight = [],
  highlightAt = 0,
  dimOthers = 0.4,
  width = 1100,
  rowHeight = 86,
  size = 28,
  accent = C.neon,
  delay = 0,
  stagger = 6,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const hl = highlight.length ? interpolate(frame, [highlightAt, highlightAt + 12], [0, 1], clamp) : 0;

  return (
    <div
      style={{
        width,
        borderRadius: 20,
        border: `1px solid ${C.teal}55`,
        background: `linear-gradient(170deg, ${C.panel}e6, ${C.bg}f2)`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
        overflow: "hidden",
        ...style,
      }}
    >
      <div style={{ padding: "14px 26px", borderBottom: `1px solid ${C.teal}33`, fontFamily: F.mono, fontSize: 22, color: C.gray }}>
        {title}
      </div>
      <div style={{ padding: "12px 18px", display: "flex", flexDirection: "column", gap: 8 }}>
        {rows.map((row, i) => {
          const at = row.at ?? delay + 8 + i * stagger;
          const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
          const isHl = highlight.includes(i);
          const tint = ROLE_TINT[row.role];
          const sys = row.role === "system";
          return (
            <div
              key={i}
              style={{
                height: rowHeight,
                display: "flex",
                alignItems: "center",
                gap: 20,
                padding: "0 18px",
                borderRadius: 12,
                background: sys ? `${accent}10` : "transparent",
                border: `1px solid ${isHl && hl > 0 ? accent : sys ? `${accent}55` : "transparent"}`,
                boxShadow: isHl ? glow(accent, hl * 0.9) : "none",
                opacity: e * (highlight.length && !isHl ? 1 - hl * (1 - dimOthers) : 1),
                translate: `0px ${(1 - e) * 18}px`,
              }}
            >
              <span
                style={{
                  width: 130,
                  flexShrink: 0,
                  fontFamily: F.mono,
                  fontSize: size * 0.7,
                  color: tint,
                  letterSpacing: 1,
                  textTransform: "uppercase",
                }}
              >
                {row.role}
              </span>
              <span style={{ fontFamily: sys ? F.bold : F.regular, fontSize: size, color: sys ? C.white : C.gray, flex: 1, whiteSpace: "nowrap" }}>
                {row.text}
              </span>
              {row.pinned ? <Icon name="lock" size={size} color={C.gray} /> : null}
              {row.tag ? (
                <span
                  style={{
                    fontFamily: F.mono,
                    fontSize: size * 0.68,
                    color: C.bg,
                    background: accent,
                    padding: "3px 12px",
                    borderRadius: 8,
                    whiteSpace: "nowrap",
                  }}
                >
                  {row.tag}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
