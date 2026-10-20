import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";
import { makeSeries } from "./series";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const CELL = 46;
export const CELL_GAP = 8;
const STEP = CELL + CELL_GAP;
const BAR_H = 120;

const VALUES = makeSeries({ n: 20, seed: 8, trend: 0.25, season: 0.25, period: 7, noise: 0.08, lo: 0.25, hi: 0.95 });

/**
 * One training window, drawn as its observed values, in two ways of turning
 * it into a forecasting task.
 *
 * `mask` — the rivals' way: the last `predict` values are blacked out so they
 * can be predicted, which makes them look like missing data and drops them
 * from the context bracket. `keep` — Timestral's way: every value stays in
 * place inside the context, and learned forecast tokens are appended after
 * the window and read back over it; `twiceAt` paints each value as both a
 * target and context.
 */
export const MaskedWindow: React.FC<{
  mode: "mask" | "keep";
  predict?: number;
  at: number;
  maskAt?: number;
  missingAt?: number;
  contextAt?: number;
  tokensAt?: number;
  readAt?: number;
  twiceAt?: number;
  accent?: string;
}> = ({ mode, predict = 6, at, maskAt = 0, missingAt, contextAt = 0, tokensAt = 0, readAt = 0, twiceAt, accent = C.neon }) => {
  const frame = useCurrentFrame();
  const n = VALUES.length;
  const firstMasked = n - predict;
  const mask = mode === "mask" ? interpolate(frame, [maskAt, maskAt + 14], [0, 1], { ...clamp, easing: EASE }) : 0;
  const miss = missingAt === undefined ? 0 : interpolate(frame, [missingAt, missingAt + 12], [0, 1], { ...clamp, easing: EASE });
  const ctx = interpolate(frame, [contextAt, contextAt + 16], [0, 1], { ...clamp, easing: EASE });
  const tok = mode === "keep" ? interpolate(frame, [tokensAt, tokensAt + 16], [0, 1], { ...clamp, easing: EASE }) : 0;
  const read = mode === "keep" ? interpolate(frame, [readAt, readAt + 24], [0, 1], { ...clamp, easing: EASE }) : 0;
  const twice = twiceAt === undefined ? 0 : interpolate(frame, [twiceAt, twiceAt + 14], [0, 1], { ...clamp, easing: EASE });
  const ctxSlots = mode === "mask" ? firstMasked : n;
  const tokenLeft = n * STEP + 34;
  const totalW = mode === "keep" ? tokenLeft + predict * STEP : n * STEP;

  return (
    <div style={{ position: "relative", width: totalW, height: BAR_H + 90 }}>
      {/* the values */}
      {VALUES.map((v, i) => {
        const p = interpolate(frame, [at + i * 1.2, at + i * 1.2 + 10], [0, 1], { ...clamp, easing: EASE });
        const hidden = i >= firstMasked ? mask : 0;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: i * STEP,
              top: 0,
              width: CELL,
              height: BAR_H,
              borderRadius: 8,
              background: C.panelSoft,
              border: `1.5px solid ${twice > 0 ? accent : C.teal + "66"}`,
              boxShadow: twice > 0 ? glow(accent, 0.35 * twice) : "none",
              overflow: "hidden",
              opacity: p,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 6,
                right: 6,
                bottom: 6,
                height: (BAR_H - 12) * v,
                borderRadius: 5,
                background: twice > 0.5 ? `linear-gradient(0deg, ${C.teal}, ${accent})` : C.white,
                opacity: 0.85 * (1 - hidden),
                transformOrigin: "center bottom",
                scale: `1 ${1 - hidden}`,
              }}
            />
            {/* blacked out */}
            <div
              style={{
                position: "absolute",
                inset: 0,
                background: `repeating-linear-gradient(135deg, ${C.bgDeep} 0 8px, #0A0C0F 8px 16px)`,
                opacity: hidden,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 30,
                color: C.gray,
              }}
            >
              ?
            </div>
          </div>
        );
      })}

      {/* "these now look like missing data" */}
      {mode === "mask" ? (
        <div
          style={{
            position: "absolute",
            left: firstMasked * STEP,
            top: -66,
            width: predict * STEP - CELL_GAP,
            display: "flex",
            justifyContent: "center",
            opacity: miss,
            translate: `0 ${(1 - miss) * 10}px`,
          }}
        >
          <span
            style={{
              padding: "6px 16px",
              borderRadius: 10,
              border: `1.5px solid ${C.gray}`,
              background: C.bgDeep,
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 2,
              color: C.gray,
              whiteSpace: "nowrap",
            }}
          >
            MASKED = MISSING
          </span>
        </div>
      ) : null}

      {/* forecast tokens, and what they read */}
      {mode === "keep" ? (
        <>
          <svg
            width={totalW}
            height={140}
            style={{ position: "absolute", left: 0, top: -140, overflow: "visible" }}
          >
            {Array.from({ length: predict }, (_, k) => {
              const tx = tokenLeft + k * STEP + CELL / 2;
              return [2, 7, 12, 17].map((h, j) => {
                const hx = h * STEP + CELL / 2;
                const lift = 40 + (tx - hx) * 0.09;
                return (
                  <path
                    key={`${k}-${j}`}
                    d={`M ${tx} 136 C ${tx} ${136 - lift}, ${hx} ${136 - lift}, ${hx} 136`}
                    fill="none"
                    stroke={accent}
                    strokeWidth={1.6}
                    opacity={0.5}
                    pathLength={1}
                    strokeDasharray={1}
                    strokeDashoffset={1 - read}
                  />
                );
              });
            })}
          </svg>
          {Array.from({ length: predict }, (_, k) => (
            <div
              key={k}
              style={{
                position: "absolute",
                left: tokenLeft + k * STEP,
                top: 0,
                width: CELL,
                height: BAR_H,
                borderRadius: 8,
                border: `2px solid ${accent}`,
                background: `${accent}22`,
                boxShadow: glow(accent, 0.6),
                opacity: tok,
                translate: `${(1 - tok) * 20}px 0`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div style={{ width: 12, height: 12, borderRadius: 999, background: accent }} />
            </div>
          ))}
        </>
      ) : null}

      {/* the context bracket */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: BAR_H + 16,
          width: ctxSlots * STEP - CELL_GAP,
          opacity: ctx,
        }}
      >
        <div
          style={{
            height: 16,
            borderLeft: `2px solid ${accent}`,
            borderRight: `2px solid ${accent}`,
            borderBottom: `2px solid ${accent}`,
            borderRadius: "0 0 8px 8px",
            transformOrigin: "left center",
            scale: `${ctx} 1`,
          }}
        />
        <div
          style={{
            marginTop: 10,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            color: accent,
            whiteSpace: "nowrap",
          }}
        >
          CONTEXT · {ctxSlots} / {n}
        </div>
      </div>
      {mode === "keep" ? (
        <div
          style={{
            position: "absolute",
            left: tokenLeft,
            top: BAR_H + 26,
            width: predict * STEP - CELL_GAP,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            color: accent,
            opacity: tok,
            whiteSpace: "nowrap",
          }}
        >
          FORECAST TOKENS
        </div>
      ) : null}
    </div>
  );
};
