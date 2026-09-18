import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, mixHex } from "./theme";

/**
 * How a shared workload is actually spread over the units that serve it, and
 * what happens to that spread over time.
 *
 * `BarCompare` is horizontal rows of independent quantities, which is right for
 * "this model has more parameters than that one" and wrong here: the bars in a
 * load picture are not independent, they sum to one workload, and the claim is
 * always about the *shape* of the row — flat, or a few towers next to a field
 * of stumps. Standing them up side by side as a distribution makes that shape
 * the first thing the viewer sees, and the even-share line gives it something
 * to be uneven against. `Contention` answers a different question again: how
 * many claimants for how many machines, not how lopsidedly the machines are
 * being fed.
 *
 * The row can move. `to` plus `shiftAt` animates one distribution into another
 * in place, which is the only way to show a runaway — the bars that grow and
 * the bars that die have to be the same bars, or the viewer reads two charts
 * instead of one process. `dead` then marks the units that stopped receiving
 * work at all, because a starved unit is a different state from a lightly
 * loaded one: it is no longer learning anything.
 */
export const LoadBalance: React.FC<{
  /** Share per unit. Any scale — normalised to the row's own total. */
  loads: number[];
  /** Second distribution, animated to in place. */
  to?: number[];
  shiftAt?: number;
  shiftDuration?: number;
  /** Dashed line at the perfectly even share. */
  evenLabel?: string;
  /** Bars at or below this share (after the shift) are drawn starved. */
  deadBelow?: number;
  deadAt?: number;
  deadLabel?: string;
  /** Signed per-unit adjustments, printed under the bars. */
  bias?: number[];
  biasAt?: number;
  label?: string;
  note?: string;
  noteAt?: number;
  accent?: string;
  hotColor?: string;
  width?: number;
  height?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  loads,
  to,
  shiftAt,
  shiftDuration = 40,
  evenLabel,
  deadBelow = 0,
  deadAt,
  deadLabel,
  bias,
  biasAt,
  label,
  note,
  noteAt,
  accent = C.neon,
  hotColor = C.danger,
  width = 1320,
  height = 360,
  delay = 0,
  stagger = 1.5,
  style,
}) => {
  const frame = useCurrentFrame();

  const n = loads.length;
  const shift =
    to && shiftAt !== undefined
      ? interpolate(frame, [shiftAt, shiftAt + shiftDuration], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        })
      : 0;

  const current = loads.map((v, i) => v + ((to?.[i] ?? v) - v) * shift);
  const total = current.reduce((a, b) => a + b, 0) || 1;
  const shares = current.map((v) => v / total);
  const even = 1 / n;
  // Headroom above the tallest bar so a runaway still has somewhere to go.
  const span = Math.max(...shares, even * 1.6) * 1.12;

  const barsTop = label ? 46 : 8;
  const biasRow = bias ? 40 : 0;
  const axisY = height - 46 - biasRow;
  const plotH = axisY - barsTop;
  const gap = Math.min(14, 700 / n);
  const barW = (width - gap * (n - 1)) / n;

  const evenY = axisY - even * (plotH / span);
  const dead = deadAt !== undefined && frame >= deadAt;

  return (
    <div style={{ width, ...style }}>
      <div style={{ position: "relative", width, height }}>
        {label ? (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              fontFamily: F.mono,
              fontSize: 21,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.gray,
            }}
          >
            {label}
          </div>
        ) : null}

        {/* even share */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: evenY,
            height: 0,
            borderTop: `1px dashed ${C.gray}77`,
            opacity: interpolate(frame, [delay + 6, delay + 22], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        />
        {evenLabel ? (
          <div
            style={{
              position: "absolute",
              right: 0,
              top: evenY - 30,
              fontFamily: F.mono,
              fontSize: 19,
              color: C.gray,
              opacity: interpolate(frame, [delay + 10, delay + 26], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {evenLabel}
          </div>
        ) : null}

        {shares.map((s, i) => {
          const at = delay + i * stagger;
          const grow = interpolate(frame, [at, at + 20], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const h = Math.max(2, s * (plotH / span) * grow);
          const starved = dead && s <= deadBelow;
          const heat = Math.max(0, Math.min(1, (s - even) / (even * 1.4)));
          const color = starved ? C.panel : mixHex(accent, hotColor, heat);

          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: i * (barW + gap),
                width: barW,
                top: axisY - h,
                height: h,
                borderRadius: 4,
                background: starved ? "transparent" : `${color}d0`,
                border: starved ? `1px dashed ${C.gray}66` : "none",
                boxShadow: starved || heat < 0.25 ? "none" : glow(color, 0.45 * heat),
              }}
            />
          );
        })}

        {/* baseline */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: axisY,
            height: 1,
            background: `${C.gray}55`,
          }}
        />

        {bias
          ? bias.map((b, i) => (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: i * (barW + gap),
                  width: barW,
                  top: axisY + 12,
                  textAlign: "center",
                  fontFamily: F.mono,
                  fontSize: Math.min(20, barW * 0.42),
                  color: b >= 0 ? accent : C.qwen,
                  opacity: interpolate(
                    frame,
                    [biasAt ?? delay, (biasAt ?? delay) + 14],
                    [0, 1],
                    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                  ),
                }}
              >
                {b === 0 ? "0" : `${b > 0 ? "+" : "−"}${Math.abs(b).toFixed(2)}`}
              </div>
            ))
          : null}

        {deadLabel && dead ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              top: axisY + 12 + biasRow,
              fontFamily: F.regular,
              fontSize: 26,
              color: C.gray,
              opacity: interpolate(frame, [deadAt ?? 0, (deadAt ?? 0) + 14], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {deadLabel}
          </div>
        ) : null}
      </div>

      {note ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 30,
            color: C.white,
            marginTop: 14,
            opacity: interpolate(
              frame,
              [noteAt ?? delay + 30, (noteAt ?? delay + 30) + 14],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
            ),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
