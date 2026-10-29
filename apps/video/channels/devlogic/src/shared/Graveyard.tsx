import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow, useEnter } from "./theme";

export type Headstone = {
  label: string;
  /** Epitaph under the name. */
  sub?: string;
  /** Frame the stone starts rising out of the ground. */
  at?: number;
  /** Dashed outline with a question mark — a plot kept for one not yet dead. */
  empty?: boolean;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Deterministic 0…1 noise for the crowd placement.
const rand = (i: number, salt: number) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Things that are dead, each under its own headstone, standing on one patch
 * of ground — skills, products, formats that were sold as the future and are
 * not. A stone rises out of the ground at its `at` carrying a name and an
 * epitaph; an `empty` stone is a dashed plot with a question mark, kept for
 * the one that has not died yet (or the viewer's own). `crowd` + `crowdAt`
 * fill the ground behind with smaller stones: "and there are many more".
 *
 * Why not `Ledger` (`missing` rows) or `TierBoard` (`struckAt`): those cross
 * an entry out in place, a statement about one inventory. A graveyard is a
 * statement about time — these were alive and are not — and the ground they
 * rise from is what makes that read without a word.
 */
export const Graveyard: React.FC<{
  stones: Headstone[];
  crowd?: number;
  crowdAt?: number;
  crowdEvery?: number;
  stoneWidth?: number;
  stoneHeight?: number;
  gap?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  stones,
  crowd = 0,
  crowdAt = 0,
  crowdEvery = 2,
  stoneWidth = 300,
  stoneHeight = 340,
  gap = 60,
  width = 1600,
  height = 560,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = useEnter(delay, 14);
  const groundY = height - 70;

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      {/* Crowd behind: smaller, dimmer stones on a few back rows. */}
      {Array.from({ length: crowd }, (_, i) => {
        const at = crowdAt + i * crowdEvery;
        const t = interpolate(frame, [at, at + 18], [0, 1], { ...clamp, easing: EASE });
        const w = 56 + rand(i, 1) * 50;
        const h = w * (1.2 + rand(i, 2) * 0.35);
        const x = rand(i, 3) * (width - w);
        const back = rand(i, 4);
        const base = groundY - 16 - back * 70;
        return (
          <div
            key={`c${i}`}
            style={{
              position: "absolute",
              left: x,
              top: base - h,
              width: w,
              height: h,
              overflow: "hidden",
              opacity: t * (0.55 - back * 0.3),
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: `${w / 2}px ${w / 2}px 4px 4px`,
                background: `linear-gradient(180deg, #3a434c, ${C.bg})`,
                border: "1px solid rgba(255,255,255,0.06)",
                translate: `0px ${(1 - t) * h}px`,
              }}
            />
          </div>
        );
      })}

      {/* Ground. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: groundY,
          bottom: 0,
          background: `linear-gradient(180deg, ${C.bgDeep}, transparent)`,
          borderTop: `2px solid ${C.teal}66`,
          boxShadow: `0 -10px 40px ${C.teal}18`,
        }}
      />

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: groundY - stoneHeight,
          height: stoneHeight,
          display: "flex",
          justifyContent: "center",
          gap,
        }}
      >
        {stones.map((s, i) => {
          const at = s.at ?? delay + i * 12;
          const t = interpolate(frame, [at, at + 22], [0, 1], { ...clamp, easing: EASE });
          return (
            <div key={i} style={{ width: stoneWidth, height: stoneHeight, overflow: "hidden" }}>
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  translate: `0px ${(1 - t) * stoneHeight}px`,
                  borderRadius: `${stoneWidth / 2}px ${stoneWidth / 2}px 10px 10px`,
                  background: s.empty
                    ? `${accent}0c`
                    : `linear-gradient(180deg, #46505a 0%, #2a3138 55%, #1f252b 100%)`,
                  border: s.empty ? `3px dashed ${accent}aa` : "1px solid rgba(255,255,255,0.1)",
                  boxShadow: s.empty ? glow(accent, 0.6) : "inset 0 10px 30px rgba(255,255,255,0.05), 0 20px 40px rgba(0,0,0,0.5)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "40px 26px 30px",
                  gap: 16,
                  textAlign: "center",
                }}
              >
                {s.empty ? (
                  <div style={{ fontFamily: F.bold, fontSize: stoneWidth * 0.42, lineHeight: 1, color: accent, textShadow: textGlow(accent, 1.2) }}>
                    ?
                  </div>
                ) : (
                  <div style={{ width: stoneWidth * 0.3, height: 3, borderRadius: 2, background: "rgba(0,0,0,0.45)", boxShadow: "0 1px 0 rgba(255,255,255,0.12)" }} />
                )}
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: Math.round(stoneWidth * 0.115),
                    lineHeight: 1.12,
                    color: s.empty ? C.white : "#d4dbe1",
                    textShadow: s.empty ? undefined : "0 2px 0 rgba(0,0,0,0.65)",
                  }}
                >
                  {s.label}
                </div>
                {s.sub ? (
                  <div
                    style={{
                      fontFamily: F.mono,
                      fontSize: Math.round(stoneWidth * 0.068),
                      color: C.gray,
                      letterSpacing: 1,
                    }}
                  >
                    {s.sub}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
