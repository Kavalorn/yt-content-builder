import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow, textGlow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A network section as a column of identical blocks, block 1 at the bottom.
 * `lit` blocks run; the ones above it are drawn as dashed outlines, still
 * there but skipped. `litFn` lets a caller animate `lit` frame by frame.
 */
export const BlockColumn: React.FC<{
  label: string;
  sub?: string;
  blocks: number;
  lit?: number | ((frame: number) => number);
  accent?: string;
  blockWidth?: number;
  blockHeight?: number;
  gap?: number;
  blockText?: string;
  delay?: number;
  stagger?: number;
  children?: React.ReactNode;
}> = ({
  label,
  sub,
  blocks,
  lit,
  accent = C.neon,
  blockWidth = 300,
  blockHeight = 46,
  gap = 10,
  blockText,
  delay = 0,
  stagger = 3,
  children,
}) => {
  const frame = useCurrentFrame();
  const litNow = typeof lit === "function" ? lit(frame) : lit ?? blocks;
  const headP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
      <div style={{ position: "relative", display: "flex", flexDirection: "column-reverse", gap }}>
        {Array.from({ length: blocks }, (_, i) => {
          const at = delay + i * stagger;
          const p = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
          const on = interpolate(litNow - i, [0, 1], [0, 1], clamp);
          return (
            <div
              key={i}
              style={{
                width: blockWidth,
                height: blockHeight,
                borderRadius: 10,
                boxSizing: "border-box",
                border: on > 0.5 ? `1.5px solid ${accent}cc` : `1.5px dashed ${C.gray}66`,
                background: `linear-gradient(90deg, ${accent}${on > 0.5 ? "40" : "08"}, ${accent}${on > 0.5 ? "18" : "04"})`,
                boxShadow: on > 0.5 ? glow(accent, 0.25) : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 18px",
                fontFamily: F.mono,
                fontSize: 20,
                color: on > 0.5 ? C.white : `${C.gray}88`,
                opacity: p * (0.35 + on * 0.65),
                translate: `0px ${(1 - p) * 14}px`,
              }}
            >
              <span>{blockText}</span>
              <span>{i + 1}</span>
            </div>
          );
        })}
        {children}
      </div>
      <div style={{ textAlign: "center", opacity: headP }}>
        <div style={{ fontFamily: F.bold, fontSize: 38, color: accent }}>{label}</div>
        {sub ? (
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, marginTop: 6 }}>{sub}</div>
        ) : null}
      </div>
    </div>
  );
};

export type DepthStep = { at: number; depth: number };

/**
 * Two sections of one model side by side, where one always runs whole and the
 * other runs only as deep as you ask: a fixed encoder next to a decoder whose
 * every depth from `min` upward is a trained exit (matryoshka / early-exit
 * models, layer-dropped deployments).
 *
 * `LayerStack` is a physical cross-section — slabs of different materials,
 * one highlighted. `StepLadder` is milestones. Neither has a *chosen depth*:
 * here `steps` moves the cut on the selectable column over time, the exits
 * are marked as rungs with their depth numbers, and the fixed column carries
 * a lock so "the encoder is never cut" is drawn rather than said.
 */
export const DepthSelect: React.FC<{
  fixed: { label: string; sub?: string; blocks: number; accent?: string };
  select: { label: string; sub?: string; blocks: number; min: number; accent?: string };
  steps: DepthStep[];
  exitsAt?: number;
  lockAt?: number;
  lockLabel?: string;
  pointerLabel?: string;
  blockWidth?: number;
  blockHeight?: number;
  gap?: number;
  columnGap?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  fixed,
  select,
  steps,
  exitsAt,
  lockAt,
  lockLabel,
  pointerLabel = "depth",
  blockWidth = 300,
  blockHeight = 46,
  gap = 10,
  columnGap = 220,
  delay = 0,
  stagger = 3,
  style,
}) => {
  const frame = useCurrentFrame();
  const selAccent = select.accent ?? C.neon;
  const fixAccent = fixed.accent ?? C.teal;

  // Discrete depth, eased across 8 frames at each step so blocks fade rather than pop.
  const depthAt = (f: number) => {
    let d = select.blocks;
    let prev = select.blocks;
    let t0: number | null = null;
    for (const s of steps) {
      if (f >= s.at) {
        prev = d;
        d = s.depth;
        t0 = s.at;
      }
    }
    return t0 === null ? d : interpolate(f, [t0, t0 + 8], [prev, d], clamp);
  };
  const depth = depthAt(frame);
  const shown = Math.round(depth);
  const exitsP =
    exitsAt === undefined ? 0 : interpolate(frame, [exitsAt, exitsAt + 16], [0, 1], { ...clamp, easing: EASE });
  const firstStep = steps[0]?.at ?? Infinity;
  const pointerP = interpolate(frame, [firstStep, firstStep + 12], [0, 1], { ...clamp, easing: EASE });
  const lockP =
    lockAt === undefined ? 0 : interpolate(frame, [lockAt, lockAt + 14], [0, 1], { ...clamp, easing: EASE });
  const pitch = blockHeight + gap;

  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: columnGap, ...style }}>
      <div style={{ position: "relative" }}>
        <BlockColumn
          {...fixed}
          accent={fixAccent}
          blockWidth={blockWidth}
          blockHeight={blockHeight}
          gap={gap}
          delay={delay}
          stagger={stagger}
        />
        {lockAt !== undefined ? (
          <div
            style={{
              position: "absolute",
              top: -78,
              left: 0,
              right: 0,
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 12,
              opacity: lockP,
              translate: `0px ${(1 - lockP) * 10}px`,
              fontFamily: F.mono,
              fontSize: 24,
              color: fixAccent,
              whiteSpace: "nowrap",
            }}
          >
            <Icon name="lock" size={30} color={fixAccent} />
            {lockLabel}
          </div>
        ) : null}
      </div>

      <div style={{ position: "relative" }}>
        <BlockColumn
          {...select}
          accent={selAccent}
          lit={depthAt}
          blockWidth={blockWidth}
          blockHeight={blockHeight}
          gap={gap}
          delay={delay + 6}
          stagger={stagger}
        >
          {/* Exit rungs: every trained depth, numbered. */}
          {Array.from({ length: select.blocks - select.min + 1 }, (_, k) => {
            const d = select.min + k;
            const y = (d - 1) * pitch;
            const current = d === shown && pointerP > 0;
            return (
              <div
                key={d}
                style={{
                  position: "absolute",
                  left: blockWidth + 14,
                  bottom: y + blockHeight / 2,
                  translate: "0px 50%",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  opacity: exitsP,
                }}
              >
                <div style={{ width: 22, height: 2.5, background: current ? selAccent : `${C.gray}88` }} />
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 22,
                    color: current ? selAccent : C.gray,
                    textShadow: current ? textGlow(selAccent, 0.5) : "none",
                  }}
                >
                  {d}
                </div>
              </div>
            );
          })}
          {/* Pointer at the chosen depth. */}
          <div
            style={{
              position: "absolute",
              right: blockWidth + 18,
              bottom: (depth - 1) * pitch + blockHeight / 2,
              translate: "0px 50%",
              display: "flex",
              alignItems: "center",
              gap: 10,
              opacity: pointerP,
              whiteSpace: "nowrap",
            }}
          >
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 24,
                color: C.bg,
                background: selAccent,
                padding: "6px 14px",
                borderRadius: 8,
                boxShadow: glow(selAccent, 0.6),
              }}
            >
              {pointerLabel} {shown}
            </div>
            <svg width={20} height={20} viewBox="0 0 20 20">
              <path d="M2 2 L18 10 L2 18 Z" fill={selAccent} />
            </svg>
          </div>
        </BlockColumn>
      </div>
    </div>
  );
};
