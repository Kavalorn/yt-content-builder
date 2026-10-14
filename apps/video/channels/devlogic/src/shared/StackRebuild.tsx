import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type StackSlab = {
  label: string;
  /** Short mono caption on the right edge of the slab. */
  sub?: string;
};

/**
 * A stack that is torn down and rebuilt from the ground up: the old slabs drop
 * out of frame, then new ones land one by one, bottom first.
 *
 * `LayerStack` is a cross-section that stays put — it answers "what lives at
 * which level". This answers "the whole thing was started over": the
 * information is in the order of events (everything goes, the foundation
 * comes back first, the top comes back last), so the old stack and the new one
 * occupy exactly the same footprint and only time separates them.
 *
 * Motion is Y-translate and opacity only — no rotation, no scaling — so the
 * collapse reads as gravity rather than as a camera move.
 */
export const StackRebuild: React.FC<{
  /** Slabs, top to bottom, as the finished stack reads. */
  layers: StackSlab[];
  /** Frame the old stack starts falling. */
  collapseAt: number;
  /** Frames each old slab takes to fall out. */
  collapseOver?: number;
  /** Frame the first new slab (the bottom one) lands. */
  rebuildAt: number;
  /** Frames between consecutive new slabs. */
  rebuildEvery?: number;
  /** Caption over the old stack while it stands. */
  oldTag?: string;
  /** Caption over the new stack once the top slab is down. */
  newTag?: string;
  width?: number;
  slabHeight?: number;
  gap?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  layers,
  collapseAt,
  collapseOver = 22,
  rebuildAt,
  rebuildEvery = 8,
  oldTag,
  newTag,
  width = 760,
  slabHeight = 78,
  gap = 12,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = layers.length;
  const pitch = slabHeight + gap;
  const height = n * pitch - gap;
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

  const oldIn = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const oldOut = interpolate(frame, [collapseAt, collapseAt + 8], [1, 0], clamp);
  const topAt = rebuildAt + (n - 1) * rebuildEvery;
  const newTagIn = interpolate(frame, [topAt + 10, topAt + 24], [0, 1], { ...clamp, easing: EASE });
  const ground = interpolate(frame, [rebuildAt - 10, rebuildAt + 6], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ width, ...style }}>
      <div style={{ position: "relative", height: 46, marginBottom: 14 }}>
        {oldTag ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 4,
              color: C.gray,
              opacity: oldIn * oldOut,
            }}
          >
            {oldTag}
          </div>
        ) : null}
        {newTag ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 4,
              color: accent,
              textShadow: textGlow(accent, 0.7),
              opacity: newTagIn,
              translate: `0px ${(1 - newTagIn) * 10}px`,
            }}
          >
            {newTag}
          </div>
        ) : null}
      </div>

      <div style={{ position: "relative", height }}>
        {layers.map((l, i) => {
          // Old stack: arrives staggered, then falls in a scrambled order so
          // the collapse never looks like a tidy slide.
          const order = (i * 3 + 1) % n;
          const fallStart = collapseAt + order * 3;
          const fall = interpolate(frame, [fallStart, fallStart + collapseOver], [0, 1], {
            ...clamp,
            easing: Easing.in(Easing.quad),
          });
          const enter = interpolate(frame, [delay + i * 3, delay + i * 3 + 12], [0, 1], {
            ...clamp,
            easing: EASE,
          });

          return (
            <div
              key={`old-${l.label}`}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: i * pitch,
                height: slabHeight,
                borderRadius: 12,
                border: `2px dashed ${C.gray}66`,
                background: `${C.panel}AA`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 30px",
                opacity: enter * (1 - fall),
                translate: `0px ${fall * 560 + (1 - enter) * 16}px`,
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.gray }}>{l.label}</span>
            </div>
          );
        })}

        {layers.map((l, i) => {
          const k = n - 1 - i;
          const at = rebuildAt + k * rebuildEvery;
          const p = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });

          return (
            <div
              key={`new-${l.label}`}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: i * pitch,
                height: slabHeight,
                borderRadius: 12,
                border: `2px solid ${accent}`,
                background: `linear-gradient(90deg, ${accent}2E, ${C.bg}EE)`,
                boxShadow: glow(accent, 0.5),
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 30px",
                opacity: p,
                translate: `0px ${(1 - p) * -70}px`,
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{l.label}</span>
              {l.sub ? (
                <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 2, color: accent }}>
                  {l.sub}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      <div
        style={{
          height: 4,
          marginTop: 18,
          borderRadius: 2,
          background: accent,
          boxShadow: glow(accent, 0.8),
          scale: `${ground} 1`,
          opacity: ground,
        }}
      />
    </div>
  );
};
