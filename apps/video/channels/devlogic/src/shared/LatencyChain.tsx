import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Calls that run one after another, each adding the same small delay, and the
 * delay they add up to at the end of the chain.
 *
 * `ControlLoop` is one cycle against its deadline and `TimeRuler` a bare axis;
 * neither shows *compounding* — the reason a tenth of a second per call stops
 * being small once an agent strings twenty calls together. Here the steps fire
 * left to right (`runAt` + `every`), a tag rides the current step with the
 * per-step cost, and a bar underneath grows by one share per step until it
 * reads the total. `ghosts` repeats the chain beneath, dimmed, each one with
 * its own total: the same penalty paid again on every run.
 */
export const LatencyChain: React.FC<{
  steps: number;
  /** Per-step cost, in the unit the formatter speaks. */
  stepCost: number;
  stepLabel?: string;
  format?: (total: number) => string;
  totalLabel?: string;
  runAt?: number;
  every?: number;
  ghosts?: number;
  ghostsAt?: number;
  width?: number;
  accent?: string;
  addColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  steps,
  stepCost,
  stepLabel,
  format = (t) => `+${t.toFixed(1)} s`,
  totalLabel,
  runAt,
  every = 6,
  ghosts = 0,
  ghostsAt = 0,
  width = 1600,
  accent = C.neon,
  addColor = C.qwen,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const run = runAt ?? delay + 20;
  const slot = width / steps;
  const node = Math.min(56, slot * 0.66);
  const done = Math.max(
    0,
    Math.min(steps, Math.floor((frame - run) / every) + 1),
  );
  const progress = Math.max(
    0,
    Math.min(steps, interpolate(frame, [run, run + steps * every], [0, steps], clamp)),
  );
  const current = Math.min(steps - 1, Math.max(0, done - 1));
  const tagX = current * slot + slot / 2;
  const finished = frame >= run + steps * every;

  const row = (dim: number, key: string, showTag: boolean) => (
    <div key={key} style={{ position: "relative", width, height: node + 20 }}>
      <div
        style={{
          position: "absolute",
          left: slot / 2,
          right: slot / 2,
          top: node / 2 + 10,
          height: 2,
          background: `${C.gray}33`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: slot / 2,
          top: node / 2 + 10,
          height: 2,
          width: Math.max(0, (progress - 1) / (steps - 1)) * (width - slot),
          background: accent,
          boxShadow: `0 0 10px ${accent}`,
          opacity: dim,
        }}
      />
      {Array.from({ length: steps }, (_, i) => {
        const lit = showTag ? (i < done ? 1 : 0) : 1;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: i * slot + slot / 2 - node / 2,
              top: 10,
              width: node,
              height: node,
              borderRadius: 12,
              boxSizing: "border-box",
              border: `2px solid ${lit ? accent : `${C.gray}55`}`,
              background: lit ? `${accent}22` : "rgba(26,30,35,0.9)",
              boxShadow: lit && showTag ? glow(accent, 0.5) : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.mono,
              fontSize: node * 0.36,
              color: lit ? C.white : C.gray,
              opacity: dim,
            }}
          >
            {i + 1}
          </div>
        );
      })}
      {showTag && stepLabel && done > 0 ? (
        <div
          style={{
            position: "absolute",
            left: tagX - 70,
            top: -40,
            width: 140,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 22,
            color: addColor,
            opacity: finished ? 0 : 1,
          }}
        >
          {stepLabel}
        </div>
      ) : null}
    </div>
  );

  const total = progress * stepCost;

  return (
    <div style={{ width, opacity: enter, translate: `0px ${(1 - enter) * 20}px`, ...style }}>
      <div style={{ height: 44 }} />
      {row(1, "main", true)}

      <div style={{ position: "relative", height: 74, marginTop: 26 }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 18,
            width,
            height: 20,
            borderRadius: 99,
            background: `${C.gray}1c`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 18,
            width: (progress / steps) * width,
            height: 20,
            borderRadius: 99,
            background: `linear-gradient(90deg, ${addColor}66, ${addColor})`,
            boxShadow: glow(addColor, 0.5),
          }}
        />
        {Array.from({ length: steps - 1 }, (_, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: (i + 1) * slot - 1,
              top: 18,
              width: 2,
              height: 20,
              background: C.bg,
              opacity: 0.8,
            }}
          />
        ))}
        {/* The readout trails the end of the bar, underneath it. */}
        <div
          style={{
            position: "absolute",
            right: Math.min(width - 420, width - (progress / steps) * width),
            top: 46,
            display: "flex",
            gap: 18,
            alignItems: "baseline",
            whiteSpace: "nowrap",
            opacity: frame >= run ? 1 : 0,
          }}
        >
          {totalLabel ? (
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 20,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: C.gray,
                opacity: finished ? 1 : 0,
              }}
            >
              {totalLabel}
            </span>
          ) : null}
          <span style={{ fontFamily: F.bold, fontSize: 46, color: addColor }}>
            {format(total)}
          </span>
        </div>
      </div>
      <div style={{ height: 30 }} />

      {Array.from({ length: ghosts }, (_, g) => {
        const gIn = interpolate(frame, [ghostsAt + g * 8, ghostsAt + g * 8 + 14], [0, 1], {
          ...clamp,
          easing: EASE,
        });
        return (
          <div
            key={g}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 24,
              marginTop: 14,
              opacity: gIn * 0.55,
              translate: `0px ${(1 - gIn) * 16}px`,
            }}
          >
            <div style={{ width: width - 170 }}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${steps}, 1fr)`,
                  gap: 6,
                }}
              >
                {Array.from({ length: steps }, (_, i) => (
                  <div
                    key={i}
                    style={{
                      height: 16,
                      borderRadius: 4,
                      background: `${accent}55`,
                    }}
                  />
                ))}
              </div>
            </div>
            <div
              style={{
                width: 146,
                fontFamily: F.mono,
                fontSize: 24,
                color: addColor,
              }}
            >
              {format(steps * stepCost)}
            </div>
          </div>
        );
      })}
    </div>
  );
};
