import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow, textGlow } from "./theme";

export type ShiftRow = {
  label: React.ReactNode;
  sub?: string;
  /** Drawn before the name — a brand mark. */
  mark?: React.ReactNode;
  /** Value under the first condition. */
  value: number;
  display?: string;
  /** Value under the second condition. Omitted — the row has only one. */
  to?: number;
  toDisplay?: string;
  /** Per-row override of the chart's `shiftAt`. */
  shiftAt?: number;
  /** Pill after the value once the shift lands — "+36%". */
  delta?: string;
  deltaColor?: string;
  /** Frame the pill shows on a row with no shift. */
  deltaAt?: number;
  accent?: string;
  /** Frame the row enters. Defaults to `delay + index × stagger`. */
  at?: number;
  /** Context row: drawn, but quieter than the rows the scene is about. */
  dim?: boolean;
  /** The name is withheld — blocks and a "?" stand where it goes — until `revealAt`. */
  redacted?: boolean;
  revealAt?: number;
  /** From this frame the row glows. */
  focusAt?: number;
  /** The contender has no result here: the track is hatched with this text and the value reads "—". */
  missing?: string;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Contenders as horizontal bars on one scale, measured under two conditions
 * and switched between them *in place*: every bar stretches or holds at
 * `shiftAt`, a dashed tick stays where it used to end, and the header pill
 * says which condition is on screen. "Told the language" → "left to guess".
 *
 * `SlopeChart` shows the same data as lines, which is right when the angle is
 * the story and wrong when the field is: here the viewer has already learned
 * the ranking as bars, and the point is which of *those* bars moves. Unlike
 * `ScoreDuel`, every row enters on its own frame (`at`), so a leaderboard can
 * be filled in name by name as the narration reads it, rows above the hero can
 * stay empty until the turn, and a row can sit on the chart with its name
 * withheld (`redacted` → `revealAt`) — the "one row down, the name the
 * headline leaves out" move.
 */
export const ShiftBars: React.FC<{
  rows: ShiftRow[];
  max: number;
  /** Names of the two conditions, shown as a two-state pill in the header. */
  states?: [string, string];
  shiftAt?: number;
  shiftOver?: number;
  ticks?: number[];
  unit?: string;
  title?: string;
  sub?: string;
  /** A hatched span between two rows' bar ends, with its size named. */
  gap?: { a: number; b: number; label: string; at?: number; color?: string };
  width?: number;
  rowHeight?: number;
  rowGap?: number;
  labelWidth?: number;
  valueWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  rows,
  max,
  states,
  shiftAt = Infinity,
  shiftOver = 22,
  ticks,
  unit,
  title,
  sub,
  gap,
  width = 1560,
  rowHeight = 54,
  rowGap = 22,
  labelWidth = 470,
  valueWidth = 290,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();
  const trackW = width - labelWidth - valueWidth;
  const headP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const stateP = Number.isFinite(shiftAt) ? interpolate(frame, [shiftAt, shiftAt + 10], [0, 1], clamp) : 0;
  const x = (v: number) => Math.max(0, Math.min(1, v / max)) * trackW;

  const valueOf = (r: ShiftRow) => {
    if (r.to === undefined) return r.value;
    const at = r.shiftAt ?? shiftAt;
    if (!Number.isFinite(at)) return r.value;
    return interpolate(frame, [at, at + shiftOver], [r.value, r.to], { ...clamp, easing: EASE_IO });
  };

  const pitch = rowHeight + rowGap;
  const bodyH = rows.length * rowHeight + (rows.length - 1) * rowGap;

  return (
    <div style={{ width, ...style }}>
      {title || states ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 40,
            opacity: headP,
            translate: `0 ${(1 - headP) * 16}px`,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
            {title ? (
              <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white, letterSpacing: -0.5 }}>{title}</span>
            ) : null}
            {sub ? (
              <span style={{ fontFamily: F.mono, fontSize: 22, color: accent, letterSpacing: 2, textTransform: "uppercase" }}>
                {sub}
              </span>
            ) : null}
          </div>
          {states ? (
            <div
              style={{
                display: "flex",
                padding: 6,
                borderRadius: 999,
                background: C.bgDeep,
                border: `1px solid ${C.panel}`,
              }}
            >
              {states.map((s, i) => {
                const on = i === 0 ? 1 - stateP : stateP;
                return (
                  <div
                    key={s}
                    style={{
                      padding: "12px 28px",
                      borderRadius: 999,
                      fontFamily: F.mono,
                      fontSize: 22,
                      letterSpacing: 2,
                      textTransform: "uppercase",
                      color: on > 0.5 ? C.bgDeep : C.gray,
                      background: `${accent}${Math.round(on * 255).toString(16).padStart(2, "0")}`,
                      boxShadow: on > 0.5 ? glow(accent, 0.6) : "none",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {s}
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      ) : null}

      <div style={{ position: "relative", height: bodyH + (ticks ? 44 : 0) }}>
        {ticks
          ? ticks.map((t) => (
              <div key={t} style={{ opacity: headP }}>
                <div
                  style={{
                    position: "absolute",
                    left: labelWidth + x(t),
                    top: -10,
                    height: bodyH + 20,
                    borderLeft: `1px dashed ${C.gray}26`,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: labelWidth + x(t),
                    top: bodyH + 16,
                    translate: "-50% 0",
                    fontFamily: F.mono,
                    fontSize: 20,
                    color: C.gray,
                  }}
                >
                  {t}
                  {unit && t === ticks[ticks.length - 1] ? ` ${unit}` : ""}
                </div>
              </div>
            ))
          : null}

        {rows.map((r, i) => {
          const tint = r.accent ?? accent;
          const at = r.at ?? delay + i * stagger;
          const rowP = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
          const grow = interpolate(frame, [at + 4, at + 26], [0, 1], { ...clamp, easing: EASE });
          const v = valueOf(r);
          const rowShift = r.shiftAt ?? shiftAt;
          const shifted = r.to !== undefined && Number.isFinite(rowShift) && frame >= rowShift;
          const swap = r.to !== undefined && Number.isFinite(rowShift) ? interpolate(frame, [rowShift + shiftOver * 0.4, rowShift + shiftOver * 0.7], [0, 1], clamp) : 0;
          const deltaFrom = r.deltaAt ?? (Number.isFinite(rowShift) ? rowShift + shiftOver : Infinity);
          const deltaP = r.delta && Number.isFinite(deltaFrom) ? interpolate(frame, [deltaFrom, deltaFrom + 12], [0, 1], { ...clamp, easing: EASE }) : 0;
          const focusP = r.focusAt === undefined ? 0 : interpolate(frame, [r.focusAt, r.focusAt + 12], [0, 1], clamp);
          const revealP = r.redacted ? (r.revealAt === undefined ? 0 : interpolate(frame, [r.revealAt, r.revealAt + 14], [0, 1], { ...clamp, easing: EASE })) : 1;

          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 0,
                top: i * pitch,
                width,
                height: rowHeight,
                display: "flex",
                alignItems: "center",
                opacity: rowP * (r.dim ? 0.62 : 1),
                translate: `0 ${(1 - rowP) * 14}px`,
              }}
            >
              <div style={{ position: "relative", width: labelWidth, height: rowHeight, paddingRight: 26 }}>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    paddingRight: 26,
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    opacity: revealP,
                    translate: `0 ${(1 - revealP) * 12}px`,
                  }}
                >
                  {r.mark}
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
                    <span
                      style={{
                        fontFamily: F.bold,
                        fontSize: 31,
                        lineHeight: 1.05,
                        color: focusP > 0.5 ? tint : C.white,
                        textShadow: focusP > 0.5 ? textGlow(tint, 0.7) : "none",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {r.label}
                    </span>
                    {r.sub ? (
                      <span style={{ fontFamily: F.mono, fontSize: 17, color: C.gray, letterSpacing: 1.5, textTransform: "uppercase", whiteSpace: "nowrap" }}>
                        {r.sub}
                      </span>
                    ) : null}
                  </div>
                </div>
                {r.redacted ? (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      opacity: 1 - revealP,
                    }}
                  >
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 23,
                        border: `2px dashed ${tint}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontFamily: F.bold,
                        fontSize: 28,
                        color: tint,
                      }}
                    >
                      ?
                    </div>
                    {[150, 96, 62].map((w, k) => (
                      <div key={k} style={{ width: w, height: 26, borderRadius: 6, background: `${C.gray}38` }} />
                    ))}
                  </div>
                ) : null}
              </div>

              <div
                style={{
                  position: "relative",
                  width: trackW,
                  height: rowHeight,
                  borderRadius: 10,
                  background: `${C.panel}80`,
                  border: `1px solid ${focusP > 0.5 ? tint + "88" : C.panel}`,
                  boxShadow: focusP > 0 ? glow(tint, 0.5 * focusP) : "none",
                }}
              >
                {r.missing ? (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: 10,
                      display: "flex",
                      alignItems: "center",
                      paddingLeft: 26,
                      background: `repeating-linear-gradient(135deg, ${C.gray}1c 0 10px, transparent 10px 20px)`,
                      fontFamily: F.mono,
                      fontSize: 22,
                      letterSpacing: 3,
                      textTransform: "uppercase",
                      color: C.gray,
                      opacity: grow,
                    }}
                  >
                    {r.missing}
                  </div>
                ) : (
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: Math.max(6, x(v)),
                      borderRadius: 10,
                      background: `linear-gradient(90deg, ${tint}${r.dim ? "33" : "55"}, ${tint}${r.dim ? "88" : ""})`,
                      transformOrigin: "left center",
                      scale: `${grow} 1`,
                    }}
                  />
                )}
                {shifted && !r.missing ? (
                  <div
                    style={{
                      position: "absolute",
                      left: x(r.value) - 1,
                      top: -8,
                      bottom: -8,
                      borderLeft: `3px dashed ${C.white}aa`,
                    }}
                  />
                ) : null}
              </div>

              <div
                style={{
                  width: valueWidth,
                  paddingLeft: 26,
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  opacity: interpolate(grow, [0.5, 1], [0, 1], clamp),
                }}
              >
                <div style={{ position: "relative", minWidth: 96, height: rowHeight }}>
                  {[r.missing ? "—" : (r.display ?? r.value.toFixed(1)), r.to === undefined || r.missing ? null : (r.toDisplay ?? r.to.toFixed(1))].map((txt, k) =>
                    txt === null ? null : (
                      <span
                        key={k}
                        style={{
                          position: "absolute",
                          left: 0,
                          top: "50%",
                          translate: `0 ${-50 + (k === 0 ? -swap * 30 : (1 - swap) * 30)}%`,
                          opacity: k === 0 ? 1 - swap : swap,
                          fontFamily: F.bold,
                          fontSize: 44,
                          color: focusP > 0.5 ? tint : C.white,
                          textShadow: focusP > 0.5 ? textGlow(tint, 0.8) : "none",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {txt}
                      </span>
                    ),
                  )}
                </div>
                {r.delta ? (
                  <span
                    style={{
                      padding: "6px 14px",
                      borderRadius: 999,
                      border: `1px solid ${r.deltaColor ?? C.gray}`,
                      fontFamily: F.mono,
                      fontSize: 22,
                      color: r.deltaColor ?? C.gray,
                      opacity: deltaP,
                      translate: `0 ${(1 - deltaP) * 10}px`,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {r.delta}
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}

        {gap
          ? (() => {
              const a = rows[gap.a];
              const b = rows[gap.b];
              if (!a || !b) return null;
              const va = valueOf(a);
              const vb = valueOf(b);
              const color = gap.color ?? C.qwen;
              const gp = interpolate(frame, [gap.at ?? 0, (gap.at ?? 0) + 14], [0, 1], { ...clamp, easing: EASE });
              const x1 = x(Math.min(va, vb));
              const x2 = x(Math.max(va, vb));
              const top = Math.min(gap.a, gap.b) * pitch - 8;
              const bottom = Math.max(gap.a, gap.b) * pitch + rowHeight + 8;
              return (
                <div
                  style={{
                    position: "absolute",
                    left: labelWidth + x1,
                    top,
                    width: Math.max(4, x2 - x1),
                    height: bottom - top,
                    opacity: gp,
                    zIndex: 2,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderLeft: `2px dashed ${color}`,
                      borderRight: `2px dashed ${color}`,
                      background: `repeating-linear-gradient(135deg, ${color}40 0 6px, ${color}14 6px 12px)`,
                    }}
                  />
                  <div
                    style={{
                      position: "absolute",
                      top: "50%",
                      left: "100%",
                      marginLeft: 22,
                      translate: `0 -50%`,
                      padding: "8px 20px",
                      borderRadius: 10,
                      background: C.bgDeep,
                      border: `1px solid ${color}`,
                      boxShadow: glow(color, 0.6),
                      fontFamily: F.bold,
                      fontSize: 34,
                      color,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {gap.label}
                  </div>
                </div>
              );
            })()
          : null}
      </div>
    </div>
  );
};
