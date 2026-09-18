import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";

type Group = { title: string; parts: string[] };

const GROUPS: Group[] = [
  { title: "self-attention", parts: ["Q", "K", "V", "O"] },
  { title: "feed-forward", parts: ["up", "gate", "down"] },
];

const Projection: React.FC<{
  name: string;
  delay: number;
  swapAt?: number;
  lit: number;
}> = ({ name, delay, swapAt, lit }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const swap =
    swapAt === undefined
      ? 0
      : interpolate(frame, [swapAt, swapAt + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  const tone = swap > 0.5 ? C.neon : C.gray;

  return (
    <div
      style={{
        width: 176,
        height: 104,
        borderRadius: 14,
        position: "relative",
        background: `${tone}${swap > 0.5 ? "18" : "10"}`,
        border: `1px solid ${tone}${swap > 0.5 ? "AA" : "44"}`,
        boxShadow: lit > 0 ? glow(C.neon, 0.5 * lit) : "none",
        opacity: p,
        translate: `0px ${(1 - p) * 14}px`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          opacity: 1 - swap,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>
          Linear
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 19, color: `${C.gray}aa` }}>
          {name} · fp16
        </span>
      </div>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          opacity: swap,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 26, color: C.neon }}>
          BitLinear
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 19, color: `${C.neon}bb` }}>
          {name} · 1.58
        </span>
      </div>
    </div>
  );
};

/**
 * One transformer block with every linear projection drawn as its own tile,
 * so the swap to `BitLinear` is a thing that happens to seven visible boxes
 * rather than a claim in a caption. Act 4 reuses it to point at the
 * feed-forward group alone.
 */
export const BitBlock: React.FC<{
  delay?: number;
  /** Frame the projections turn into BitLinear. Omit to leave them float. */
  swapAt?: number;
  /** Frames the attention / feed-forward groups get their ring. */
  attnAt?: number;
  ffnAt?: number;
  /** Dims everything except the named group. */
  only?: "attn" | "ffn";
  style?: React.CSSProperties;
}> = ({ delay = 0, swapAt, attnAt, ffnAt, only, style }) => {
  const frame = useCurrentFrame();
  const appear = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const ring = (at: number | undefined) =>
    at === undefined
      ? 0
      : interpolate(frame, [at, at + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  const lits = [ring(attnAt), ring(ffnAt)];
  const dims = [only === "ffn" ? 0.28 : 1, only === "attn" ? 0.28 : 1];

  return (
    <div
      style={{
        padding: 34,
        borderRadius: 26,
        border: `1px solid ${C.panel}`,
        background: "rgba(26,30,35,0.55)",
        display: "flex",
        flexDirection: "column",
        gap: 26,
        opacity: appear,
        ...style,
      }}
    >
      <div
        style={{
          fontFamily: F.regular,
          fontSize: 20,
          letterSpacing: 5,
          textTransform: "uppercase",
          color: C.gray,
        }}
      >
        one transformer block
      </div>

      {GROUPS.map((g, gi) => (
        <div
          key={g.title}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "16px 20px",
            borderRadius: 20,
            border: `1px solid ${lits[gi] > 0.4 ? `${C.neon}66` : "transparent"}`,
            background: lits[gi] > 0.4 ? `${C.neon}08` : "transparent",
            opacity: dims[gi],
          }}
        >
          <div
            style={{
              width: 210,
              fontFamily: F.bold,
              fontSize: 27,
              color: lits[gi] > 0.4 ? C.neon : C.gray,
            }}
          >
            {g.title}
          </div>
          <div style={{ display: "flex", gap: 16 }}>
            {g.parts.map((name, i) => (
              <Projection
                key={name}
                name={name}
                delay={delay + 10 + gi * 14 + i * 5}
                swapAt={swapAt === undefined ? undefined : swapAt + i * 4 + gi * 8}
                lit={lits[gi]}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
