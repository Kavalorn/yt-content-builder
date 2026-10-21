import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

/**
 * Many sampled answers and the one kept because the others agree with it
 * most — minimum Bayes risk decoding, self-consistency, majority vote. A grid
 * of candidate cards (each carrying the `steps` it cost, as ticks), then
 * agreement wires from every card into the kept one, and the rest dimmed but
 * left in place: the pick is only meaningful against the crowd it beat.
 *
 * `TopKGate` takes the best-*scored* `k` of a shortlist; nothing there is
 * compared with anything else. `PoolPick` picks tools out of a pool by
 * name. What this draws is the pairwise comparison itself — the kept card is
 * the hub of the wires, not the top of a ranking.
 */
export const ConsensusPick: React.FC<{
  count?: number;
  cols?: number;
  /** Index of the kept candidate. */
  pick?: number;
  /** Frame the first card lands — alone, until `multiplyAt`. */
  spawnAt?: number;
  multiplyAt?: number;
  spawnEvery?: number;
  wireAt?: number;
  pickAt?: number;
  dimTo?: number;
  /** Ticks on every card: what one candidate cost. */
  steps?: number;
  cardWidth?: number;
  cardHeight?: number;
  gap?: number;
  keptLabel?: string;
  accent?: string;
  seed?: string;
  style?: React.CSSProperties;
}> = ({
  count = 16,
  cols = 4,
  pick = 5,
  spawnAt = 0,
  multiplyAt,
  spawnEvery = 3,
  wireAt,
  pickAt,
  dimTo = 0.35,
  steps = 8,
  cardWidth = 240,
  cardHeight = 120,
  gap = 26,
  keptLabel = "kept",
  accent = C.neon,
  seed = "consensus",
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const rows = Math.ceil(count / cols);
  const W = cols * cardWidth + (cols - 1) * gap;
  const H = rows * cardHeight + (rows - 1) * gap;
  const pos = (i: number) => ({
    x: (i % cols) * (cardWidth + gap),
    y: Math.floor(i / cols) * (cardHeight + gap),
  });
  const center = (i: number) => ({ x: pos(i).x + cardWidth / 2, y: pos(i).y + cardHeight / 2 });
  const order = new Array(count).fill(0).map((_, i) => i).filter((i) => i !== 0);
  const landAt = (i: number) => (i === 0 ? spawnAt : (multiplyAt ?? spawnAt) + order.indexOf(i) * spawnEvery);
  const picked = pickAt === undefined ? 0 : interpolate(frame, [pickAt, pickAt + 14], [0, 1], { ...clamp, easing: EASE });
  const pc = center(pick);

  return (
    <div style={{ position: "relative", width: W, height: H, ...style }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {wireAt !== undefined
          ? new Array(count).fill(0).map((_, i) => {
              if (i === pick) return null;
              const p = interpolate(frame, [wireAt + i * 2, wireAt + i * 2 + 14], [0, 1], { ...clamp, easing: EASE });
              if (p <= 0) return null;
              const c = center(i);
              const strength = 0.35 + 0.65 * random(`${seed}-w-${i}`);
              return (
                <line
                  key={i}
                  x1={c.x}
                  y1={c.y}
                  x2={c.x + (pc.x - c.x) * p}
                  y2={c.y + (pc.y - c.y) * p}
                  stroke={accent}
                  strokeWidth={1.5 + strength * 3}
                  strokeOpacity={0.25 + 0.45 * strength}
                  strokeLinecap="round"
                />
              );
            })
          : null}
      </svg>
      {new Array(count).fill(0).map((_, i) => {
        const at = landAt(i);
        const p = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
        if (p <= 0) return null;
        const isPick = i === pick;
        const fade = isPick ? 1 : 1 - (1 - dimTo) * picked;
        const { x, y } = pos(i);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: cardWidth,
              height: cardHeight,
              borderRadius: 14,
              background: isPick && picked > 0 ? `${accent}1f` : C.panel,
              border: `2px solid ${isPick && picked > 0 ? accent : `${C.teal}88`}`,
              boxShadow: isPick && picked > 0 ? glow(accent, 1.2 * picked) : "0 10px 30px rgba(0,0,0,0.35)",
              opacity: p * fade,
              translate: `0px ${(1 - p) * 18}px`,
              padding: 16,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", gap: 4 }}>
              {new Array(steps).fill(0).map((__, k) => (
                <div key={k} style={{ flex: 1, height: 10, borderRadius: 3, background: `${accent}${isPick && picked > 0 ? "ff" : "99"}` }} />
              ))}
            </div>
            {[0, 1, 2].map((l) => (
              <div
                key={l}
                style={{
                  height: 9,
                  borderRadius: 5,
                  width: `${55 + 40 * random(`${seed}-l-${i}-${l}`)}%`,
                  background: `${C.gray}55`,
                }}
              />
            ))}
            {isPick && picked > 0 ? (
              <div
                style={{
                  position: "absolute",
                  right: 12,
                  bottom: 10,
                  fontFamily: F.bold,
                  fontSize: 24,
                  color: accent,
                  textShadow: textGlow(accent, 0.6),
                  opacity: picked,
                }}
              >
                {keptLabel}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
