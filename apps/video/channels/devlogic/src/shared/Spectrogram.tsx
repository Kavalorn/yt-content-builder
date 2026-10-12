import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, mixHex } from "./theme";

const gauss = (x: number, w: number) => Math.exp(-(x * x) / (2 * w * w));

/** Deterministic speech-like energy: syllable envelopes over time, three
 * drifting formant ridges and harmonic striations over frequency. 0…1. */
const energy = (t: number, b: number, seed: number) => {
  const syl = Math.max(0, Math.sin(t * 0.42 + seed) * 0.8 + Math.sin(t * 0.13 + seed * 2) * 0.4);
  const env = Math.pow(Math.min(1, syl), 0.7);
  const f1 = 0.16 + 0.05 * Math.sin(t * 0.31 + seed);
  const f2 = 0.4 + 0.09 * Math.sin(t * 0.19 + seed * 1.7);
  const f3 = 0.62 + 0.05 * Math.sin(t * 0.23 + seed * 0.6);
  const formants = gauss(b - f1, 0.05) + 0.75 * gauss(b - f2, 0.06) + 0.45 * gauss(b - f3, 0.05);
  const harm = 0.5 + 0.5 * Math.cos(b * 60 + t * 0.05);
  const hiss = 0.5 + 0.5 * Math.sin(t * 12.9898 + b * 78.233 + seed * 3.3);
  const v = env * (formants * (0.65 + 0.35 * harm)) * (1.1 - b * 0.6) + hiss * 0.07;
  return Math.max(0, Math.min(1, v));
};

const heat = (v: number) =>
  v < 0.5 ? mixHex(C.bgDeep, C.teal, v / 0.5) : mixHex(C.teal, C.neon, Math.min(1, (v - 0.5) / 0.4));

/**
 * Audio after the front end has cut it up: time across, frequency up, one
 * column per frame and one row per filter bin, brightness = energy.
 *
 * `Spectrum` is energy against frequency at one instant — its x axis is Hz.
 * `Waveform` is the raw signal. Neither has the two operations a speech
 * front end performs and a film needs to show: slicing time into fixed
 * frames (`sweepAt` reveals the columns left to right, `focus` outlines one
 * frame), and keeping only part of the frequency range (`band`, given as a
 * fraction of the vertical axis, dims everything outside it on `bandAt` and
 * labels the two edges). The energy is synthetic but speech-shaped —
 * formant ridges, syllable gaps — so it reads as a voice, not as noise.
 */
export const Spectrogram: React.FC<{
  frames?: number;
  bins?: number;
  width?: number;
  height?: number;
  sweepAt?: number;
  sweepOver?: number;
  focus?: number | null;
  focusAt?: number;
  focusLabel?: string;
  binsLabel?: string;
  binsAt?: number;
  band?: [number, number];
  bandAt?: number;
  bandLabels?: [string, string];
  timeLabel?: string;
  accent?: string;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  frames = 72,
  bins = 40,
  width = 1400,
  height = 480,
  sweepAt = 0,
  sweepOver = 50,
  focus = null,
  focusAt = 0,
  focusLabel,
  binsLabel,
  binsAt,
  band,
  bandAt = 0,
  bandLabels,
  timeLabel,
  accent = C.neon,
  seed = 1,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const sweep = interpolate(frame, [sweepAt, sweepAt + sweepOver], [0, frames], clamp);
  const bandP = band ? interpolate(frame, [bandAt, bandAt + 18], [0, 1], { ...clamp, easing: EASE }) : 0;
  const focusP =
    focus === null ? 0 : interpolate(frame, [focusAt, focusAt + 12], [0, 1], { ...clamp, easing: EASE });
  const binsP =
    binsAt === undefined ? 0 : interpolate(frame, [binsAt, binsAt + 14], [0, 1], { ...clamp, easing: EASE });

  const cw = width / frames;
  const ch = height / bins;
  const gap = Math.min(2, cw * 0.18);

  // Row index 0 is the top of the plot, i.e. the highest bin.
  const inBand = (row: number) => {
    if (!band) return true;
    const b = 1 - (row + 0.5) / bins;
    return b >= band[0] && b <= band[1];
  };
  const bandTop = band ? (1 - band[1]) * height : 0;
  const bandBottom = band ? (1 - band[0]) * height : height;

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <rect x={0} y={0} width={width} height={height} fill={`${C.bgDeep}cc`} rx={8} />
        {Array.from({ length: frames }, (_, col) => {
          const colP = Math.max(0, Math.min(1, sweep - col));
          if (colP <= 0) return null;
          return (
            <g key={col} opacity={colP}>
              {Array.from({ length: bins }, (_, row) => {
                const v = energy(col, 1 - row / bins, seed);
                const out = !inBand(row);
                return (
                  <rect
                    key={row}
                    x={col * cw + gap / 2}
                    y={row * ch + gap / 2}
                    width={cw - gap}
                    height={ch - gap}
                    fill={heat(v)}
                    opacity={out ? 1 - bandP * 0.82 : 1}
                  />
                );
              })}
            </g>
          );
        })}

        {band ? (
          <g opacity={bandP}>
            {[bandTop, bandBottom].map((y) => (
              <line
                key={y}
                x1={-10}
                x2={width + 10}
                y1={y}
                y2={y}
                stroke={accent}
                strokeWidth={2.5}
                strokeDasharray="10 6"
              />
            ))}
          </g>
        ) : null}

        {focus !== null && focusP > 0 ? (
          <rect
            x={focus * cw - 3}
            y={-8}
            width={cw + 6}
            height={height + 16}
            fill="none"
            stroke={C.white}
            strokeWidth={3}
            rx={4}
            opacity={focusP}
          />
        ) : null}
      </svg>

      {focus !== null && focusLabel ? (
        <div
          style={{
            position: "absolute",
            left: focus * cw + cw / 2,
            top: -64,
            translate: `-50% ${(1 - focusP) * 10}px`,
            opacity: focusP,
            fontFamily: F.mono,
            fontSize: 26,
            color: C.white,
            whiteSpace: "nowrap",
            padding: "6px 16px",
            borderRadius: 8,
            background: C.panel,
            border: `1px solid ${C.white}55`,
          }}
        >
          {focusLabel}
        </div>
      ) : null}

      {binsLabel ? (
        <div
          style={{
            position: "absolute",
            right: width + 26,
            top: 0,
            bottom: 0,
            display: "flex",
            alignItems: "center",
            gap: 14,
            opacity: binsP,
          }}
        >
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 24,
              color: C.white,
              whiteSpace: "nowrap",
              textAlign: "right",
            }}
          >
            {binsLabel}
          </div>
          <div
            style={{
              width: 12,
              height: "100%",
              border: `2px solid ${C.gray}`,
              borderRight: "none",
              borderRadius: "8px 0 0 8px",
              transformOrigin: "center",
              scale: `1 ${binsP}`,
            }}
          />
        </div>
      ) : null}

      {band && bandLabels
        ? [bandLabels[1], bandLabels[0]].map((l, i) => (
            <div
              key={l}
              style={{
                position: "absolute",
                left: width + 24,
                top: i === 0 ? bandTop : bandBottom,
                translate: `${(1 - bandP) * -12}px -50%`,
                opacity: bandP,
                fontFamily: F.mono,
                fontSize: 26,
                color: accent,
                whiteSpace: "nowrap",
                padding: "4px 12px",
                borderRadius: 6,
                background: `${C.bg}ee`,
                border: `1px solid ${accent}66`,
                boxShadow: glow(accent, 0.3),
              }}
            >
              {l}
            </div>
          ))
        : null}

      {timeLabel ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: height + 16,
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontFamily: F.mono,
            fontSize: 20,
            color: C.gray,
            letterSpacing: 2,
          }}
        >
          <div style={{ flex: 1, height: 1, background: `${C.gray}55` }} />
          {timeLabel}
          <div style={{ width: 14, height: 1, background: `${C.gray}55` }} />
        </div>
      ) : null}
    </div>
  );
};
