import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, useEnter } from "./theme";

export type LindyItem = {
  label: string;
  sub?: string;
  /** How long it has survived so far, in any one unit shared by all rows. */
  age: number;
  /** Text at the far end of the past bar ("since 1974"). */
  pastLabel?: string;
  /** Text at the far end of the future bar ("~50 more years"). */
  futureLabel?: string;
  accent?: string;
  at?: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The Lindy effect as a picture: every item's past drawn as a solid bar
 * ending at one shared "now" line, and its expected future as a dashed bar of
 * the same length continuing past it. What has lasted a month gets a month;
 * what has lasted fifty years gets fifty.
 *
 * Why not `BarCompare`: there the bar *is* the number. Here the claim is the
 * mirror — future proportional to past — so both halves of every row are drawn
 * to the same length either side of "now", on one linear scale, and the
 * youngest row is allowed to be a sliver, because that sliver is the argument.
 * The futures draw on `futureAt` (default: each row's own `at` + 16), so the
 * rule can be stated after the pasts have been seen.
 */
export const LindyMirror: React.FC<{
  items: LindyItem[];
  max?: number;
  nowLabel?: string;
  pastHeader?: string;
  futureHeader?: string;
  futureAt?: number;
  width?: number;
  rowHeight?: number;
  labelWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  items,
  max,
  nowLabel = "Now",
  pastHeader = "Survived so far",
  futureHeader = "Expected ahead",
  futureAt,
  width = 1600,
  rowHeight = 96,
  labelWidth = 360,
  accent = C.neon,
  delay = 0,
  stagger = 10,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = useEnter(delay, 14);
  const top = Math.max(...items.map((it) => it.age));
  const scaleMax = max ?? top;
  const plot = width - labelWidth;
  const nowX = labelWidth + plot / 2;
  const half = plot / 2 - 150;
  const headerH = 70;
  const height = headerH + items.length * rowHeight + 20;

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <div
        style={{
          position: "absolute",
          left: nowX - 2,
          top: 30,
          bottom: 0,
          width: 4,
          borderRadius: 2,
          background: C.white,
          boxShadow: glow(C.white, 0.5),
        }}
      />
      <div style={{ position: "absolute", left: nowX - 100, width: 200, top: 0, textAlign: "center", fontFamily: F.mono, fontSize: 22, letterSpacing: 4, color: C.white, textTransform: "uppercase" }}>
        {nowLabel}
      </div>
      <div style={{ position: "absolute", right: width - nowX + 30, top: 28, fontFamily: F.regular, fontSize: 22, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
        {pastHeader}
      </div>
      <div style={{ position: "absolute", left: nowX + 30, top: 28, fontFamily: F.regular, fontSize: 22, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
        {futureHeader}
      </div>

      {items.map((it, i) => {
        const at = it.at ?? delay + i * stagger;
        const fAt = futureAt ?? at + 16;
        const col = it.accent ?? accent;
        const len = Math.max(8, (it.age / scaleMax) * half);
        const pastT = interpolate(frame, [at, at + 22], [0, 1], { ...clamp, easing: EASE });
        const futT = interpolate(frame, [fAt + i * 4, fAt + i * 4 + 26], [0, 1], { ...clamp, easing: EASE });
        const y = headerH + i * rowHeight;
        const barY = y + rowHeight / 2 - 18;
        return (
          <div key={i} style={{ opacity: interpolate(frame, [at, at + 10], [0, 1], clamp) }}>
            <div style={{ position: "absolute", left: 0, top: y, width: labelWidth - 30, height: rowHeight, display: "flex", flexDirection: "column", justifyContent: "center" }}>
              <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, lineHeight: 1.1 }}>{it.label}</div>
              {it.sub ? <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, marginTop: 6 }}>{it.sub}</div> : null}
            </div>
            <div
              style={{
                position: "absolute",
                left: nowX - len * pastT,
                width: len * pastT,
                top: barY,
                height: 36,
                borderRadius: "8px 0 0 8px",
                background: `linear-gradient(90deg, ${col}55, ${col})`,
                boxShadow: glow(col, 0.5),
              }}
            />
            {it.pastLabel ? (
              <div style={{ position: "absolute", right: width - (nowX - len) + 16, top: barY + 4, fontFamily: F.mono, fontSize: 22, color: col, opacity: pastT, whiteSpace: "nowrap" }}>
                {it.pastLabel}
              </div>
            ) : null}
            <div
              style={{
                position: "absolute",
                left: nowX + 2,
                width: len * futT,
                top: barY,
                height: 36,
                borderRadius: "0 8px 8px 0",
                border: futT > 0 ? `2px dashed ${col}cc` : "none",
                borderLeft: "none",
                background: `${col}14`,
              }}
            />
            {it.futureLabel ? (
              <div style={{ position: "absolute", left: nowX + len + 18, top: barY + 4, fontFamily: F.mono, fontSize: 22, color: C.white, opacity: futT, whiteSpace: "nowrap" }}>
                {it.futureLabel}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
