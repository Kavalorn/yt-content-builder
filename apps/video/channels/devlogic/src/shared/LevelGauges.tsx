import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type Gauge = { label: string; icon?: IconName; accent?: string };

/**
 * A trade-off drawn as the quantities that move together: named vertical
 * gauges, stepped from one state to the next at given frames, each change
 * marked with an arrow in the direction it went.
 *
 * `Slider` is one parameter and its value; `BarCompare` is a ranking frozen
 * in time. A trade-off is neither — the claim is that turning one thing up
 * drags the others with it ("more effort, more tokens, bigger bill"), or,
 * when it is news, that they have stopped moving together. `states[0]` is
 * the resting level; each later state takes effect at the matching `at`
 * frame, so gauges can be moved one at a time to follow the voice.
 */
export const LevelGauges: React.FC<{
  gauges: Gauge[];
  /** Levels 0…1 per gauge. `states[0]` is shown on entry. */
  states: number[][];
  /** Frame each state after the first takes effect: `at[k]` → `states[k + 1]`. */
  at?: number[];
  duration?: number;
  /** Mono title over the group. */
  title?: string;
  titleAccent?: string;
  width?: number;
  height?: number;
  accent?: string;
  /** Dims the whole group, 0…1. */
  dim?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  gauges,
  states,
  at = [],
  duration = 20,
  title,
  titleAccent = C.gray,
  width = 720,
  height = 440,
  accent = C.neon,
  dim = 0,
  delay = 0,
  stagger = 6,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const headP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const trackH = height - 150;
  const slot = width / Math.max(1, gauges.length);

  return (
    <div style={{ width, opacity: 1 - dim * 0.65, ...style }}>
      {title ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 26,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: titleAccent,
            textAlign: "center",
            marginBottom: 34,
            opacity: headP,
            translate: `0 ${(1 - headP) * 14}px`,
          }}
        >
          {title}
        </div>
      ) : null}
      <div style={{ display: "flex", width }}>
        {gauges.map((g, gi) => {
          const tint = g.accent ?? accent;
          const inAt = delay + gi * stagger;
          const inP = interpolate(frame, [inAt, inAt + 12], [0, 1], { ...clamp, easing: EASE });
          let level = states[0]?.[gi] ?? 0;
          let dir = 0;
          let dirP = 0;
          for (let k = 1; k < states.length; k++) {
            const t = at[k - 1];
            if (t === undefined) break;
            const target = states[k][gi] ?? level;
            const p = interpolate(frame, [t, t + duration], [0, 1], { ...clamp, easing: EASE });
            if (p > 0 && Math.abs(target - level) > 0.001) {
              dir = Math.sign(target - level);
              dirP = interpolate(frame, [t, t + 8], [0, 1], clamp);
            }
            level = level + (target - level) * p;
          }
          const arrowColor = tint;
          return (
            <div
              key={g.label}
              style={{
                width: slot,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 16,
                opacity: inP,
                translate: `0 ${(1 - inP) * 16}px`,
              }}
            >
              <div style={{ height: 48, display: "flex", alignItems: "center" }}>
                <svg width={40} height={40} viewBox="0 0 40 40" style={{ opacity: dirP }}>
                  <polygon
                    points={dir >= 0 ? "20,4 36,30 4,30" : "20,36 36,10 4,10"}
                    fill={arrowColor}
                    style={{ filter: `drop-shadow(0 0 8px ${arrowColor})` }}
                  />
                </svg>
              </div>
              <div
                style={{
                  position: "relative",
                  width: 76,
                  height: trackH,
                  borderRadius: 14,
                  background: `${C.panel}aa`,
                  border: `1px solid ${tint}55`,
                  overflow: "hidden",
                }}
              >
                {[0.25, 0.5, 0.75].map((t) => (
                  <div
                    key={t}
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 0,
                      top: `${t * 100}%`,
                      height: 1,
                      background: `${C.gray}33`,
                    }}
                  />
                ))}
                <div
                  style={{
                    position: "absolute",
                    left: 6,
                    right: 6,
                    bottom: 6,
                    height: Math.max(0, level * (trackH - 12)),
                    borderRadius: 9,
                    background: `linear-gradient(0deg, ${tint}66, ${tint})`,
                    boxShadow: glow(tint, 0.6),
                  }}
                />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, height: 40 }}>
                {g.icon ? <Icon name={g.icon} size={30} color={tint} /> : null}
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 28,
                    color: C.white,
                    whiteSpace: "nowrap",
                  }}
                >
                  {g.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
