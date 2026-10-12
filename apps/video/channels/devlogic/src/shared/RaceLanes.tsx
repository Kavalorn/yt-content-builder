import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type RaceLane = {
  label: string;
  sub?: string;
  /** Relative time to finish; the fastest lane is usually 1. */
  time: number;
  /** Figure printed at the lane's end — "1×", "35× slower". */
  display?: string;
  accent?: string;
  /** Mark over the label — a `Logo`, an `Icon`. */
  mark?: React.ReactNode;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A latency comparison run as a race: every lane starts on the same frame and
 * finishes after its own `time × unitFrames`.
 *
 * `BarCompare` draws the ratio as two static lengths, which is how a table
 * shows "35× faster" and not how a user meets it. Here the slow lane is still
 * visibly running when the fast one has long finished — for big ratios it is
 * still running when the scene cuts away, which is the honest picture: the
 * waiting is the cost. `ScoreDuel` puts scores on a shared scale; this is time,
 * and time is only legible while it passes.
 */
export const RaceLanes: React.FC<{
  lanes: RaceLane[];
  startAt?: number;
  /** Frames the `time: 1` lane takes. */
  unitFrames?: number;
  doneLabel?: string;
  runningLabel?: string;
  width?: number;
  laneHeight?: number;
  labelWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  lanes,
  startAt,
  unitFrames = 18,
  doneLabel = "done",
  runningLabel = "running…",
  width = 1500,
  laneHeight = 96,
  labelWidth = 380,
  accent = C.neon,
  delay = 0,
  stagger = 5,
  style,
}) => {
  const frame = useCurrentFrame();
  const go = startAt ?? delay + 20;
  const trackW = width - labelWidth - 200;

  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 26, ...style }}>
      {lanes.map((l, i) => {
        const a = l.accent ?? accent;
        const lIn = interpolate(frame, [delay + i * stagger, delay + i * stagger + 14], [0, 1], {
          ...clamp,
          easing: EASE,
        });
        const dur = Math.max(1, l.time * unitFrames);
        const p = interpolate(frame, [go, go + dur], [0, 1], clamp);
        const finished = p >= 1;
        const pulse = 0.55 + 0.45 * Math.abs(Math.sin((frame - go) / 6));
        return (
          <div
            key={l.label}
            style={{
              display: "flex",
              alignItems: "center",
              height: laneHeight,
              opacity: lIn,
              translate: `0px ${(1 - lIn) * 18}px`,
            }}
          >
            <div
              style={{
                width: labelWidth,
                display: "flex",
                alignItems: "center",
                gap: 18,
              }}
            >
              {l.mark ?? null}
              <div>
                <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{l.label}</div>
                {l.sub ? (
                  <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, marginTop: 4 }}>
                    {l.sub}
                  </div>
                ) : null}
              </div>
            </div>
            <div
              style={{
                position: "relative",
                width: trackW,
                height: laneHeight * 0.42,
                borderRadius: 12,
                background: `${C.gray}18`,
                border: `1px solid ${C.gray}33`,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${p * 100}%`,
                  background: `linear-gradient(90deg, ${a}33, ${a})`,
                  boxShadow: finished ? glow(a, 0.6) : "none",
                }}
              />
              {/* checkered finish line */}
              <div
                style={{
                  position: "absolute",
                  right: 0,
                  top: 0,
                  bottom: 0,
                  width: 8,
                  backgroundImage: `repeating-linear-gradient(0deg, ${C.white}aa 0 6px, transparent 6px 12px)`,
                }}
              />
            </div>
            <div
              style={{
                width: 200,
                paddingLeft: 26,
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                gap: 4,
              }}
            >
              {frame >= go ? (
                finished ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Icon name="check" size={30} color={a} strokeWidth={2.4} />
                    <span style={{ fontFamily: F.mono, fontSize: 22, color: a }}>{doneLabel}</span>
                  </div>
                ) : (
                  <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, opacity: pulse }}>
                    {runningLabel}
                  </span>
                )
              ) : null}
              {l.display ? (
                <span style={{ fontFamily: F.bold, fontSize: 30, color: a }}>{l.display}</span>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
};
