import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Waveform } from "../../shared/Waveform";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Cross-attention with a cache that is filled once: the clip and its
 * encoded frames on the left, one K/V slab per decoder layer in the middle
 * (filled in a single sweep on `fillAt`), a learned gate between each slab
 * and its layer, and decode steps on the right that read every slab without
 * ever refilling it. The counter under the slabs is the claim: it reads ×1
 * however many tokens come out.
 */
export const CrossKV: React.FC<{
  layers?: number;
  gates: number[];
  rowsAt: number;
  fillAt: number;
  doneAt: number;
  decodeAt: number;
  every?: number;
  delay?: number;
}> = ({ layers = 8, gates, rowsAt, fillAt, doneAt, decodeAt, every = 8, delay = 0 }) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const doneP = interpolate(frame, [doneAt, doneAt + 12], [0, 1], { ...clamp, easing: EASE });
  const steps = Math.max(0, Math.floor((frame - decodeAt) / every) + 1);
  const pulse = frame >= decodeAt ? 1 - ((frame - decodeAt) % every) / every : 0;
  const rowH = 52;
  const rowGap = 12;

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 40, opacity: enter }}>
      {/* Clip → encoder output */}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, width: 250 }}>
        <Waveform width={230} height={80} bars={20} color={C.neon} seed="xkv" amplitude={0.8} />
        <div
          style={{
            width: 230,
            padding: "16px 0",
            borderRadius: 12,
            border: `1.5px solid ${C.teal}`,
            background: `${C.teal}22`,
            textAlign: "center",
            fontFamily: F.bold,
            fontSize: 28,
            color: C.white,
          }}
        >
          Encoder
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>375 frames</div>
      </div>

      <svg width={70} height={30} viewBox="0 0 70 30">
        <path d="M2 15 H60 M48 4 L64 15 L48 26" stroke={C.gray} strokeWidth={3} fill="none" />
      </svg>

      {/* K/V slabs, gates, decoder layers */}
      <div style={{ display: "flex", flexDirection: "column", gap: rowGap }}>
        {Array.from({ length: layers }, (_, i) => {
          const at = rowsAt + i * 3;
          const rowP = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
          const fill = interpolate(frame, [fillAt + i * 2, fillAt + i * 2 + 16], [0, 1], { ...clamp, easing: EASE });
          const g = gates[i % gates.length];
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                height: rowH,
                gap: 0,
                opacity: rowP,
                translate: `${(1 - rowP) * 20}px 0px`,
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: 300,
                  height: rowH - 8,
                  borderRadius: 8,
                  border: `1.5px solid ${fill > 0.5 ? C.neon : `${C.gray}55`}`,
                  background: `${C.bgDeep}cc`,
                  overflow: "hidden",
                  boxShadow: fill > 0.9 ? glow(C.neon, 0.15 + pulse * 0.35) : "none",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: `repeating-linear-gradient(90deg, ${C.neon}55 0px, ${C.neon}55 3px, ${C.neon}22 3px, ${C.neon}22 6px)`,
                    transformOrigin: "left center",
                    scale: `${fill} 1`,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: F.mono,
                    fontSize: 20,
                    color: C.white,
                    opacity: fill,
                  }}
                >
                  K · V
                </div>
              </div>
              {/* Gate: a valve whose opening is learned per layer. */}
              <div style={{ position: "relative", width: 110, height: rowH, display: "flex", alignItems: "center" }}>
                <div style={{ width: "100%", height: 3, background: `${C.neon}${pulse > 0 ? "cc" : "55"}` }} />
                <div
                  style={{
                    position: "absolute",
                    left: 55 - 18,
                    top: rowH / 2 - 18,
                    width: 36,
                    height: 36,
                    borderRadius: 999,
                    background: C.bg,
                    border: `2px solid ${C.teal}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      width: 22 * g + 4,
                      height: 22 * g + 4,
                      borderRadius: 999,
                      background: C.neon,
                      opacity: 0.85,
                    }}
                  />
                </div>
              </div>
              <div
                style={{
                  width: 190,
                  height: rowH - 8,
                  borderRadius: 8,
                  border: `1.5px solid ${C.teal}aa`,
                  background: `${C.panel}cc`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.mono,
                  fontSize: 20,
                  color: C.gray,
                }}
              >
                decoder {i + 1}
              </div>
            </div>
          );
        })}
      </div>

      {/* Counters */}
      <div style={{ display: "flex", flexDirection: "column", gap: 40, width: 300 }}>
        <div style={{ opacity: interpolate(frame, [fillAt + 20, fillAt + 32], [0, 1], clamp) }}>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2 }}>AUDIO K/V COMPUTED</div>
          <div style={{ fontFamily: F.display, fontSize: 96, color: C.white, textShadow: textGlow(C.neon, 0.8) }}>×1</div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 22,
              color: C.neon,
              opacity: doneP,
              translate: `0px ${(1 - doneP) * 10}px`,
            }}
          >
            375 frames × 8 layers
          </div>
        </div>
        <div style={{ opacity: interpolate(frame, [decodeAt - 6, decodeAt + 6], [0, 1], clamp) }}>
          <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2 }}>DECODE STEPS</div>
          <div style={{ fontFamily: F.display, fontSize: 96, color: C.white }}>{steps}</div>
        </div>
      </div>
    </div>
  );
};
