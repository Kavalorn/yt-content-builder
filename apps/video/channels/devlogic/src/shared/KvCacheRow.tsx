import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * What a KV cache physically is: every token that has been read leaves a key
 * and a value behind, stacked under it, and every new token looks back across
 * all of them — drawn as arcs from the newest token to each earlier one.
 *
 * `TokenStream` makes the related claim about the *tokens* (re-read or kept),
 * but the thing a serving system stores, moves and reuses is not the text, it
 * is the pair of tensors each token leaves. `PrefixCache` and `ResendLadder`
 * start one level higher, at whole prompt blocks. Here the K and V cells are
 * their own objects under every token, so "the cache grows by one pair per
 * token" and "attention reads all of it on every step" are both visible, and
 * `memoryLabel` can put a bracket around the pile and say where it lives.
 */
export const KvCacheRow: React.FC<{
  tokens: string[];
  /** How many leading tokens are the prompt. */
  prompt: number;
  /** Frame the prompt starts being read, and frames between prompt tokens. */
  readAt?: number;
  readEvery?: number;
  /** Frame the first generated token lands, and frames between them. */
  emitAt?: number;
  emitEvery?: number;
  /** Arcs from each new token back to every earlier one. */
  lookback?: boolean;
  memoryLabel?: string;
  memoryAt?: number;
  width?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  tokens,
  prompt,
  readAt = 10,
  readEvery = 4,
  emitAt = 60,
  emitEvery = 24,
  lookback = true,
  memoryLabel,
  memoryAt = 0,
  width = 1600,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  const n = tokens.length;
  const gap = 12;
  const cellW = Math.min(150, (width - gap * (n - 1)) / n);
  const arcH = 150;
  const tokenH = 66;
  const kvH = 42;
  const rowTop = arcH;
  const kvTop = rowTop + tokenH + 14;
  const height = kvTop + kvH * 2 + 8 + (memoryLabel ? 80 : 10);
  const at = (i: number) => (i < prompt ? readAt + i * readEvery : emitAt + (i - prompt) * emitEvery);
  const cx = (i: number) => i * (cellW + gap) + cellW / 2;
  const mem = interpolate(frame, [memoryAt, memoryAt + 16], [0, 1], { ...clamp, easing: EASE });
  const visible = tokens.filter((_, i) => frame >= at(i)).length;
  const memRight = visible > 0 ? (visible - 1) * (cellW + gap) + cellW : 0;

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      {lookback ? (
        <svg width={width} height={arcH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {tokens.map((_, j) => {
            if (j < prompt) return null;
            const tj = at(j);
            const next = j + 1 < n ? at(j + 1) : Infinity;
            const o =
              frame < next
                ? interpolate(frame, [tj - 2, tj + 4, tj + 16], [0, 0.9, 0.4], clamp)
                : interpolate(frame, [next, next + 6], [0.4, 0], clamp);
            if (o <= 0) return null;
            return (
              <g key={j} opacity={o}>
                {Array.from({ length: j }).map((__, i) => {
                  const x1 = cx(j);
                  const x2 = cx(i);
                  const lift = Math.min(arcH - 12, 26 + Math.abs(x1 - x2) * 0.28);
                  return (
                    <path
                      key={i}
                      d={`M ${x1} ${arcH} Q ${(x1 + x2) / 2} ${arcH - lift * 2} ${x2} ${arcH}`}
                      fill="none"
                      stroke={accent}
                      strokeWidth={2.2}
                      strokeLinecap="round"
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>
      ) : null}

      {tokens.map((t, i) => {
        const a = at(i);
        const e = interpolate(frame, [a, a + 8], [0, 1], { ...clamp, easing: EASE });
        const kv = interpolate(frame, [a + 6, a + 14], [0, 1], { ...clamp, easing: EASE });
        const generated = i >= prompt;
        const fresh = generated ? interpolate(frame, [a, a + 20], [1, 0], clamp) : 0;
        const left = i * (cellW + gap);
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: "absolute",
                left,
                top: rowTop,
                width: cellW,
                height: tokenH,
                borderRadius: 10,
                border: `2px solid ${generated ? accent : `${C.gray}88`}`,
                background: generated ? `${accent}1e` : "rgba(42,50,58,0.75)",
                boxShadow: fresh > 0 ? glow(accent, fresh * 1.2) : undefined,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: Math.min(28, cellW * 0.22),
                color: C.white,
                opacity: e,
                translate: `0px ${(1 - e) * -14}px`,
                whiteSpace: "nowrap",
                overflow: "hidden",
              }}
            >
              {t}
            </div>
            {(["K", "V"] as const).map((letter, k) => (
              <div
                key={letter}
                style={{
                  position: "absolute",
                  left: left + cellW * 0.16,
                  top: kvTop + k * (kvH + 4),
                  width: cellW * 0.68,
                  height: kvH,
                  borderRadius: 7,
                  background: k === 0 ? `${C.teal}cc` : `${C.teal}88`,
                  border: `1px solid ${accent}66`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.mono,
                  fontSize: 20,
                  color: C.white,
                  opacity: kv,
                  translate: `0px ${(1 - kv) * -10}px`,
                }}
              >
                {letter}
              </div>
            ))}
          </React.Fragment>
        );
      })}

      {memoryLabel ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: kvTop + kvH * 2 + 22,
            width: memRight,
            opacity: mem,
          }}
        >
          <div
            style={{
              height: 14,
              borderLeft: `2px solid ${accent}`,
              borderRight: `2px solid ${accent}`,
              borderBottom: `2px solid ${accent}`,
              borderRadius: "0 0 8px 8px",
            }}
          />
          <div
            style={{
              marginTop: 10,
              textAlign: "center",
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: accent,
              whiteSpace: "nowrap",
            }}
          >
            {memoryLabel}
          </div>
        </div>
      ) : null}
    </div>
  );
};
