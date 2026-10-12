import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";

/**
 * Output against review, as two bars on one scale: what the agents produced
 * fills fast, what people have reviewed crawls, and the hatched stretch
 * between the two ends is the backlog. No figures — the source gives none.
 */
export const ReviewLag: React.FC<{
  at: number;
  /** Frames the produced bar takes to fill. */
  over?: number;
  /** Where the reviewed bar ends up (0–1 of the produced bar). */
  reviewed?: number;
  producedLabel?: string;
  reviewedLabel?: string;
  backlogLabel?: string;
  backlogAt?: number;
  width?: number;
  accent?: string;
}> = ({
  at,
  over = 60,
  reviewed = 0.14,
  producedLabel = "PRODUCED",
  reviewedLabel = "REVIEWED",
  backlogLabel,
  backlogAt,
  width = 1200,
  accent = C.neon,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const p = interpolate(frame, [at + 6, at + 6 + over], [0, 1], { ...clamp, easing: EASE });
  const r = interpolate(frame, [at + 6, at + 6 + over * 2.5], [0, reviewed], clamp);
  const bAt = backlogAt ?? at + over;
  const b = interpolate(frame, [bAt, bAt + 16], [0, 1], { ...clamp, easing: EASE });
  const labelW = 220;
  const track = width - labelW;
  const row = (label: string, fill: number, color: string, lit: boolean) => (
    <div style={{ display: "flex", alignItems: "center" }}>
      <div style={{ width: labelW, fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: lit ? color : C.gray }}>
        {label}
      </div>
      <div style={{ position: "relative", width: track, height: 54, borderRadius: 10, background: `${C.panel}aa` }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: `${fill * 100}%`,
            borderRadius: 10,
            background: lit ? `linear-gradient(90deg, ${C.teal}, ${color})` : `${color}88`,
            boxShadow: lit ? glow(color, 0.6) : "none",
          }}
        />
      </div>
    </div>
  );

  return (
    <div style={{ width, opacity: enter, display: "flex", flexDirection: "column", gap: 22 }}>
      {row(producedLabel, p, accent, true)}
      <div style={{ position: "relative" }}>
        {row(reviewedLabel, r, C.gray, false)}
        {backlogLabel && b > 0 ? (
          <div
            style={{
              position: "absolute",
              left: labelW + track * reviewed + 8,
              right: 0,
              top: 0,
              height: 54,
              borderRadius: 10,
              opacity: b,
              border: `1.5px dashed ${C.danger}aa`,
              background: `repeating-linear-gradient(135deg, ${C.danger}22 0 10px, transparent 10px 20px)`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 3,
              color: C.danger,
            }}
          >
            {backlogLabel}
          </div>
        ) : null}
      </div>
    </div>
  );
};
