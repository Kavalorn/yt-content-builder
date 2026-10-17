import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type JobLane = { label: string; sub?: string; icon?: IconName; accent?: string; at?: number };

export type Job = {
  lane: number;
  /** Scene frames the job runs between. */
  from: number;
  to: number;
  label?: string;
  color?: string;
  /** Ring a bell on the foreground lane when the job finishes. */
  notify?: boolean;
  /** Frame the job is pushed off its lane into `detachTo`, still running. */
  detachAt?: number;
  detachTo?: number;
};

/**
 * Work running in the background while the foreground keeps going, drawn
 * live: a playhead walks the time axis, every job's bar grows as it is
 * reached, a finished job rings a bell back on the foreground lane, and a job
 * can be pushed off the foreground (`detachAt`) into a background lane
 * mid-run without stopping.
 *
 * `ScheduleLanes` states a finished schedule — bars already drawn, overlap
 * named — which is a claim about a plan. This is a claim about *not
 * blocking*: the foreground lane must visibly keep moving while the other
 * bars are still growing, and that only reads when time is running on screen.
 */
export const BackgroundJobs: React.FC<{
  lanes: JobLane[];
  jobs: Job[];
  startAt: number;
  endAt: number;
  notifyLabel?: string;
  nowLabel?: string;
  width?: number;
  laneHeight?: number;
  labelWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  lanes,
  jobs,
  startAt,
  endAt,
  notifyLabel = "done",
  nowLabel = "now",
  width = 1600,
  laneHeight = 100,
  labelWidth = 330,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();
  const trackW = width - labelWidth;
  const gap = 22;
  const laneY = (i: number) => i * (laneHeight + gap);
  const H = laneY(lanes.length - 1) + laneHeight;
  const x = (t: number) => Math.max(0, Math.min(trackW, ((t - startAt) / (endAt - startAt)) * trackW));
  const head = x(frame);
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ position: "relative", width, height: H + 50, opacity: enter, ...style }}>
      {lanes.map((l, i) => {
        const a = l.at ?? delay + i * stagger;
        const o = interpolate(frame, [a, a + 12], [0, 1], clamp);
        const tint = l.accent ?? (i === 0 ? accent : C.teal);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              top: 50 + laneY(i),
              width,
              height: laneHeight,
              display: "flex",
              opacity: o,
            }}
          >
            <div style={{ width: labelWidth, display: "flex", alignItems: "center", gap: 16, paddingRight: 20 }}>
              {l.icon ? <Icon name={l.icon} size={38} color={tint} /> : null}
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{l.label}</span>
                {l.sub ? <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>{l.sub}</span> : null}
              </div>
            </div>
            <div
              style={{
                flex: 1,
                borderRadius: 12,
                background: `${C.panel}55`,
                border: `1px solid ${i === 0 ? `${accent}44` : C.panel}`,
              }}
            />
          </div>
        );
      })}

      {jobs.map((j, k) => {
        if (frame < j.from) return null;
        const x0 = x(j.from);
        const x1 = x(Math.min(frame, j.to));
        const running = frame < j.to;
        const tint = j.color ?? (j.lane === 0 ? accent : C.teal);
        const move =
          j.detachAt !== undefined && j.detachTo !== undefined
            ? interpolate(frame, [j.detachAt, j.detachAt + 16], [0, 1], { ...clamp, easing: EASE })
            : 0;
        const lane = j.lane + (j.detachTo !== undefined ? (j.detachTo - j.lane) * move : 0);
        const y = 50 + laneY(lane) + 14;
        const h = laneHeight - 28;
        const appear = interpolate(frame, [j.from, j.from + 8], [0, 1], clamp);
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: labelWidth + x0,
              top: y,
              width: Math.max(4, x1 - x0),
              height: h,
              borderRadius: 9,
              opacity: appear,
              background: running
                ? `repeating-linear-gradient(120deg, ${tint}44 0 14px, ${tint}22 14px 28px)`
                : `${tint}38`,
              backgroundPosition: `${frame * 1.5}px 0px`,
              border: `1.5px solid ${tint}`,
              boxShadow: running ? glow(tint, 0.45) : "none",
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "0 16px",
              overflow: "hidden",
              whiteSpace: "nowrap",
            }}
          >
            {j.label ? (
              <span style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>{j.label}</span>
            ) : null}
            {!running ? <Icon name="check" size={24} color={tint} style={{ marginLeft: "auto" }} /> : null}
          </div>
        );
      })}

      {jobs.map((j, k) => {
        if (!j.notify || frame < j.to) return null;
        const p = interpolate(frame, [j.to, j.to + 12], [0, 1], { ...clamp, easing: EASE });
        const lane = j.detachTo ?? j.lane;
        const bx = labelWidth + x(j.to);
        const yTop = 50 + laneY(0) + laneHeight / 2;
        const yBottom = 50 + laneY(lane) + 14;
        return (
          <React.Fragment key={`n${k}`}>
            <div
              style={{
                position: "absolute",
                left: bx - 1,
                top: yTop,
                width: 0,
                height: Math.max(0, (yBottom - yTop) * p),
                borderLeft: `2px dashed ${C.qwen}`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: bx,
                top: yTop,
                transform: "translate(-50%, -50%)",
                opacity: p,
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 14px",
                borderRadius: 999,
                background: `${C.bgDeep}f0`,
                border: `1.5px solid ${C.qwen}`,
                boxShadow: glow(C.qwen, 0.5),
                whiteSpace: "nowrap",
              }}
            >
              <Icon name="bell" size={24} color={C.qwen} />
              <span style={{ fontFamily: F.mono, fontSize: 20, color: C.qwen }}>{notifyLabel}</span>
            </div>
          </React.Fragment>
        );
      })}

      {frame >= startAt ? (
        <div
          style={{
            position: "absolute",
            left: labelWidth + head - 1,
            top: 0,
            height: H + 50,
            width: 2,
            background: accent,
            boxShadow: glow(accent, 0.6),
          }}
        >
          <span
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              transform: "translateX(-50%)",
              fontFamily: F.mono,
              fontSize: 20,
              color: accent,
              background: C.bgDeep,
              padding: "2px 8px",
              borderRadius: 6,
            }}
          >
            {nowLabel}
          </span>
        </div>
      ) : null}
    </div>
  );
};
