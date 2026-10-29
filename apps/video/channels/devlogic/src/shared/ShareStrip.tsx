import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type ShareSlice = {
  /** Name under the slice. Empty string leaves the slice unnamed (a teaser). */
  label: string;
  sub?: string;
  /** Share of the whole, in any unit — slices are laid out against `total`. */
  value: number;
  /** Printed value, e.g. "37%". */
  display?: string;
  accent?: string;
  /** Frame the slice fills in. Defaults to its stagger slot. */
  at?: number;
  /** Frame the label (and display) appears, if later than the fill. */
  labelAt?: number;
};

/**
 * One whole split into its parts, drawn as a single 100% strip: every slice is
 * as wide as its share, so "1.7 %" is a hairline next to a slab and nobody has
 * to compare two separate bar lengths to see it.
 *
 * Why not `BarCompare` / `SpeedupBars`: those put every item on its own row
 * against a shared maximum — they show "how big", not "how much of the same
 * total". Why not `ContextBudget` / `MemoryStack`: those are capacity tracks
 * with typed segments and free space; here the parts *are* the total, there is
 * no headroom and no capacity line.
 *
 * Slices too narrow to carry a label (`minLabel` px) are called out above the
 * strip on a leader line, so the smallest slice can still be the one the
 * narration is about. `focus` lights one slice and dims the rest.
 */
export const ShareStrip: React.FC<{
  slices: ShareSlice[];
  /** Sum the widths are measured against. Defaults to the sum of the slices. */
  total?: number;
  focus?: number | null;
  focusAt?: number;
  /** Opacity the other slices fall to when one is focused. */
  dimOthers?: number;
  /** Narrower than this (px), the label moves above the strip. */
  minLabel?: number;
  /** Headline over the strip (left) and a total readout (right). */
  title?: string;
  totalLabel?: string;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  slices,
  total,
  focus = null,
  focusAt = 0,
  dimOthers = 0.35,
  minLabel = 150,
  title,
  totalLabel,
  width = 1600,
  height = 104,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();
  const sum = total ?? slices.reduce((a, s) => a + s.value, 0);
  const ramp = (from: number, dur = 16) =>
    interpolate(frame, [from, from + dur], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });

  const head = ramp(delay, 14);
  const focusP = focus === null ? 0 : ramp(focusAt, 14);

  let x = 0;
  const laid = slices.map((s, i) => {
    const w = (s.value / sum) * width;
    const at = s.at ?? delay + 6 + i * stagger;
    const item = { ...s, x, w, at, labelAt: s.labelAt ?? at + 6 };
    x += w;
    return item;
  });

  const calloutGap = 86;

  return (
    // The labels hang below the strip; the bottom padding keeps them inside the box.
    <div style={{ width, paddingBottom: 130, ...style }}>
      {title || totalLabel ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: 22,
            opacity: head,
            translate: `0px ${(1 - head) * 12}px`,
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{title}</div>
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 1 }}>
            {totalLabel}
          </div>
        </div>
      ) : null}

      <div style={{ position: "relative", width, height: height + calloutGap, marginTop: 0 }}>
        {/* Empty track: the whole the slices will fill. */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: calloutGap,
            width,
            height,
            borderRadius: 12,
            border: `1px solid ${C.panel}`,
            background: "rgba(42,50,58,0.25)",
            opacity: head,
          }}
        />
        {laid.map((s, i) => {
          const fill = ramp(s.at, 18);
          const isFocus = focus === i;
          const col = s.accent ?? (isFocus ? accent : C.teal);
          const dim = focus === null || isFocus ? 1 : 1 - (1 - dimOthers) * focusP;
          const lit = isFocus ? focusP : 0;
          const narrow = s.w < minLabel;
          const lab = ramp(s.labelAt, 12);
          return (
            <React.Fragment key={i}>
              <div
                style={{
                  position: "absolute",
                  left: s.x,
                  top: calloutGap,
                  width: Math.max(s.w - (i < laid.length - 1 ? 3 : 0), 3),
                  height,
                  borderRadius: i === 0 ? "12px 3px 3px 12px" : i === laid.length - 1 ? "3px 12px 12px 3px" : 3,
                  background: `linear-gradient(180deg, ${col}${isFocus ? "ee" : "aa"}, ${col}55)`,
                  border: `1px solid ${col}`,
                  boxShadow: lit > 0 ? glow(col, 0.6 + lit) : undefined,
                  transform: `scaleX(${fill})`,
                  transformOrigin: "left center",
                  opacity: dim * (fill > 0 ? 1 : 0),
                }}
              />
              {narrow ? (
                s.label || s.display ? (
                  <div
                    style={{
                      position: "absolute",
                      left: s.x + s.w / 2,
                      top: 0,
                      height: calloutGap - 4,
                      opacity: lab * dim,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-end",
                      translate: "-100% 0px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        gap: 12,
                        alignItems: "baseline",
                        whiteSpace: "nowrap",
                        paddingRight: 14,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: F.bold,
                          fontSize: 28,
                          color: isFocus ? accent : C.white,
                          textShadow: isFocus ? textGlow(accent, lit) : undefined,
                        }}
                      >
                        {s.label}
                      </span>
                      {s.display ? (
                        <span style={{ fontFamily: F.mono, fontSize: 28, color: isFocus ? accent : C.gray }}>
                          {s.display}
                        </span>
                      ) : null}
                    </div>
                    <div
                      style={{
                        position: "absolute",
                        right: -1,
                        top: 20,
                        width: 2,
                        height: calloutGap - 24,
                        background: isFocus ? accent : C.gray,
                      }}
                    />
                  </div>
                ) : null
              ) : (
                <div
                  style={{
                    position: "absolute",
                    left: s.x + 16,
                    top: calloutGap + height + 18,
                    width: s.w - 24,
                    opacity: lab * dim,
                    translate: `0px ${(1 - lab) * 10}px`,
                  }}
                >
                  {s.display ? (
                    <div
                      style={{
                        fontFamily: F.mono,
                        fontSize: 34,
                        color: isFocus ? accent : C.white,
                        fontWeight: 700,
                      }}
                    >
                      {s.display}
                    </div>
                  ) : null}
                  <div
                    style={{
                      fontFamily: F.regular,
                      fontSize: 24,
                      lineHeight: 1.25,
                      color: C.gray,
                      marginTop: 4,
                    }}
                  >
                    {s.label}
                  </div>
                  {s.sub ? (
                    <div style={{ fontFamily: F.mono, fontSize: 18, color: C.teal, marginTop: 6 }}>{s.sub}</div>
                  ) : null}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
