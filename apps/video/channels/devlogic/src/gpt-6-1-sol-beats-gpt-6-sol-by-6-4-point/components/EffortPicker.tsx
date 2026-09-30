import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, useEnter } from "../../shared/theme";

/**
 * The reasoning-effort setting as the control it is in an API playground:
 * a segmented picker whose selection steps discretely (`steps[k]` is the
 * frame option `k` becomes selected), with a "thinking time" bar underneath
 * that stretches with the selection.
 */
export const EffortPicker: React.FC<{
  options?: string[];
  steps: number[];
  label?: string;
  thinkLabel?: string;
  accent?: string;
  delay?: number;
  width?: number;
}> = ({
  options = ["low", "medium", "high", "max"],
  steps,
  label = "reasoning_effort",
  thinkLabel = "thinking time",
  accent = C.neon,
  delay = 0,
  width = 1200,
}) => {
  const frame = useCurrentFrame();
  const e = useEnter(delay, 14);
  let sel = 0;
  steps.forEach((t, k) => {
    if (frame >= t) sel = k;
  });
  const barTarget = (sel + 1) / options.length;
  const lastStep = steps[sel] ?? delay;
  const prevTarget = sel === 0 ? 0 : sel / options.length;
  const bar =
    prevTarget +
    (barTarget - prevTarget) *
      interpolate(frame, [lastStep, lastStep + 12], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASE,
      });

  return (
    <div style={{ width, opacity: e, translate: `0 ${(1 - e) * 20}px` }}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 26,
          color: C.gray,
          marginBottom: 16,
          letterSpacing: 1,
        }}
      >
        {label}
      </div>
      <div
        style={{
          display: "flex",
          padding: 8,
          gap: 8,
          borderRadius: 18,
          background: C.panel,
          border: `1px solid ${C.gray}33`,
        }}
      >
        {options.map((o, k) => {
          const on = k === sel && frame >= (steps[0] ?? 0);
          return (
            <div
              key={o}
              style={{
                flex: 1,
                height: 84,
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 36,
                color: on ? C.bg : C.gray,
                background: on ? accent : "transparent",
                boxShadow: on ? glow(accent, 0.8) : "none",
              }}
            >
              {o}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 30 }}>
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 22,
            color: C.gray,
            letterSpacing: 2,
            textTransform: "uppercase",
            whiteSpace: "nowrap",
            width: 230,
          }}
        >
          {thinkLabel}
        </span>
        <div style={{ flex: 1, height: 22, borderRadius: 11, background: `${C.panel}aa`, overflow: "hidden" }}>
          <div
            style={{
              width: "100%",
              height: "100%",
              borderRadius: 11,
              background: `linear-gradient(90deg, ${C.teal}, ${accent})`,
              transformOrigin: "left center",
              scale: `${frame >= (steps[0] ?? 0) ? bar : 0} 1`,
            }}
          />
        </div>
      </div>
    </div>
  );
};
