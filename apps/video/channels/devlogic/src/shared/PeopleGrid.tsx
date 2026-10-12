import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, mixHex } from "./theme";

export type PeopleGroup = {
  /** How many glyphs belong to the group. Groups fill the grid in order. */
  count: number;
  color: string;
  /** 0–1: how solid the glyph is drawn once coloured. */
  fill?: number;
  /** Legend figure ("75%"). */
  value?: string;
  /** Legend text. */
  label?: string;
  /** Frame the group starts colouring in. */
  at?: number;
};

/** One person as a head and shoulders, stroke and fill set separately. */
export const PersonGlyph: React.FC<{
  size: number;
  color: string;
  fill?: number;
  stroke?: number;
  style?: React.CSSProperties;
}> = ({ size, color, fill = 0.85, stroke = 1, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={style}>
    <circle cx={12} cy={7} r={4.2} fill={color} fillOpacity={fill} stroke={color} strokeOpacity={stroke} strokeWidth={1.2} />
    <path
      d="M3.5 22.5 C3.5 16.4 7.4 13.4 12 13.4 C16.6 13.4 20.5 16.4 20.5 22.5 Z"
      fill={color}
      fillOpacity={fill}
      stroke={color}
      strokeOpacity={stroke}
      strokeWidth={1.2}
    />
  </svg>
);

/**
 * A population drawn as people — one glyph per share — with groups that
 * colour in one after another and a legend that names each of them.
 *
 * `UnitGrid` states a *size* (one cell is worth N) and lights a single run of
 * cells; `TileField` flips a random share to "failed". Neither can hold three
 * or four groups of different standing side by side, which is what a "most of
 * humanity is here, a fifth is there, a sliver is left" claim needs. Here the
 * grid is a hundred people by default, so a count is directly a percentage,
 * and glyphs left unassigned stay as faint outlines — the remainder is still
 * visibly part of the population.
 */
export const PeopleGrid: React.FC<{
  groups: PeopleGroup[];
  cols?: number;
  rows?: number;
  cell?: number;
  gap?: number;
  /** Frames a group takes to colour all of its glyphs. */
  sweep?: number;
  legend?: boolean;
  base?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  groups,
  cols = 20,
  rows = 5,
  cell = 58,
  gap = 12,
  sweep = 24,
  legend = true,
  base = C.panel,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });

  const owner: { g: number; idx: number }[] = [];
  groups.forEach((g, gi) => {
    for (let i = 0; i < g.count; i++) owner.push({ g: gi, idx: i });
  });

  const total = cols * rows;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44, opacity: enter, ...style }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
          gap,
        }}
      >
        {Array.from({ length: total }, (_, i) => {
          const o = owner[i];
          if (!o) {
            return <PersonGlyph key={i} size={cell} color={mixHex(base, C.gray, 0.3)} fill={0.08} stroke={0.5} />;
          }
          const g = groups[o.g];
          const at = (g.at ?? delay) + (sweep * o.idx) / Math.max(1, g.count);
          const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
          return (
            <PersonGlyph
              key={i}
              size={cell}
              color={mixHex(mixHex(base, C.gray, 0.3), g.color, e)}
              fill={0.08 + ((g.fill ?? 0.85) - 0.08) * e}
              stroke={0.5 + 0.5 * e}
            />
          );
        })}
      </div>

      {legend ? (
        <div style={{ display: "flex", gap: 72, justifyContent: "center" }}>
          {groups.map((g, gi) => {
            if (!g.label && !g.value) return null;
            const at = g.at ?? delay;
            const e = interpolate(frame, [at + 4, at + 20], [0, 1], { ...clamp, easing: EASE });
            return (
              <div
                key={gi}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  opacity: e,
                  translate: `0px ${(1 - e) * 12}px`,
                }}
              >
                <PersonGlyph size={44} color={g.color} fill={g.fill ?? 0.85} />
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {g.value ? (
                    <span style={{ fontFamily: F.bold, fontSize: 46, lineHeight: 1, color: C.white }}>{g.value}</span>
                  ) : null}
                  {g.label ? (
                    <span style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, marginTop: 6 }}>{g.label}</span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
};
