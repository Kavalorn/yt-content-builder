import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type LaneSpan = {
  /** Start and end in domain units along the shared axis. */
  from: number;
  to: number;
  label?: string;
  accent?: string;
  /** Frame this span is drawn. Defaults to its stagger slot. */
  at?: number;
  /** Outline only — planned, not done. */
  ghost?: boolean;
};

export type ScheduleLane = {
  label: string;
  sub?: string;
  spans: LaneSpan[];
  accent?: string;
};

/**
 * Several activities on one shared axis, so the viewer can see which of them
 * are running at the same time.
 *
 * `TimeRuler` has one track and therefore cannot state an overlap at all;
 * `CalendarStrip` is a single row of named months; `TrackLanes` has the right
 * stacked shape but it is a DAW surface — its lanes carry pan, mute and solo,
 * and its regions read as audio clips, which drags a recording-studio meaning
 * into any diagram that borrows it. What is left over, and what this draws, is
 * the plain schedule claim: these bars, this axis, and the vertical slice where
 * two of them are true at once. `overlap` is a first-class band for exactly
 * that slice, because in every film that needs this chart the overlap is the
 * argument and the bars are only its evidence.
 */
export const ScheduleLanes: React.FC<{
  lanes: ScheduleLane[];
  /** Length of the axis in domain units. Spans are positioned inside it. */
  span: number;
  /** Evenly spaced captions under the axis. */
  ticks?: string[];
  /**
   * Vertical band, and the frame it lands on. Defaults to every lane; pass
   * `lanes` (indices) to cover only the ones the overlap actually describes —
   * painting it behind an unrelated lane reads as a stray box, not a claim.
   */
  overlap?: { from: number; to: number; label?: string; at?: number; lanes?: number[] };
  width?: number;
  laneHeight?: number;
  labelWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  lanes,
  span,
  ticks = [],
  overlap,
  width = 1520,
  laneHeight = 76,
  labelWidth = 300,
  accent = C.neon,
  delay = 0,
  stagger = 12,
  style,
}) => {
  const frame = useCurrentFrame();
  const trackW = width - labelWidth;
  const gap = 16;
  const bodyH = lanes.length * laneHeight + (lanes.length - 1) * gap;
  const x = (v: number) => (v / span) * trackW;

  const overlapAt = overlap?.at ?? delay + lanes.length * stagger + 18;
  const overlapP = interpolate(frame, [overlapAt, overlapAt + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const overlapLanes = overlap?.lanes ?? lanes.map((_, i) => i);
  const overlapMinLane = Math.min(...overlapLanes);
  const overlapMaxLane = Math.max(...overlapLanes);
  const overlapTop = overlapMinLane * (laneHeight + gap) - 14;
  const overlapBottom = overlapMaxLane * (laneHeight + gap) + laneHeight + 14;

  return (
    <div style={{ width, ...style }}>
      <div style={{ position: "relative", height: bodyH }}>
        {/* The band goes under the bars: it is a reading of them, not a layer
            painted on top that hides which bar is where. */}
        {overlap && overlapP > 0 ? (
          <div
            style={{
              position: "absolute",
              left: labelWidth + x(overlap.from),
              width: x(overlap.to) - x(overlap.from),
              top: overlapTop,
              height: overlapBottom - overlapTop,
              borderRadius: 10,
              background: `${accent}14`,
              border: `1px dashed ${accent}77`,
              opacity: overlapP,
            }}
          />
        ) : null}

        {lanes.map((lane, li) => {
          const laneDelay = delay + li * stagger;
          const enter = interpolate(frame, [laneDelay, laneDelay + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          return (
            <div
              key={lane.label}
              style={{
                position: "absolute",
                top: li * (laneHeight + gap),
                left: 0,
                right: 0,
                height: laneHeight,
                display: "flex",
                alignItems: "center",
                opacity: enter,
              }}
            >
              <div style={{ width: labelWidth, paddingRight: 26 }}>
                <div style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>
                  {lane.label}
                </div>
                {lane.sub ? (
                  <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, marginTop: 4 }}>
                    {lane.sub}
                  </div>
                ) : null}
              </div>

              <div
                style={{
                  position: "relative",
                  width: trackW,
                  height: laneHeight,
                  borderRadius: 8,
                  background: `${C.panel}44`,
                }}
              >
                {lane.spans.map((s, si) => {
                  const c = s.accent ?? lane.accent ?? accent;
                  const at = s.at ?? laneDelay + 6 + si * 8;
                  const grow = interpolate(frame, [at, at + 18], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EASE,
                  });
                  const full = x(s.to) - x(s.from);
                  return (
                    <div
                      key={`${s.label ?? "span"}-${s.from}`}
                      style={{
                        position: "absolute",
                        left: x(s.from),
                        top: 10,
                        height: laneHeight - 20,
                        width: full * grow,
                        borderRadius: 7,
                        overflow: "hidden",
                        background: s.ghost ? "transparent" : `${c}2e`,
                        border: `1px ${s.ghost ? "dashed" : "solid"} ${c}${s.ghost ? "88" : "aa"}`,
                        display: "flex",
                        alignItems: "center",
                        paddingLeft: 18,
                      }}
                    >
                      {s.label ? (
                        <span
                          style={{
                            fontFamily: F.mono,
                            fontSize: 22,
                            color: s.ghost ? C.gray : C.white,
                            whiteSpace: "nowrap",
                            opacity: interpolate(grow, [0.55, 0.9], [0, 1], {
                              extrapolateLeft: "clamp",
                              extrapolateRight: "clamp",
                            }),
                          }}
                        >
                          {s.label}
                        </span>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}

        {overlap?.label && overlapP > 0 ? (
          <div
            style={{
              position: "absolute",
              left: labelWidth + x(overlap.from),
              width: x(overlap.to) - x(overlap.from),
              top: bodyH + 22,
              textAlign: "center",
              fontFamily: F.bold,
              fontSize: 26,
              color: accent,
              opacity: overlapP,
            }}
          >
            {overlap.label}
          </div>
        ) : null}
      </div>

      {ticks.length > 0 ? (
        <div
          style={{
            marginLeft: labelWidth,
            width: trackW,
            marginTop: overlap?.label ? 74 : 20,
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          {ticks.map((t) => (
            <span key={t} style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>
              {t}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
};
