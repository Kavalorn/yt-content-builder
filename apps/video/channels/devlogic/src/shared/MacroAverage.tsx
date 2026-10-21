import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow, textGlow } from "./theme";

export type AverageGroup = {
  /** Members to light, by their label. */
  members: string[];
  at: number;
  color?: string;
  /** Legend line for this group. */
  tag?: string;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A benchmark's members — languages, datasets, tasks — and the single average
 * they are reported as.
 *
 * Built for the claim that names a member ("including English, French and
 * Spanish") when the source only publishes the average: the named members light
 * up in the field, and then every chip, lit or not, drops into one tray that
 * carries the one number. Nobody gets a score of their own, and the ones that
 * were named fall in with everyone else. The emptied slots stay as outlines,
 * so the size of what was averaged is still on screen.
 */
export const MacroAverage: React.FC<{
  members: string[];
  cols?: number;
  groups?: AverageGroup[];
  pourAt?: number;
  pourOver?: number;
  value: string;
  /** Frame the tray's number shows. Defaults to the moment the pour lands. */
  valueAt?: number;
  valueLabel?: string;
  valueSub?: string;
  cellWidth?: number;
  cellHeight?: number;
  gap?: number;
  accent?: string;
  delay?: number;
  /** Frames over which the field fills in, chip by chip. */
  fillOver?: number;
  style?: React.CSSProperties;
}> = ({
  members,
  cols = 9,
  groups = [],
  pourAt = Infinity,
  pourOver = 40,
  value,
  valueAt,
  valueLabel,
  valueSub,
  cellWidth = 150,
  cellHeight = 62,
  gap = 14,
  accent = C.neon,
  delay = 0,
  fillOver = 30,
  style,
}) => {
  const frame = useCurrentFrame();
  const rows = Math.ceil(members.length / cols);
  const gridW = cols * cellWidth + (cols - 1) * gap;
  const gridH = rows * cellHeight + (rows - 1) * gap;
  const trayTop = gridH + 150;
  const trayH = 170;

  const groupOf = (m: string) => {
    let hit: AverageGroup | null = null;
    for (const g of groups) if (g.members.includes(m) && frame >= g.at) hit = g;
    return hit;
  };

  const landed = Number.isFinite(pourAt) ? interpolate(frame, [pourAt + pourOver * 0.5, pourAt + pourOver + 16], [0, 1], { ...clamp, easing: EASE }) : 0;
  const trayAt = valueAt ?? (Number.isFinite(pourAt) ? pourAt : delay + fillOver);
  const valueP = valueAt === undefined ? landed : interpolate(frame, [valueAt, valueAt + 14], [0, 1], { ...clamp, easing: EASE });
  const legendP = (g: AverageGroup) => interpolate(frame, [g.at, g.at + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ position: "relative", width: gridW, height: trayTop + trayH, ...style }}>
      {/* Legend */}
      <div style={{ position: "absolute", left: 0, top: -70, display: "flex", gap: 40 }}>
        {groups.map((g) =>
          g.tag ? (
            <div
              key={g.tag}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                opacity: legendP(g),
                translate: `0 ${(1 - legendP(g)) * 10}px`,
              }}
            >
              <div style={{ width: 18, height: 18, borderRadius: 4, background: g.color ?? accent, boxShadow: glow(g.color ?? accent, 0.5) }} />
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 1.5, textTransform: "uppercase" }}>{g.tag}</span>
            </div>
          ) : null,
        )}
      </div>

      {members.map((m, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const left = col * (cellWidth + gap);
        const top = row * (cellHeight + gap);
        const inAt = delay + (i / members.length) * fillOver;
        const inP = interpolate(frame, [inAt, inAt + 10], [0, 1], { ...clamp, easing: EASE });
        const g = groupOf(m);
        const tint = g ? (g.color ?? accent) : null;
        // Lit members go last, so the named ones are visibly part of the same pour.
        const lit = groups.some((gr) => gr.members.includes(m));
        const order = lit ? 1 : ((rows - 1 - row) / Math.max(1, rows)) * 0.6 + (col / cols) * 0.15;
        const dropAt = pourAt + order * pourOver * 0.55;
        const fall = Number.isFinite(pourAt) ? interpolate(frame, [dropAt, dropAt + pourOver * 0.45], [0, 1], { ...clamp, easing: EASE_IO }) : 0;
        const dy = fall * (trayTop + trayH / 2 - top - cellHeight / 2);
        return (
          <React.Fragment key={m}>
            {fall > 0 ? (
              <div
                style={{
                  position: "absolute",
                  left,
                  top,
                  width: cellWidth,
                  height: cellHeight,
                  borderRadius: 12,
                  border: `1px dashed ${C.gray}30`,
                }}
              />
            ) : null}
            <div
              style={{
                position: "absolute",
                left,
                top,
                width: cellWidth,
                height: cellHeight,
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: tint ? `${tint}26` : `${C.panel}cc`,
                border: `1px solid ${tint ?? C.gray + "30"}`,
                boxShadow: tint ? glow(tint, 0.7) : "none",
                fontFamily: F.mono,
                fontSize: 28,
                letterSpacing: 2,
                color: tint ? C.white : C.gray,
                textShadow: tint ? textGlow(tint, 0.6) : "none",
                opacity: inP * interpolate(fall, [0.75, 1], [1, 0], clamp),
                translate: `0 ${(1 - inP) * 12 + dy}px`,
                zIndex: tint ? 2 : 1,
              }}
            >
              {m}
            </div>
          </React.Fragment>
        );
      })}

      {/* The one number everything is reported as. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: trayTop,
          width: gridW,
          height: trayH,
          borderRadius: 22,
          background: `linear-gradient(160deg, rgba(42,50,58,0.92), rgba(26,30,35,0.9))`,
          border: `1px solid ${landed > 0.5 ? accent : C.gray + "40"}`,
          boxShadow: landed > 0 ? glow(accent, landed) : "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 40,
          opacity: interpolate(frame, [trayAt, trayAt + 14], [0, 1], clamp),
        }}
      >
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 100,
            lineHeight: 1,
            color: accent,
            textShadow: textGlow(accent, 1),
            opacity: valueP,
          }}
        >
          {value}
        </span>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {valueLabel ? <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{valueLabel}</span> : null}
          {valueSub ? (
            <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>{valueSub}</span>
          ) : null}
        </div>
      </div>
    </div>
  );
};
