import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** One drawn thumbnail: sky, horizon, a subject — varied per index. */
const Thumb: React.FC<{ i: number; seed: string; w: number; h: number }> = ({ i, seed, w, h }) => {
  const r = (k: string) => random(`${seed}-${i}-${k}`);
  const skies = [
    [C.teal, C.bgDeep],
    ["#3A4A63", C.bgDeep],
    [C.qwenDeep, C.bg],
    ["#2E5560", C.bgDeep],
  ];
  const [a, b] = skies[Math.floor(r("sky") * skies.length)];
  const horizon = 0.5 + r("hz") * 0.25;
  const sx = 0.2 + r("sx") * 0.6;
  return (
    <svg width={w} height={h} style={{ display: "block" }}>
      <defs>
        <linearGradient id={`fs-${seed}-${i}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={a} />
          <stop offset="1" stopColor={b} />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill={`url(#fs-${seed}-${i})`} />
      <path
        d={`M 0 ${h * horizon} Q ${w * 0.3} ${h * (horizon - 0.12)} ${w * 0.6} ${h * horizon} T ${w} ${h * (horizon - 0.05)} L ${w} ${h} L 0 ${h} Z`}
        fill={C.bgDeep}
        opacity={0.85}
      />
      <circle cx={w * sx} cy={h * (horizon - 0.08)} r={h * 0.09} fill={C.gray} opacity={0.8} />
      <rect x={w * sx - h * 0.05} y={h * (horizon - 0.01)} width={h * 0.1} height={h * 0.2} rx={h * 0.03} fill={C.gray} opacity={0.8} />
    </svg>
  );
};

/**
 * Footage reviewed the way an editing agent does it: a strip of frames, a
 * playhead that steps through them one at a time (`scanAt` → `scanOver`),
 * the strongest moments (`picks`) marked as the playhead reaches them — and,
 * from `cropAt`, the first pick enlarged with a 9:16 window cut out of it and
 * the vertical result beside it.
 *
 * `TrackLanes` is a multitrack audio editor and `Spectrogram` is audio after
 * a front end; neither has pictures in it. This is the video case: frames,
 * selection, reframing.
 */
export const FilmStrip: React.FC<{
  frames?: number;
  width?: number;
  scanAt?: number;
  scanOver?: number;
  picks?: number[];
  cropAt?: number;
  /** Where the 9:16 window sits inside the enlarged frame, 0…1. */
  cropX?: number;
  label?: string;
  accent?: string;
  seed?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  frames = 12,
  width = 1500,
  scanAt = 20,
  scanOver = 90,
  picks = [],
  cropAt,
  cropX = 0.45,
  label,
  accent = C.neon,
  seed = "strip",
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const gap = 10;
  const tw = (width - 40 - (frames - 1) * gap) / frames;
  const th = tw * (9 / 16);
  const inP = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  // The playhead steps — frame by frame, not a smooth sweep.
  const pos = Math.floor(interpolate(frame, [scanAt, scanAt + scanOver], [0, frames], clamp));
  const scanning = frame >= scanAt && pos < frames;
  const cropP = cropAt === undefined ? 0 : interpolate(frame, [cropAt, cropAt + 16], [0, 1], { ...clamp, easing: EASE });
  const outP = cropAt === undefined ? 0 : interpolate(frame, [cropAt + 14, cropAt + 30], [0, 1], { ...clamp, easing: EASE });
  const big = picks[0] ?? 0;
  const bw = 640;
  const bh = bw * (9 / 16);
  const cw = bh * (9 / 16);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44, opacity: inP, ...style }}>
      <div
        style={{
          position: "relative",
          width,
          padding: "22px 20px",
          borderRadius: 16,
          background: C.bgDeep,
          border: `1px solid ${C.gray}33`,
        }}
      >
        {label ? (
          <div
            style={{
              position: "absolute",
              top: -40,
              left: 0,
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 3,
              color: C.gray,
              textTransform: "uppercase",
            }}
          >
            {label}
          </div>
        ) : null}
        <div style={{ display: "flex", gap }}>
          {Array.from({ length: frames }, (_, i) => {
            const seen = frame >= scanAt && i < pos;
            const picked = picks.includes(i) && seen;
            const current = scanning && i === pos;
            return (
              <div
                key={i}
                style={{
                  width: tw,
                  height: th,
                  borderRadius: 6,
                  overflow: "hidden",
                  outline: `3px solid ${picked ? accent : current ? C.white : "transparent"}`,
                  outlineOffset: 3,
                  boxShadow: picked ? glow(accent, 0.8) : "none",
                  opacity: frame < scanAt || seen || current ? 1 : 0.5,
                }}
              >
                <Thumb i={i} seed={seed} w={tw} h={th} />
              </div>
            );
          })}
        </div>
      </div>

      {cropAt !== undefined ? (
        <div style={{ display: "flex", alignItems: "center", gap: 70, opacity: cropP, height: bh }}>
          <div style={{ position: "relative", width: bw, height: bh, borderRadius: 10, overflow: "hidden" }}>
            <Thumb i={big} seed={seed} w={bw} h={bh} />
            <div style={{ position: "absolute", inset: 0, background: `rgba(14,17,21,${0.6 * cropP})` }} />
            <div
              style={{
                position: "absolute",
                top: 0,
                left: (bw - cw) * cropX,
                width: cw,
                height: bh,
                overflow: "hidden",
                border: `3px solid ${accent}`,
                boxShadow: glow(accent, 0.8),
              }}
            >
              <div style={{ marginLeft: -(bw - cw) * cropX }}>
                <Thumb i={big} seed={seed} w={bw} h={bh} />
              </div>
            </div>
            <div style={{ position: "absolute", left: 14, bottom: 10, fontFamily: F.mono, fontSize: 20, color: C.gray }}>16:9</div>
          </div>
          <svg width={80} height={30} style={{ opacity: outP }}>
            <path d="M 0 15 L 64 15 M 52 4 L 68 15 L 52 26" stroke={accent} strokeWidth={4} fill="none" />
          </svg>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, opacity: outP }}>
            <div
              style={{
                width: cw,
                height: bh,
                borderRadius: 14,
                overflow: "hidden",
                border: `3px solid ${accent}`,
                boxShadow: glow(accent, 0.6),
              }}
            >
              <div style={{ marginLeft: -(bw - cw) * cropX }}>
                <Thumb i={big} seed={seed} w={bw} h={bh} />
              </div>
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 20, color: accent }}>9:16</div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
