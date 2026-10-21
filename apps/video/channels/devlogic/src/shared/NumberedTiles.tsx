import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type NamedTile = {
  /** 0-based position in the list. */
  index: number;
  label: string;
  sub?: string;
  mark?: React.ReactNode;
  /** Frame the name is written into the tile. */
  at?: number;
};

/**
 * A numbered list of `count` entries where only the ones the film can name
 * are named — the rest keep their number and placeholder bars.
 *
 * `Ledger` is a requirements list where every row has a label; `BulletList`
 * has no numbers at all. When a source says "nine decisions, this one is
 * number three" and the other eight are not ours to guess at, the honest
 * picture is all nine slots with their numbers, one of them filled in and lit
 * (`focus`), and the others left blank rather than invented.
 */
export const NumberedTiles: React.FC<{
  count: number;
  cols?: number;
  named?: NamedTile[];
  focus?: number | null;
  focusAt?: number;
  dimOthers?: number;
  tileWidth?: number;
  tileHeight?: number;
  gap?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  count,
  cols = 3,
  named = [],
  focus = null,
  focusAt = 0,
  dimOthers = 0.45,
  tileWidth = 300,
  tileHeight = 150,
  gap = 22,
  accent = C.neon,
  delay = 0,
  stagger = 4,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const ramp = (at: number, dur = 14) => interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });
  const f = focus === null ? 0 : ramp(focusAt, 16);

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: `repeat(${cols}, ${tileWidth}px)`,
        gap,
        ...style,
      }}
    >
      {Array.from({ length: count }, (_, i) => {
        const e = ramp(delay + i * stagger);
        const name = named.find((n) => n.index === i);
        const n = name ? ramp(name.at ?? delay, 14) : 0;
        const on = focus === i;
        const lit = on ? f : 0;
        return (
          <div
            key={i}
            style={{
              position: "relative",
              width: tileWidth,
              height: tileHeight,
              borderRadius: 18,
              padding: "18px 22px",
              boxSizing: "border-box",
              background: lit > 0 ? `${accent}14` : "rgba(42, 50, 58, 0.7)",
              border: `2px solid ${lit > 0 ? accent : `${C.gray}33`}`,
              boxShadow: lit > 0 ? glow(accent, lit) : "none",
              opacity: e * (focus !== null && !on ? 1 - f * (1 - dimOthers) : 1),
              translate: `0px ${(1 - e) * 18}px`,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 30,
                color: lit > 0 ? accent : C.gray,
              }}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            {name ? (
              <div style={{ opacity: n, translate: `0px ${(1 - n) * 10}px`, display: "flex", alignItems: "center", gap: 14 }}>
                {name.mark}
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{name.label}</span>
                  {name.sub ? (
                    <span style={{ fontFamily: F.mono, fontSize: 17, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
                      {name.sub}
                    </span>
                  ) : null}
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ height: 12, width: "78%", borderRadius: 6, background: `${C.gray}33` }} />
                <div style={{ height: 12, width: "52%", borderRadius: 6, background: `${C.gray}22` }} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
