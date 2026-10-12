import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, EASE_IO, F, glow } from "../../shared/theme";

/**
 * Weeks of work as a row of calendar cells that light up one by one, then
 * fold into a single prompt line — "a project that took weeks, from one
 * prompt". Used twice in this film (act 1 and act 3) with different prompts.
 */
export const PromptCollapse: React.FC<{
  weeks?: number;
  weeksLabel?: string;
  litFrom: number;
  litTo: number;
  collapseAt: number;
  prompt: string;
  promptLabel?: string;
  typeAt?: number;
  cps?: number;
  width?: number;
  accent?: string;
  delay?: number;
}> = ({
  weeks = 12,
  weeksLabel = "WEEKS · MONTHS",
  litFrom,
  litTo,
  collapseAt,
  prompt,
  promptLabel = "ONE PROMPT",
  typeAt,
  cps = 38,
  width = 1500,
  accent = C.neon,
  delay = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const fold = interpolate(frame, [collapseAt, collapseAt + 16], [0, 1], { ...clamp, easing: EASE_IO });
  const open = interpolate(frame, [collapseAt + 8, collapseAt + 22], [0, 1], { ...clamp, easing: EASE });
  const start = typeAt ?? collapseAt + 16;
  const chars = Math.max(0, Math.floor(((frame - start) * cps) / fps));
  const typed = prompt.slice(0, chars);
  const caret = Math.floor(frame / 15) % 2 === 0 || chars < prompt.length;
  const gap = 10;
  const cellW = (width - gap * (weeks - 1)) / weeks;

  return (
    <div style={{ position: "relative", width, height: 170, opacity: enter }}>
      {/* the weeks */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: 1 - fold,
          transform: `scaleX(${1 - 0.9 * fold})`,
          transformOrigin: "left center",
        }}
      >
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 3,
            color: C.gray,
            marginBottom: 16,
          }}
        >
          {weeksLabel}
        </div>
        <div style={{ display: "flex", gap }}>
          {Array.from({ length: weeks }, (_, i) => {
            const at = litFrom + ((litTo - litFrom) * i) / weeks;
            const on = interpolate(frame, [at, at + 6], [0, 1], clamp);
            return (
              <div
                key={i}
                style={{
                  width: cellW,
                  height: 110,
                  borderRadius: 12,
                  border: `1.5px solid ${on > 0 ? C.teal : `${C.gray}44`}`,
                  background: on > 0 ? `${C.teal}${on > 0.5 ? "55" : "22"}` : `${C.panel}88`,
                  display: "flex",
                  alignItems: "flex-end",
                  padding: 12,
                  fontFamily: F.mono,
                  fontSize: 18,
                  color: on > 0.5 ? C.white : C.gray,
                }}
              >
                W{i + 1}
              </div>
            );
          })}
        </div>
      </div>

      {/* the prompt */}
      {open > 0 ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            opacity: open,
            transform: `scaleX(${0.4 + 0.6 * open})`,
            transformOrigin: "left center",
          }}
        >
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 3,
              color: accent,
              marginBottom: 16,
            }}
          >
            {promptLabel}
          </div>
          <div
            style={{
              height: 110,
              borderRadius: 18,
              border: `2px solid ${accent}`,
              background: "rgba(26, 30, 35, 0.92)",
              boxShadow: glow(accent, 0.7),
              display: "flex",
              alignItems: "center",
              padding: "0 36px",
              gap: 20,
              fontFamily: F.mono,
              fontSize: 38,
              color: C.white,
              whiteSpace: "nowrap",
              overflow: "hidden",
            }}
          >
            <span style={{ color: accent }}>›</span>
            <span>{typed}</span>
            <span
              style={{
                width: 18,
                height: 44,
                background: accent,
                opacity: caret ? 0.9 : 0,
                marginLeft: -12,
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
};
