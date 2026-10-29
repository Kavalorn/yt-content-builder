import React from "react";
import { C, F, glow, useEnter } from "../../shared/theme";

/**
 * The days of one week as a strip with a playhead: the weekend spent building
 * and the Tuesday that made it worthless. `pos` is a fractional day index
 * (0 = start of the first day), driven by the scene.
 */
export const WeekRibbon: React.FC<{
  days: string[];
  pos: number;
  stamp?: string;
  /** Day indices bracketed underneath (from, to inclusive) with a label. */
  bracket?: { from: number; to: number; label: string };
  width?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ days, pos, stamp, bracket, width = 1100, accent = C.neon, delay = 0, style }) => {
  const enter = useEnter(delay, 14);
  const cell = width / days.length;
  const x = Math.max(0, Math.min(days.length, pos)) * cell;

  return (
    <div style={{ position: "relative", width, height: 130, opacity: enter, translate: `0px ${(1 - enter) * 14}px`, ...style }}>
      {days.map((d, i) => {
        const fill = Math.max(0, Math.min(1, pos - i));
        const now = pos >= i && pos < i + 1;
        return (
          <div key={d} style={{ position: "absolute", left: i * cell, width: cell - 8, top: 0 }}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 30,
                letterSpacing: 4,
                textTransform: "uppercase",
                color: now ? C.white : C.gray,
              }}
            >
              {d}
            </div>
            <div style={{ marginTop: 12, height: 16, borderRadius: 8, background: C.bgDeep, border: `1px solid ${C.teal}55`, overflow: "hidden" }}>
              <div style={{ width: `${fill * 100}%`, height: "100%", background: `${C.teal}cc` }} />
            </div>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: x - 2,
          top: 44,
          width: 4,
          height: 38,
          borderRadius: 2,
          background: accent,
          boxShadow: glow(accent, 1),
        }}
      />
      {stamp ? (
        <div
          style={{
            position: "absolute",
            left: x - 90,
            width: 180,
            top: 90,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 22,
            color: accent,
          }}
        >
          {stamp}
        </div>
      ) : null}
      {bracket ? (
        <div
          style={{
            position: "absolute",
            left: bracket.from * cell,
            width: (bracket.to - bracket.from + 1) * cell - 8,
            top: -34,
            fontFamily: F.mono,
            fontSize: 18,
            letterSpacing: 3,
            color: C.gray,
            textTransform: "uppercase",
          }}
        >
          {bracket.label}
        </div>
      ) : null}
    </div>
  );
};
