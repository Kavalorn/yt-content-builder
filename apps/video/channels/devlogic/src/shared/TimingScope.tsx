import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type ScopeStage = {
  label: string;
  sub?: string;
  icon?: IconName;
  /** Relative width. */
  size?: number;
  /** Frame the stage is tinted — "this part is extra". */
  flagAt?: number;
  flagColor?: string;
};

export type StopwatchScope = {
  label: string;
  sub?: string;
  /** First and last stage index the stopwatch covers, inclusive. */
  from: number;
  to: number;
  accent?: string;
  at?: number;
};

/**
 * What a latency number actually wraps: one request's life as a row of
 * stages (submit, network, queue, generate, polling, result), and under it
 * one bar per contender spanning exactly the stages its stopwatch was
 * running for.
 *
 * `RaceLanes` and `LatencyChain` take the timings as given and race or sum
 * them; neither can say that two timings were *taken differently*. That is a
 * methodology claim, and it is about extent, not duration — so nothing here
 * is to scale in seconds. The stages are the shared ruler, `zone` names the
 * part that runs on one party's own machines, and a contender timed from the
 * client simply gets a longer bar than one timed on the server, which is
 * the whole objection drawn as geometry. `flagAt` tints the stages only one
 * of them paid for. A dot walks the row from `flowAt`, so "end to end" is a
 * path the eye has followed before the bars arrive.
 */
export const TimingScope: React.FC<{
  stages: ScopeStage[];
  scopes: StopwatchScope[];
  zone?: { from: number; to: number; label: string; at?: number; accent?: string };
  flowAt?: number;
  flowOver?: number;
  width?: number;
  stageHeight?: number;
  labelWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  stages,
  scopes,
  zone,
  flowAt,
  flowOver = 70,
  width = 1640,
  stageHeight = 130,
  labelWidth = 250,
  accent = C.neon,
  delay = 0,
  stagger = 4,
  style,
}) => {
  const frame = useCurrentFrame();
  const gap = 12;
  const rowW = width - labelWidth;
  const total = stages.reduce((s, st) => s + (st.size ?? 1), 0);
  const unit = (rowW - gap * (stages.length - 1)) / total;
  const lefts: number[] = [];
  stages.reduce((x, st) => {
    lefts.push(x);
    return x + (st.size ?? 1) * unit + gap;
  }, 0);
  const right = (i: number) => lefts[i] + (stages[i].size ?? 1) * unit;

  const flow =
    flowAt === undefined ? -1 : interpolate(frame, [flowAt, flowAt + flowOver], [0, 1], { ...clamp, easing: EASE });
  const zoneTop = zone ? 56 : 0;

  return (
    <div style={{ width, display: "flex", flexDirection: "column", gap: 26, ...style }}>
      <div style={{ position: "relative", height: stageHeight + zoneTop, marginLeft: labelWidth }}>
        {zone ? (
          (() => {
            const k = interpolate(frame, [zone.at ?? 0, (zone.at ?? 0) + 14], [0, 1], { ...clamp, easing: EASE });
            const za = zone.accent ?? accent;
            return (
              <div
                style={{
                  position: "absolute",
                  left: lefts[zone.from] - 10,
                  width: right(zone.to) - lefts[zone.from] + 20,
                  top: 0,
                  height: stageHeight + zoneTop + 10,
                  borderRadius: 20,
                  border: `2px dashed ${za}`,
                  opacity: k,
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: 10,
                    left: 0,
                    right: 0,
                    textAlign: "center",
                    fontFamily: F.mono,
                    fontSize: 22,
                    letterSpacing: 3,
                    color: za,
                    textTransform: "uppercase",
                  }}
                >
                  {zone.label}
                </div>
              </div>
            );
          })()
        ) : null}
        {stages.map((st, i) => {
          const k = interpolate(frame, [delay + i * stagger, delay + i * stagger + 14], [0, 1], {
            ...clamp,
            easing: EASE,
          });
          const flag =
            st.flagAt === undefined ? 0 : interpolate(frame, [st.flagAt, st.flagAt + 12], [0, 1], { ...clamp, easing: EASE });
          const fc = st.flagColor ?? C.qwen;
          const w = (st.size ?? 1) * unit;
          const dotX = flow * rowW;
          const here = flow > 0 && flow < 1 && dotX >= lefts[i] && dotX < right(i) + gap;
          return (
            <div
              key={`${st.label}-${i}`}
              style={{
                position: "absolute",
                left: lefts[i],
                top: zoneTop,
                width: w,
                height: stageHeight,
                boxSizing: "border-box",
                borderRadius: 16,
                border: `1px solid ${flag > 0 ? fc : here ? accent : `${C.teal}`}`,
                background:
                  flag > 0
                    ? `repeating-linear-gradient(135deg, ${fc}33 0 10px, ${fc}12 10px 20px)`
                    : `${C.panel}dd`,
                boxShadow: here ? glow(accent, 0.6) : "none",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                opacity: k,
                translate: `0px ${(1 - k) * 14}px`,
              }}
            >
              {st.icon ? <Icon name={st.icon} size={34} color={flag > 0 ? fc : C.neon} /> : null}
              <span style={{ fontFamily: F.bold, fontSize: 26, color: C.white, textAlign: "center" }}>{st.label}</span>
              {st.sub ? (
                <span style={{ fontFamily: F.mono, fontSize: 17, color: C.gray, textAlign: "center" }}>{st.sub}</span>
              ) : null}
            </div>
          );
        })}
        {flow > 0 && flow < 1 ? (
          <div
            style={{
              position: "absolute",
              left: flow * rowW - 9,
              top: zoneTop + stageHeight + 8,
              width: 18,
              height: 18,
              borderRadius: 999,
              background: accent,
              boxShadow: glow(accent, 1),
            }}
          />
        ) : null}
      </div>

      {scopes.map((s) => {
        const a = s.accent ?? accent;
        const k = interpolate(frame, [s.at ?? 0, (s.at ?? 0) + 22], [0, 1], { ...clamp, easing: EASE });
        const x0 = lefts[s.from];
        const x1 = right(s.to);
        return (
          <div key={s.label} style={{ display: "flex", alignItems: "center", height: 70, opacity: Math.min(1, k * 2) }}>
            <div style={{ width: labelWidth, display: "flex", flexDirection: "column" }}>
              <span style={{ fontFamily: F.bold, fontSize: 30, color: a }}>{s.label}</span>
              {s.sub ? <span style={{ fontFamily: F.mono, fontSize: 17, color: C.gray }}>{s.sub}</span> : null}
            </div>
            <div style={{ position: "relative", width: rowW, height: 70 }}>
              <div
                style={{
                  position: "absolute",
                  left: x0,
                  top: 26,
                  width: (x1 - x0) * k,
                  height: 18,
                  borderRadius: 9,
                  background: `linear-gradient(90deg, ${a}cc, ${a}66)`,
                  boxShadow: glow(a, 0.5),
                }}
              />
              {[x0, x0 + (x1 - x0) * k].map((x, j) => (
                <div
                  key={j}
                  style={{
                    position: "absolute",
                    left: x - 25,
                    top: 0,
                    width: 50,
                    height: 50,
                    borderRadius: 999,
                    background: C.bgDeep,
                    border: `2px solid ${a}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: j === 1 ? k : 1,
                  }}
                >
                  <Icon name="clock" size={30} color={a} />
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};
