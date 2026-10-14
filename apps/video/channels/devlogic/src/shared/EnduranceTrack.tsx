import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow, textGlow } from "./theme";

export type TrackRunner = {
  label: string;
  sub?: string;
  accent?: string;
  /** Fraction of the course (0…1) where this runner stops for good. */
  dropAt?: number;
  /** Pace multiplier: 1 reaches the finish exactly at `runAt + runOver`. */
  pace?: number;
  /** Dashed trail and hollow marker — a claimed run, not a measured one. */
  claimed?: boolean;
  /** Frame the lane appears. */
  at?: number;
};

export type TrackMark = {
  /** Fraction of the course (0…1). */
  at: number;
  /** Lane index the mark belongs to. */
  lane?: number;
  label?: string;
  kind?: "fail" | "check" | "pass";
  icon?: IconName;
  color?: string;
};

const KIND: Record<NonNullable<TrackMark["kind"]>, { icon: IconName; color: string }> = {
  fail: { icon: "cross", color: C.danger },
  check: { icon: "chat", color: C.qwen },
  pass: { icon: "check", color: C.neon },
};

/**
 * A long course in laps, and who is still on it at the end: the endurance
 * picture for agents on long-running work.
 *
 * `RaceLanes` is about *speed* — every lane finishes, the question is when.
 * This is about *stamina* — the question is whether a lane finishes at all.
 * A runner with `dropAt` stops at that point of the course and stays there,
 * greyed, with `dropLabel` beside it, so the distance it did cover is still
 * readable. `cycle` names what one lap consists of (edit → test → fail →
 * revise) and lights the step the lead runner is on, which is what makes the
 * laps read as iterations rather than as distance.
 */
export const EnduranceTrack: React.FC<{
  runners: TrackRunner[];
  laps?: number;
  cycle?: string[];
  marks?: TrackMark[];
  runAt?: number;
  runOver?: number;
  startLabel?: string;
  finishLabel?: string;
  dropLabel?: string;
  width?: number;
  labelWidth?: number;
  laneHeight?: number;
  accent?: string;
  dropColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  runners,
  laps = 6,
  cycle,
  marks = [],
  runAt = 0,
  runOver = 240,
  startLabel = "START",
  finishLabel = "FINISH",
  dropLabel = "lost the thread",
  width = 1640,
  labelWidth = 300,
  laneHeight = 96,
  accent = C.neon,
  dropColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const trackW = width - labelWidth - 60;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const raw = (pace = 1) => Math.max(0, Math.min(1, ((frame - runAt) / runOver) * pace));

  const progress = runners.map((r) => Math.min(raw(r.pace), r.dropAt ?? 1));
  const isDropped = (r: TrackRunner) => r.dropAt !== undefined && raw(r.pace) >= r.dropAt;
  const alive = progress.filter((_, i) => !isDropped(runners[i]));
  const lead = Math.max(0, ...(alive.length ? alive : progress));
  const lapPos = lead * laps;
  const cycleStep = cycle && lead > 0 && lead < 1 ? Math.floor((lapPos % 1) * cycle.length) : -1;

  return (
    <div style={{ width, opacity: enter, ...style }}>
      {/* Lap ruler */}
      <div style={{ display: "flex", marginLeft: labelWidth, width: trackW, height: 40, position: "relative" }}>
        {Array.from({ length: laps }).map((_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: (i / laps) * trackW,
              width: trackW / laps,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: 3,
              color: lapPos > i ? accent : `${C.gray}AA`,
            }}
          >
            LAP {i + 1}
          </div>
        ))}
      </div>

      <div style={{ position: "relative" }}>
        {/* Lap dividers, start and finish posts */}
        {Array.from({ length: laps + 1 }).map((_, i) => {
          const edge = i === 0 || i === laps;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: labelWidth + (i / laps) * trackW - (edge ? 2 : 1),
                top: 0,
                bottom: 0,
                width: edge ? 4 : 0,
                borderLeft: edge ? "none" : `2px dashed ${C.gray}33`,
                background: edge ? (i === laps ? accent : C.gray) : "transparent",
                boxShadow: i === laps ? glow(accent, 0.6) : "none",
                opacity: edge ? 0.9 : 1,
              }}
            />
          );
        })}

        {runners.map((r, i) => {
          const color = r.accent ?? accent;
          const p = progress[i];
          const dropped = isDropped(r);
          const dropT = r.dropAt === undefined ? 0 : interpolate(raw(r.pace) - r.dropAt, [0, 0.04], [0, 1], clamp);
          const shown = dropped ? dropT : 0;
          const laneIn = interpolate(frame, [r.at ?? delay, (r.at ?? delay) + 14], [0, 1], { ...clamp, easing: EASE });
          const x = p * trackW;
          const trail = dropped ? `${C.gray}88` : color;
          const finished = p >= 1;

          return (
            <div
              key={r.label}
              style={{
                display: "flex",
                alignItems: "center",
                height: laneHeight,
                opacity: laneIn,
                translate: `0px ${(1 - laneIn) * 16}px`,
              }}
            >
              <div style={{ width: labelWidth, paddingRight: 30, textAlign: "right" }}>
                <div style={{ fontFamily: F.bold, fontSize: 30, color: dropped ? C.gray : C.white }}>{r.label}</div>
                {r.sub ? (
                  <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 2, color: dropped ? `${C.gray}AA` : color }}>
                    {r.sub}
                  </div>
                ) : null}
              </div>

              <div style={{ position: "relative", width: trackW, height: 14 }}>
                <div style={{ position: "absolute", inset: 0, borderRadius: 7, background: `${C.panel}CC` }} />
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: x,
                    borderRadius: 7,
                    background: r.claimed
                      ? `repeating-linear-gradient(90deg, ${trail} 0 18px, transparent 18px 30px)`
                      : `linear-gradient(90deg, ${trail}33, ${trail})`,
                    boxShadow: dropped || r.claimed ? "none" : glow(color, 0.5),
                  }}
                />

                {marks
                  .filter((m) => (m.lane ?? 0) === i)
                  .map((m) => {
                    const k = KIND[m.kind ?? "pass"];
                    const mc = m.color ?? k.color;
                    const hit = interpolate(p - m.at, [0, 0.02], [0, 1], clamp);
                    return (
                      <div
                        key={`${m.at}-${m.label ?? ""}`}
                        style={{
                          position: "absolute",
                          left: m.at * trackW - 22,
                          top: -64,
                          width: 44,
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          opacity: 0.25 + hit * 0.75,
                          translate: `0px ${(1 - hit) * 8}px`,
                        }}
                      >
                        <div
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 20,
                            border: `2px solid ${hit > 0.5 ? mc : `${C.gray}66`}`,
                            background: hit > 0.5 ? `${mc}22` : C.bg,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow: hit > 0.5 ? glow(mc, 0.5) : "none",
                          }}
                        >
                          <Icon name={m.icon ?? k.icon} size={22} color={hit > 0.5 ? mc : C.gray} />
                        </div>
                        {m.label ? (
                          <div
                            style={{
                              position: "absolute",
                              top: -30,
                              whiteSpace: "nowrap",
                              fontFamily: F.mono,
                              fontSize: 18,
                              color: hit > 0.5 ? mc : C.gray,
                            }}
                          >
                            {m.label}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}

                {/* Runner */}
                <div
                  style={{
                    position: "absolute",
                    left: x - 17,
                    top: -10,
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    background: dropped ? dropColor : r.claimed ? C.bg : color,
                    border: r.claimed && !dropped ? `3px solid ${color}` : "none",
                    boxShadow: dropped ? "none" : glow(color, finished ? 1.2 : 0.8),
                    translate: `0px ${shown * 18}px`,
                    opacity: 1 - shown * 0.35,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {dropped ? <Icon name="cross" size={20} color={C.bg} strokeWidth={3} /> : null}
                </div>
                {dropped ? (
                  <div
                    style={{
                      position: "absolute",
                      left: x + 30,
                      top: 6,
                      whiteSpace: "nowrap",
                      fontFamily: F.mono,
                      fontSize: 22,
                      color: dropColor,
                      opacity: shown,
                    }}
                  >
                    {dropLabel}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: "flex", marginLeft: labelWidth, width: trackW, justifyContent: "space-between", marginTop: 8 }}>
        <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: C.gray }}>{startLabel}</span>
        <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: accent, textShadow: textGlow(accent, 0.6) }}>
          {finishLabel}
        </span>
      </div>

      {cycle ? (
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 14, marginTop: 36 }}>
          {cycle.map((c, i) => {
            const on = i === cycleStep;
            return (
              <React.Fragment key={c}>
                {i > 0 ? <span style={{ fontFamily: F.mono, fontSize: 24, color: `${C.gray}88` }}>→</span> : null}
                <div
                  style={{
                    padding: "10px 24px",
                    borderRadius: 999,
                    fontFamily: F.mono,
                    fontSize: 24,
                    color: on ? C.bg : C.gray,
                    background: on ? accent : `${C.panel}AA`,
                    border: `1px solid ${on ? accent : `${C.gray}44`}`,
                    boxShadow: on ? glow(accent, 0.6) : "none",
                  }}
                >
                  {c}
                </div>
              </React.Fragment>
            );
          })}
          <span style={{ fontFamily: F.mono, fontSize: 24, color: `${C.gray}88` }}>↺</span>
        </div>
      ) : null}
    </div>
  );
};
