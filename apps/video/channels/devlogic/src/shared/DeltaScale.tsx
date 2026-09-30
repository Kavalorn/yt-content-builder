import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type DeltaEntry = {
  label: string;
  /** Mono line under the name — the setting it ran at. */
  sub?: string;
  /** Position in points relative to the other entries. Only differences matter. */
  offset: number;
  accent?: string;
  /** Drawn before the name — a brand mark. */
  mark?: React.ReactNode;
  /** Frame the row enters. */
  at?: number;
};

export type DeltaGap = {
  /** Indices of the two entries the bracket spans. */
  a: number;
  b: number;
  label: string;
  /** Second, smaller line under the label — what the gap cost. */
  sub?: string;
  at?: number;
  color?: string;
};

/**
 * Contenders placed by the gaps a source published between them, not by
 * their scores.
 *
 * Vendors routinely print "beats X by 7 points" and "within 2.1 of Y" and
 * leave the scores themselves out. `ScoreDuel` and `BarCompare` need absolute
 * values on a zero-based track, and inventing values to fill one puts numbers
 * in the source's mouth. Here every bar shares the same long stem cut by an
 * axis break — "the absolute score is somewhere back here, and it is not the
 * claim" — and only the part after the break is drawn to scale. The gaps are
 * the objects that carry labels, and a scale key shows how long one point is,
 * so "7" still reads as bigger than "2.1" without an absolute number on
 * screen.
 */
export const DeltaScale: React.FC<{
  entries: DeltaEntry[];
  gaps?: DeltaGap[];
  /** Benchmark name, drawn above the rows. */
  title?: string;
  /** Mono descriptor next to the title. */
  sub?: string;
  /** Scale-key text, e.g. "1 pt". Omit to hide the key. */
  unitLabel?: string;
  /** Mono caption under the axis break. */
  stemLabel?: string;
  /** Points of headroom drawn before the lowest entry. */
  pad?: number;
  width?: number;
  barHeight?: number;
  labelWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  entries,
  gaps = [],
  title,
  sub,
  unitLabel,
  stemLabel,
  pad = 1.6,
  width = 1560,
  barHeight = 62,
  labelWidth = 420,
  accent = C.neon,
  delay = 0,
  stagger = 10,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const rightRoom = 300;
  const trackW = width - labelWidth - rightRoom;
  const stemW = trackW * 0.36;
  const scaleW = trackW - stemW;
  const offsets = entries.map((e) => e.offset);
  const lo = Math.min(...offsets) - pad;
  const hi = Math.max(...offsets) + 0.4;
  const ppt = scaleW / Math.max(0.001, hi - lo);
  const endX = (o: number) => stemW + (o - lo) * ppt;
  const rowGap = 44;
  const rowTop = (i: number) => i * (barHeight + rowGap);
  const bodyH = rowTop(entries.length - 1) + barHeight;
  const headP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const breakX = stemW * 0.5;

  return (
    <div style={{ width, ...style }}>
      {title ? (
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 26,
            marginBottom: 50,
            opacity: headP,
            translate: `0 ${(1 - headP) * 18}px`,
          }}
        >
          <span style={{ fontFamily: F.bold, fontSize: 62, color: C.white, letterSpacing: -0.5 }}>
            {title}
          </span>
          {sub ? (
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 24,
                color: accent,
                letterSpacing: 2,
                textTransform: "uppercase",
              }}
            >
              {sub}
            </span>
          ) : null}
        </div>
      ) : null}

      <div style={{ position: "relative", height: bodyH + (unitLabel || stemLabel ? 70 : 0) }}>
        {entries.map((e, i) => {
          const tint = e.accent ?? accent;
          const at = e.at ?? delay + i * stagger;
          const rowP = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
          const grow = interpolate(frame, [at + 4, at + 28], [0, 1], { ...clamp, easing: EASE });
          const w = endX(e.offset);
          return (
            <div
              key={e.label}
              style={{
                position: "absolute",
                left: 0,
                top: rowTop(i),
                width,
                height: barHeight,
                display: "flex",
                alignItems: "center",
                opacity: rowP,
                translate: `0 ${(1 - rowP) * 16}px`,
              }}
            >
              <div
                style={{
                  width: labelWidth,
                  paddingRight: 28,
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                }}
              >
                {e.mark}
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span
                    style={{
                      fontFamily: F.bold,
                      fontSize: 36,
                      color: tint,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {e.label}
                  </span>
                  {e.sub ? (
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: 19,
                        color: C.gray,
                        letterSpacing: 2,
                        textTransform: "uppercase",
                      }}
                    >
                      {e.sub}
                    </span>
                  ) : null}
                </div>
              </div>

              <div style={{ position: "relative", width: trackW, height: barHeight }}>
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: w,
                    borderRadius: 10,
                    background: `linear-gradient(90deg, ${tint}26 0px, ${tint}40 ${stemW}px, ${tint}99 ${stemW + 1}px, ${tint} ${w}px)`,
                    boxShadow: grow > 0.99 ? glow(tint, 0.5) : "none",
                    transformOrigin: "left center",
                    scale: `${grow} 1`,
                  }}
                />
                {/* Axis break: the stem is not to scale. */}
                <div
                  style={{
                    position: "absolute",
                    left: breakX - 9,
                    top: -8,
                    width: 18,
                    height: barHeight + 16,
                    background: C.bg,
                    borderLeft: `2px solid ${C.gray}`,
                    borderRight: `2px solid ${C.gray}`,
                    transform: "skewX(-16deg)",
                    opacity: grow,
                  }}
                />
              </div>
            </div>
          );
        })}

        {gaps.map((g) => {
          const ea = entries[g.a];
          const eb = entries[g.b];
          if (!ea || !eb) return null;
          const color = g.color ?? accent;
          const p = interpolate(frame, [g.at ?? 0, (g.at ?? 0) + 14], [0, 1], {
            ...clamp,
            easing: EASE,
          });
          const x1 = endX(Math.min(ea.offset, eb.offset));
          const x2 = endX(Math.max(ea.offset, eb.offset));
          const top = rowTop(Math.min(g.a, g.b)) - 8;
          const bottom = rowTop(Math.max(g.a, g.b)) + barHeight + 8;
          return (
            <div
              key={`${g.a}-${g.b}`}
              style={{
                position: "absolute",
                left: labelWidth + x1,
                top,
                width: Math.max(4, x2 - x1),
                height: bottom - top,
                opacity: p,
                zIndex: 2,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderLeft: `2px dashed ${color}`,
                  borderRight: `2px dashed ${color}`,
                  background: `repeating-linear-gradient(135deg, ${color}30 0 8px, ${color}0c 8px 16px)`,
                  transformOrigin: "left center",
                  scale: `${interpolate(p, [0, 1], [0.2, 1])} 1`,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "100%",
                  marginLeft: 20,
                  translate: "0 -50%",
                  padding: "10px 22px",
                  borderRadius: 10,
                  background: C.bgDeep,
                  border: `1px solid ${color}`,
                  boxShadow: glow(color, 0.6),
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                  whiteSpace: "nowrap",
                }}
              >
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 42,
                    color,
                    textShadow: textGlow(color, 0.6),
                  }}
                >
                  {g.label}
                </span>
                {g.sub ? (
                  <span
                    style={{
                      fontFamily: F.mono,
                      fontSize: 20,
                      color: C.gray,
                      letterSpacing: 1,
                    }}
                  >
                    {g.sub}
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}

        {stemLabel ? (
          <div
            style={{
              position: "absolute",
              left: labelWidth + breakX,
              top: bodyH + 24,
              translate: "-50% 0",
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.gray,
              whiteSpace: "nowrap",
              opacity: headP,
            }}
          >
            {stemLabel}
          </div>
        ) : null}

        {unitLabel ? (
          <div
            style={{
              position: "absolute",
              left: labelWidth + trackW - ppt,
              top: bodyH + 22,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
              opacity: headP,
            }}
          >
            <div
              style={{
                width: ppt,
                height: 10,
                borderLeft: `2px solid ${C.gray}`,
                borderRight: `2px solid ${C.gray}`,
                borderBottom: `2px solid ${C.gray}`,
              }}
            />
            <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, whiteSpace: "nowrap" }}>
              {unitLabel}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
};
