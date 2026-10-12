import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

/** One output as the silhouette of its lines: `[indent, width]`, width 0…1. */
export type RunShape = [number, number][];

/**
 * The same input sent through the same engine several times, and whether the
 * outputs come back the same.
 *
 * `FlowChain` is one pass through a pipeline; `SplitCompare` puts two things
 * side by side. Determinism is neither — it is a claim about *repetition*, so
 * the picture has to repeat: one input, one engine, `runs` outputs fanned out
 * on the right. With `varied` off every run draws `shapes[0]`, so the viewer
 * checks the sameness by eye; with it on, each run draws its own shape. The
 * outputs are silhouettes, not text — the argument is about whether they
 * match, and a silhouette makes that readable at a glance.
 */
export const RepeatRuns: React.FC<{
  input: React.ReactNode;
  inputLabel?: string;
  engine: string;
  engineIcon?: IconName;
  runs?: number;
  shapes: RunShape[];
  varied?: boolean;
  runAt?: number;
  runEvery?: number;
  runLabel?: string;
  verdict?: string;
  verdictAt?: number;
  accent?: string;
  width?: number;
  blockHeight?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  input,
  inputLabel,
  engine,
  engineIcon = "cpu",
  runs = 3,
  shapes,
  varied = false,
  runAt = 20,
  runEvery = 12,
  runLabel = "run",
  verdict,
  verdictAt,
  accent = C.neon,
  width = 840,
  blockHeight = 128,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  const gap = 18;
  const H = runs * blockHeight + (runs - 1) * gap;
  const inW = width * 0.34;
  const eng = 118;
  const engX = width * 0.47 - eng / 2;
  const outX = width * 0.62;
  const outW = width - outX;
  const midY = H / 2;

  const runT = (i: number) =>
    interpolate(frame, [runAt + i * runEvery, runAt + i * runEvery + 12], [0, 1], { ...clamp, easing: EASE });
  const vd = verdictAt ?? runAt + runs * runEvery + 10;
  const verdictT = interpolate(frame, [vd, vd + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ width, opacity: enter, translate: `0px ${(1 - enter) * 20}px`, ...style }}>
      <div style={{ position: "relative", width, height: H }}>
        <svg width={width} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <line x1={inW} y1={midY} x2={engX} y2={midY} stroke={`${accent}88`} strokeWidth={2} />
          {Array.from({ length: runs }).map((_, i) => {
            const y = i * (blockHeight + gap) + blockHeight / 2;
            const x1 = engX + eng;
            const len = Math.hypot(outX - x1, y - midY) + 40;
            return (
              <path
                key={i}
                d={`M ${x1} ${midY} C ${x1 + 40} ${midY}, ${outX - 50} ${y}, ${outX} ${y}`}
                fill="none"
                stroke={accent}
                strokeWidth={2}
                strokeDasharray={len}
                strokeDashoffset={len * (1 - runT(i))}
                opacity={0.7}
              />
            );
          })}
        </svg>

        <div
          style={{
            position: "absolute",
            left: 0,
            top: midY,
            width: inW,
            translate: "0px -50%",
            padding: "18px 20px",
            boxSizing: "border-box",
            borderRadius: 14,
            background: C.panelSoft,
            border: `1px solid ${C.panel}`,
          }}
        >
          {inputLabel ? (
            <div style={{ fontFamily: F.mono, fontSize: 16, letterSpacing: 3, color: C.gray, textTransform: "uppercase", marginBottom: 10 }}>
              {inputLabel}
            </div>
          ) : null}
          {input}
        </div>

        <div
          style={{
            position: "absolute",
            left: engX,
            top: midY - eng / 2,
            width: eng,
            height: eng,
            borderRadius: eng / 2,
            background: `${C.bgDeep}EE`,
            border: `2px solid ${accent}`,
            boxShadow: glow(accent, 0.6),
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 4,
          }}
        >
          <Icon name={engineIcon} size={40} color={accent} />
          <div style={{ fontFamily: F.bold, fontSize: 19, color: C.white }}>{engine}</div>
        </div>

        {Array.from({ length: runs }).map((_, i) => {
          const t = runT(i);
          const shape = varied ? shapes[i % shapes.length] : shapes[0];
          const rowH = Math.min(16, (blockHeight - 40) / Math.max(shape.length, 1) - 4);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: outX,
                top: i * (blockHeight + gap),
                width: outW,
                height: blockHeight,
                boxSizing: "border-box",
                padding: "12px 16px",
                borderRadius: 12,
                background: `${accent}0E`,
                border: `1px solid ${accent}55`,
                opacity: t,
                translate: `${(1 - t) * 20}px 0px`,
                display: "flex",
                flexDirection: "column",
                gap: 4,
              }}
            >
              <div style={{ fontFamily: F.mono, fontSize: 14, color: C.gray, letterSpacing: 2 }}>
                {runLabel} {i + 1}
              </div>
              {shape.map(([indent, w], j) => (
                <div
                  key={j}
                  style={{
                    height: rowH,
                    marginLeft: indent * 22,
                    width: `${Math.max(0.08, w) * (100 - indent * 9)}%`,
                    borderRadius: 4,
                    background: accent,
                    opacity: 0.55 + (j % 3) * 0.12,
                  }}
                />
              ))}
            </div>
          );
        })}
      </div>

      {verdict ? (
        <div
          style={{
            marginTop: 24,
            marginLeft: outX,
            display: "inline-flex",
            alignItems: "center",
            gap: 12,
            padding: "10px 20px",
            borderRadius: 999,
            border: `1px solid ${accent}88`,
            background: `${accent}16`,
            color: accent,
            fontFamily: F.bold,
            fontSize: 24,
            opacity: verdictT,
            translate: `0px ${(1 - verdictT) * 10}px`,
          }}
        >
          {verdict}
        </div>
      ) : null}
    </div>
  );
};
