import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Work in progress, a grace period that opens under it, and the kill when the
 * grace runs out — whether or not the work was done.
 *
 * For drain budgets, termination grace periods, shutdown timeouts: the
 * "you get N seconds, then SIGKILL" shape. The job keeps moving through the
 * countdown, because that is what happens — it is still trying — and the bar
 * stops short of the end, the rest left hatched as "unfinished", so the cost
 * is the missing stretch rather than a red word. `budget` is the grace as
 * printed (seconds); `drainOver` is how many frames the film spends on it, so
 * a minute can drain in three seconds without the number lying.
 */
export const GraceDrain: React.FC<{
  task: string;
  sub?: string;
  /** Log lines that tick in under the task while it runs. */
  steps?: string[];
  runAt?: number;
  /** Progress at `runAt` and at the kill, 0–1. */
  from?: number;
  reach?: number;
  drainAt: number;
  drainOver: number;
  budget: number;
  drainLabel?: string;
  killLabel?: string;
  unfinishedLabel?: string;
  runningLabel?: string;
  drainingLabel?: string;
  killedLabel?: string;
  width?: number;
  accent?: string;
  drainColor?: string;
  killColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  task,
  sub,
  steps = [],
  runAt = 0,
  from = 0.3,
  reach = 0.66,
  drainAt,
  drainOver,
  budget,
  drainLabel = "grace period",
  killLabel = "SIGKILL",
  unfinishedLabel = "unfinished",
  runningLabel = "running",
  drainingLabel = "draining",
  killedLabel = "killed",
  width = 1400,
  accent = C.neon,
  drainColor = C.qwen,
  killColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const killAt = drainAt + drainOver;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const progress = interpolate(frame, [runAt, killAt], [from, reach], clamp);
  const drainIn = interpolate(frame, [drainAt, drainAt + 10], [0, 1], { ...clamp, easing: EASE });
  const left = interpolate(frame, [drainAt, killAt], [1, 0], clamp);
  const killed = frame >= killAt;
  const stamp = interpolate(frame, [killAt, killAt + 10], [0, 1], { ...clamp, easing: EASE });
  const flash = interpolate(frame, [killAt, killAt + 20], [1, 0], clamp);

  const draining = frame >= drainAt && !killed;
  const state = killed ? killedLabel : draining ? drainingLabel : runningLabel;
  const tone = killed ? killColor : draining ? drainColor : accent;
  const pulse = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(frame / 4));
  const bar = killed ? killColor : accent;

  return (
    <div
      style={{
        position: "relative",
        width,
        boxSizing: "border-box",
        padding: "36px 44px 40px",
        borderRadius: 22,
        background: "rgba(14,17,21,0.92)",
        border: `2px solid ${killed ? `${killColor}aa` : `${accent}44`}`,
        boxShadow: killed ? glow(killColor, 0.5 + flash) : `0 30px 80px rgba(0,0,0,0.55)`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 22}px`,
        ...style,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <div
          style={{
            width: 18,
            height: 18,
            borderRadius: 9,
            background: tone,
            opacity: killed ? 1 : pulse,
            boxShadow: glow(tone, 0.8),
          }}
        />
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{task}</div>
          {sub ? <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 6 }}>{sub}</div> : null}
        </div>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: tone,
            padding: "8px 18px",
            borderRadius: 10,
            border: `1px solid ${tone}`,
          }}
        >
          {state}
        </div>
      </div>

      {/* the work */}
      <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 34 }}>
        <div
          style={{
            position: "relative",
            flex: 1,
            height: 36,
            borderRadius: 10,
            overflow: "hidden",
            background: C.panel,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: `${progress * 100}%`,
              background: killed ? `${killColor}cc` : `linear-gradient(90deg, ${C.teal}, ${accent})`,
              boxShadow: glow(bar, 0.6),
            }}
          />
          {killed ? (
            <div
              style={{
                position: "absolute",
                left: `${progress * 100}%`,
                right: 0,
                top: 0,
                bottom: 0,
                background: `repeating-linear-gradient(135deg, ${killColor}30 0 10px, transparent 10px 20px)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.mono,
                fontSize: 20,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: killColor,
                opacity: stamp,
              }}
            >
              {unfinishedLabel}
            </div>
          ) : null}
        </div>
        <div style={{ width: 96, fontFamily: F.mono, fontSize: 32, color: killed ? killColor : C.white, textAlign: "right" }}>
          {Math.round(progress * 100)}%
        </div>
      </div>

      {steps.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 24, minHeight: steps.length * 36 }}>
          {steps.map((s, i) => {
            const at = runAt + ((killAt - runAt) * (i + 0.2)) / (steps.length + 0.4);
            const show = interpolate(frame, [at, at + 8], [0, 1], { ...clamp, easing: EASE });
            return (
              <div key={s} style={{ fontFamily: F.mono, fontSize: 24, color: i === steps.length - 1 && !killed ? C.white : C.gray, opacity: show }}>
                <span style={{ color: C.teal, marginRight: 14 }}>•</span>
                {s}
              </div>
            );
          })}
        </div>
      ) : null}

      {/* the grace window */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 24,
          marginTop: 30,
          paddingTop: 26,
          borderTop: `1px solid ${C.panel}`,
          opacity: drainIn,
          translate: `0px ${(1 - drainIn) * 12}px`,
        }}
      >
        <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color: killed ? killColor : drainColor, width: 300 }}>
          {drainLabel}
        </div>
        <div style={{ position: "relative", flex: 1, height: 16, borderRadius: 8, background: C.panel, overflow: "hidden" }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: `${left * 100}%`,
              background: drainColor,
              boxShadow: glow(drainColor, 0.6),
            }}
          />
        </div>
        <div style={{ width: 120, fontFamily: F.mono, fontSize: 44, color: killed ? killColor : drainColor, textAlign: "right" }}>
          {Math.ceil(left * budget)}s
        </div>
      </div>

      {killed ? (
        <div
          style={{
            position: "absolute",
            right: 44,
            top: -48,
            padding: "10px 26px",
            borderRadius: 12,
            background: C.bgDeep,
            border: `3px solid ${killColor}`,
            boxShadow: glow(killColor, 1),
            fontFamily: F.mono,
            fontSize: 40,
            letterSpacing: 4,
            color: killColor,
            opacity: stamp,
            translate: `0px ${(1 - stamp) * -14}px`,
          }}
        >
          {killLabel}
        </div>
      ) : null}
    </div>
  );
};
