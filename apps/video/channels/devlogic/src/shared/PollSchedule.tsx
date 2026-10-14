import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A periodic job on a real time axis: launch at zero, the first run after an
 * offset, then one run every interval — and a playhead walking the axis so
 * each run fires as it is reached.
 *
 * For timers, pollers, cron jobs, heartbeats, auto-updaters. `CacheTTL` draws
 * a state that lapses between requests and `DailyRuns` a calendar of cells;
 * neither has the shape that matters here, an *irregular first gap* and then
 * a steady beat, drawn to scale so "five minutes, then hourly" reads as a
 * pin hugging the launch tick and a row of evenly spaced ones after it.
 * `hit` marks the run that finds something (a release, an alert), and only
 * that one gets a tag, so the beat stays a beat and the event stands out.
 */
export const PollSchedule: React.FC<{
  /** Axis length, in the schedule's own unit (minutes, seconds…). */
  span: number;
  first: number;
  every: number;
  /** Minor tick spacing on the axis, same unit. */
  tick?: number;
  startLabel?: string;
  firstLabel?: string;
  everyLabel?: string;
  /** Frame the playhead leaves zero, and how long it takes to cross `span`. */
  sweepAt?: number;
  sweepDuration?: number;
  hit?: number;
  hitLabel?: string;
  hitIcon?: IconName;
  hitColor?: string;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  span,
  first,
  every,
  tick,
  startLabel = "launch",
  firstLabel,
  everyLabel,
  sweepAt = 20,
  sweepDuration = 90,
  hit,
  hitLabel,
  hitIcon = "download",
  hitColor = C.qwen,
  width = 1500,
  height = 300,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [delay, delay + 18], [0, 1], { ...clamp, easing: EASE });
  const pad = 40;
  const axisY = height * 0.56;
  const x = (t: number) => pad + (t / span) * (width - pad * 2);

  const progress = interpolate(frame, [sweepAt, sweepAt + sweepDuration], [0, span], clamp);
  const runs: number[] = [];
  for (let t = first; t <= span; t += every) runs.push(t);
  const minor = tick ?? every / 6;
  const minors: number[] = [];
  for (let t = minor; t < span; t += minor) minors.push(t);

  // When the playhead reaches time `t`, in frames.
  const reachAt = (t: number) => sweepAt + (t / span) * sweepDuration;
  const pinH = 92;

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {/* axis */}
      <div
        style={{
          position: "absolute",
          left: pad,
          top: axisY - 2,
          width: width - pad * 2,
          height: 4,
          borderRadius: 2,
          background: C.panel,
          scale: `${draw} 1`,
          transformOrigin: "left center",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: pad,
          top: axisY - 2,
          width: x(progress) - pad,
          height: 4,
          borderRadius: 2,
          background: `linear-gradient(90deg, ${C.teal}, ${accent})`,
          boxShadow: glow(accent, 0.5),
        }}
      />
      {minors.map((t) => (
        <div
          key={t}
          style={{
            position: "absolute",
            left: x(t) - 1,
            top: axisY + 8,
            width: 2,
            height: 12,
            background: C.panel,
            opacity: draw,
          }}
        />
      ))}

      {/* launch */}
      <div style={{ position: "absolute", left: pad - 2, top: axisY - 26, width: 4, height: 52, background: C.white, opacity: draw }} />
      <div
        style={{
          position: "absolute",
          left: pad - 4,
          top: axisY + 34,
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: C.gray,
          opacity: draw,
        }}
      >
        {startLabel}
      </div>

      {/* runs */}
      {runs.map((t, i) => {
        const at = reachAt(t);
        const lit = frame >= at;
        const isHit = hit === i;
        const tone = isHit ? hitColor : accent;
        const flash = interpolate(frame, [at, at + 18], [1, 0], clamp);
        const pinIn = interpolate(frame, [delay + 8 + i * 3, delay + 20 + i * 3], [0, 1], { ...clamp, easing: EASE });
        const tagIn = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
        return (
          <React.Fragment key={t}>
            <div
              style={{
                position: "absolute",
                left: x(t) - 2,
                top: axisY - pinH,
                width: 4,
                height: pinH,
                borderRadius: 2,
                background: lit ? tone : `${C.teal}66`,
                opacity: pinIn,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: x(t) - 13,
                top: axisY - pinH - 13,
                width: 26,
                height: 26,
                borderRadius: 13,
                background: lit ? tone : C.bg,
                border: `3px solid ${lit ? tone : `${C.teal}88`}`,
                boxShadow: lit ? glow(tone, 0.6 + flash * 1.4) : "none",
                opacity: pinIn,
              }}
            />
            {isHit && hitLabel && lit ? (
              <div
                style={{
                  position: "absolute",
                  left: x(t),
                  top: axisY - pinH - 86,
                  translate: `-50% ${(1 - tagIn) * 14}px`,
                  opacity: tagIn,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 20px",
                  borderRadius: 12,
                  background: `${hitColor}1f`,
                  border: `2px solid ${hitColor}`,
                  boxShadow: glow(hitColor, 0.7),
                  fontFamily: F.mono,
                  fontSize: 26,
                  color: hitColor,
                  whiteSpace: "nowrap",
                }}
              >
                <Icon name={hitIcon} size={28} color={hitColor} />
                {hitLabel}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}

      {/* first offset, named over its pin */}
      {firstLabel && runs.length > 0 ? (
        <div
          style={{
            position: "absolute",
            left: x(runs[0]) - 13,
            top: axisY - pinH - 66,
            fontFamily: F.mono,
            fontSize: 26,
            color: frame >= reachAt(runs[0]) ? accent : C.gray,
            whiteSpace: "nowrap",
            opacity: draw,
          }}
        >
          {firstLabel}
        </div>
      ) : null}

      {/* interval bracket between run 1 and run 2 */}
      {everyLabel && runs.length > 1
        ? (() => {
            const a = x(runs[0]);
            const b = x(runs[1]);
            const at = reachAt(runs[1]);
            const inn = interpolate(frame, [at - 10, at + 4], [0, 1], { ...clamp, easing: EASE });
            return (
              <div
                style={{
                  position: "absolute",
                  left: a,
                  top: axisY + 72,
                  width: b - a,
                  height: 18,
                  borderLeft: `2px solid ${accent}`,
                  borderRight: `2px solid ${accent}`,
                  borderBottom: `2px solid ${accent}`,
                  opacity: inn,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: 26,
                    translate: "-50% 0px",
                    fontFamily: F.mono,
                    fontSize: 24,
                    letterSpacing: 2,
                    color: accent,
                    whiteSpace: "nowrap",
                  }}
                >
                  {everyLabel}
                </div>
              </div>
            );
          })()
        : null}

      {/* playhead */}
      {frame >= sweepAt ? (
        <div
          style={{
            position: "absolute",
            left: x(progress) - 1,
            top: axisY - 34,
            width: 2,
            height: 68,
            background: C.white,
            boxShadow: glow(C.white, 0.5),
          }}
        />
      ) : null}
    </div>
  );
};
