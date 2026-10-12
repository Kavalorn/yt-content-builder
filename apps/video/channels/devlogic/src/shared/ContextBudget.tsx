import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type BudgetSegment = {
  size: number;
  /** `tool` — a tool description; `stub` — a tool known by name only;
   * `system` — fixed instructions; `chat` — the conversation itself. */
  kind?: "tool" | "stub" | "system" | "chat";
  accent?: string;
  at?: number;
};

export type BudgetBracket = { from: number; to: number; label: string; at?: number; color?: string };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const TINT: Record<NonNullable<BudgetSegment["kind"]>, string> = {
  tool: C.qwen,
  stub: C.teal,
  system: C.gray,
  chat: C.neon,
};

/**
 * The context window as one budget bar: what is put into it, in the order it
 * goes in, and the share that is gone before the conversation has started.
 *
 * `ContextWindow` is about how much of a long *input* each model can see;
 * `MemoryStack` is a GPU's memory in gigabytes. This one is about what the
 * harness itself spends of the window — tool descriptions, system prompt —
 * against what is left for the work. Segments are append-only and grow from
 * their left edge (`scaleX`), so loading something later never reflows what
 * is already there: a tool that arrives on demand lands after the message
 * that needed it, which is where it really sits in the context.
 *
 * `brackets` name a run of segments from above (a server and its tools);
 * `marker` drops a line at the end of a segment ("first message"); the meter
 * on the right is the used share, counted live.
 */
export const ContextBudget: React.FC<{
  segments: BudgetSegment[];
  capacity: number;
  label?: string;
  sub?: string;
  brackets?: BudgetBracket[];
  marker?: { after: number; label: string; at?: number };
  meterLabel?: string;
  freeLabel?: string;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  segments,
  capacity,
  label,
  sub,
  brackets = [],
  marker,
  meterLabel = "used",
  freeLabel = "free",
  width = 1600,
  height = 110,
  accent = C.neon,
  delay = 0,
  stagger = 3,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  const xs: number[] = [];
  let cum = 0;
  segments.forEach((s) => {
    xs.push((cum / capacity) * width);
    cum += s.size;
  });
  const grow = segments.map((s, i) =>
    interpolate(frame, [s.at ?? delay + 6 + i * stagger, (s.at ?? delay + 6 + i * stagger) + 10], [0, 1], {
      ...clamp,
      easing: EASE,
    }),
  );
  const used = segments.reduce((acc, s, i) => acc + s.size * grow[i], 0);
  const usedEnd = (used / capacity) * width;
  const pct = Math.round((used / capacity) * 100);

  return (
    <div style={{ width, opacity: enter, ...style }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
          {label ? <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{label}</span> : null}
          {sub ? <span style={{ fontFamily: F.regular, fontSize: 24, color: C.gray }}>{sub}</span> : null}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
          <span style={{ fontFamily: F.bold, fontSize: 48, color: pct > 25 ? C.qwen : accent, fontVariantNumeric: "tabular-nums" }}>
            {pct}%
          </span>
          <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{meterLabel}</span>
        </div>
      </div>

      <div style={{ position: "relative", height: brackets.length ? 44 : 0 }}>
        {brackets.map((b, k) => {
          const bt = interpolate(frame, [b.at ?? delay, (b.at ?? delay) + 10], [0, 1], clamp);
          const x0 = xs[b.from];
          const x1 = xs[b.to] + (segments[b.to].size / capacity) * width;
          const col = b.color ?? C.qwen;
          return (
            <div key={k} style={{ position: "absolute", left: x0, width: x1 - x0, top: 0, height: 44, opacity: bt }}>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  bottom: 4,
                  height: 12,
                  borderLeft: `2px solid ${col}`,
                  borderRight: `2px solid ${col}`,
                  borderTop: `2px solid ${col}`,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: 0,
                  textAlign: "center",
                  fontFamily: F.mono,
                  fontSize: 19,
                  color: col,
                  whiteSpace: "nowrap",
                }}
              >
                {b.label}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: "relative",
          width,
          height,
          borderRadius: 14,
          border: `1px solid ${C.gray}55`,
          background: `repeating-linear-gradient(135deg, ${C.panel}55 0 10px, transparent 10px 20px), ${C.bgDeep}cc`,
          overflow: "hidden",
        }}
      >
        {segments.map((s, i) => {
          const kind = s.kind ?? "tool";
          const tint = s.accent ?? TINT[kind];
          const w = (s.size / capacity) * width;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: xs[i],
                top: kind === "stub" ? height * 0.3 : 0,
                width: Math.max(2, w - (kind === "stub" ? 2 : 1)),
                height: kind === "stub" ? height * 0.4 : height,
                background: kind === "chat" ? `${tint}55` : `${tint}${kind === "system" ? "40" : "4a"}`,
                borderRight: `1px solid ${tint}`,
                boxShadow: kind === "chat" ? `inset 0 0 18px ${tint}55` : "none",
                transform: `scaleX(${grow[i]})`,
                transformOrigin: "left",
              }}
            />
          );
        })}
        <div
          style={{
            position: "absolute",
            right: 22,
            top: 0,
            bottom: 0,
            display: "flex",
            alignItems: "center",
            fontFamily: F.mono,
            fontSize: 22,
            color: `${C.gray}aa`,
            opacity: usedEnd < width - 140 ? 1 : 0,
          }}
        >
          {freeLabel}
        </div>
      </div>

      {marker ? (
        <MarkerLine
          x={xs[marker.after] + (segments[marker.after].size / capacity) * width}
          label={marker.label}
          at={marker.at ?? segments[marker.after].at ?? delay}
          height={height}
          accent={accent}
        />
      ) : null}
    </div>
  );
};

const MarkerLine: React.FC<{ x: number; label: string; at: number; height: number; accent: string }> = ({
  x,
  label,
  at,
  height,
  accent,
}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ position: "relative", height: 52, opacity: t }}>
      <div
        style={{
          position: "absolute",
          left: x - 2,
          top: -height - 8,
          width: 4,
          height: height + 22,
          background: accent,
          boxShadow: glow(accent, 0.8),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: x - 200,
          width: 400,
          top: 18,
          textAlign: "center",
          fontFamily: F.mono,
          fontSize: 22,
          color: accent,
        }}
      >
        {label}
      </div>
    </div>
  );
};
