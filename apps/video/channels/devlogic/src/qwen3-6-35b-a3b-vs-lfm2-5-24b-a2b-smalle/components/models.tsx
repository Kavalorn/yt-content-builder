import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Logo } from "../../shared/Logo";
import { C, EASE, F, glow } from "../../shared/theme";

/** This film's resource folder under public/resources. */
export const DIR = "yt-video-56";

/**
 * The two corners. LFM, the smaller model and the film's subject, owns the
 * channel neon. Qwen gets the violet that sits next to its own brand mark
 * (#6950EF), so the logo and every bar of Qwen's read as one thing.
 */
export const LFM = C.neon;
export const LFM_DEEP = C.teal;
export const QWEN = C.minimax;
export const QWEN_DEEP = C.minimaxDeep;

export const NAME = {
  lfm: "LFM2.5-24B-A2B",
  qwen: "Qwen3.6-35B-A3B",
} as const;

export type ModelKey = keyof typeof NAME;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Liquid AI has no mark in this film's library, and a logo must not be made
 * up — so LFM gets a plain monogram tile in the channel neon instead.
 */
export const LfmMark: React.FC<{ size?: number; delay?: number }> = ({ size = 64, delay = 0 }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.24,
        border: `2px solid ${LFM}`,
        background: `${LFM}14`,
        boxShadow: glow(LFM, 0.5),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.mono,
        fontWeight: 700,
        fontSize: size * 0.3,
        color: LFM,
        letterSpacing: 1,
        opacity: e,
        translate: `0 ${(1 - e) * 12}px`,
        flexShrink: 0,
      }}
    >
      LFM
    </div>
  );
};

export const QwenMark: React.FC<{ size?: number; delay?: number }> = ({ size = 64, delay = 0 }) => (
  <Logo name="qwen" dir={DIR} size={size} delay={delay} />
);

export const ModelMark: React.FC<{ model: ModelKey; size?: number; delay?: number }> = ({
  model,
  size,
  delay,
}) => (model === "lfm" ? <LfmMark size={size} delay={delay} /> : <QwenMark size={size} delay={delay} />);

/** Mark + full model name, with an optional maker line. */
export const ModelTag: React.FC<{
  model: ModelKey;
  size?: number;
  maker?: boolean;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ model, size = 44, maker = true, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const color = model === "lfm" ? LFM : QWEN;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: size * 0.45,
        opacity: e,
        translate: `0 ${(1 - e) * 14}px`,
        ...style,
      }}
    >
      <ModelMark model={model} size={size * 1.4} delay={delay} />
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ fontFamily: F.bold, fontSize: size, color: C.white, whiteSpace: "nowrap" }}>
          {NAME[model]}
        </span>
        {maker ? (
          <span
            style={{
              fontFamily: F.mono,
              fontSize: size * 0.42,
              color,
              letterSpacing: 3,
              textTransform: "uppercase",
            }}
          >
            {model === "lfm" ? "Liquid AI" : "Alibaba"}
          </span>
        ) : null}
      </div>
    </div>
  );
};

/**
 * A model's parameter count as cells, one cell per billion, with the active
 * ones lit. Same `cell` for both models means the bigger block is visibly
 * bigger — the whole cold-open point is that nobody has to read a number.
 */
export const ParamBlock: React.FC<{
  total: number;
  active: number;
  cols: number;
  accent: string;
  cell?: number;
  gap?: number;
  delay?: number;
  litAt?: number;
  /** Lit cells breathe slightly after landing. */
  pulse?: boolean;
}> = ({ total, active, cols, accent, cell = 46, gap = 8, delay = 0, litAt = 30, pulse = true }) => {
  const frame = useCurrentFrame();
  const lit = new Set(
    Array.from({ length: active }, (_, i) => Math.floor(((i + 0.5) * total) / active + cols / 2) % total),
  );
  const rows = Math.ceil(total / cols);
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
        gridTemplateRows: `repeat(${rows}, ${cell}px)`,
        gap,
      }}
    >
      {Array.from({ length: total }, (_, i) => {
        const at = delay + ((i * 5) % total) * 0.6;
        const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
        const on = lit.has(i);
        const l = on ? interpolate(frame, [litAt, litAt + 12], [0, 1], { ...clamp, easing: EASE }) : 0;
        const breathe = pulse && on ? 0.85 + 0.15 * Math.sin((frame - litAt) / 9) : 1;
        return (
          <div
            key={i}
            style={{
              borderRadius: cell * 0.18,
              border: `1.5px solid ${on && l > 0.5 ? accent : `${C.gray}40`}`,
              background: on ? `${accent}${Math.round(l * 230).toString(16).padStart(2, "0")}` : `${C.panel}aa`,
              boxShadow: on ? glow(accent, l * breathe) : "none",
              opacity: e,
              translate: `0 ${(1 - e) * 10}px`,
            }}
          />
        );
      })}
    </div>
  );
};
