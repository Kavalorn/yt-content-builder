import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type PowerLoad = {
  label: string;
  /** Continuous draw in watts. Drives the geometry. */
  watts: number;
  accent?: string;
  /** Frame this load lands on the rail. Defaults to its stagger slot. */
  at?: number;
};

const fmt = (w: number) => Math.round(w).toLocaleString("en-US");

/**
 * Everything plugged in, drawn against what the wall will give: one rail, one
 * segment per device, a breaker line, and the running total in watts.
 *
 * `BarCompare` ranks devices against each other, which is the wrong question —
 * nobody buys one card at a time, they add a second one to the machine that is
 * already running. `MemoryStack` has the right stacked shape but its axis is
 * hard-coded in gigabytes and its failure is "does not fit", while a circuit
 * fails the opposite way: the load does fit, it just costs money every hour and
 * eventually trips something. So the unit is the watt, the total is a first
 * class readout rather than something the viewer sums up from the legend, and
 * the segment past `capacity` is hatched instead of hidden.
 *
 * Loads take their own `at` frame, because the narration adds them one sentence
 * at a time and the rail has to fill on the sentence that names each one.
 */
export const PowerRail: React.FC<{
  loads: PowerLoad[];
  /** Breaker or supply limit, in watts. */
  capacity: number;
  capacityLabel?: string;
  /** Full-width value of the rail. Defaults to whichever is larger. */
  scaleMax?: number;
  /** Caption above the running total. */
  totalLabel?: string;
  note?: string;
  noteAt?: number;
  width?: number;
  height?: number;
  delay?: number;
  stagger?: number;
  growth?: number;
  accent?: string;
  style?: React.CSSProperties;
}> = ({
  loads,
  capacity,
  capacityLabel,
  scaleMax,
  totalLabel,
  note,
  noteAt,
  width = 1300,
  height = 88,
  delay = 0,
  stagger = 26,
  growth = 24,
  accent = C.neon,
  style,
}) => {
  const frame = useCurrentFrame();

  const sum = loads.reduce((a, l) => a + l.watts, 0);
  const span = scaleMax ?? Math.max(capacity, sum) * 1.1;
  const px = (w: number) => (w / span) * width;

  const at = (i: number) => loads[i].at ?? delay + 10 + i * stagger;
  const grown = loads.map((l, i) =>
    interpolate(frame, [at(i), at(i) + growth], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    }),
  );
  const live = loads.reduce((a, l, i) => a + l.watts * grown[i], 0);

  const enter = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  let cursor = 0;

  return (
    <div
      style={{
        width,
        display: "flex",
        flexDirection: "column",
        gap: 18,
        opacity: enter,
        ...style,
      }}
    >
      {/* the number on the bill */}
      <div style={{ display: "flex", alignItems: "flex-end", gap: 26 }}>
        <Icon name="bolt" size={46} color={live > capacity ? C.danger : accent} />
        <div>
          {totalLabel ? (
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 20,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: C.gray,
                marginBottom: 4,
              }}
            >
              {totalLabel}
            </div>
          ) : null}
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 76,
              lineHeight: 1,
              color: live > capacity ? C.danger : C.white,
              textShadow: `0 0 30px ${live > capacity ? C.danger : accent}44`,
            }}
          >
            {fmt(live)} W
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 8,
            marginLeft: "auto",
            paddingBottom: 6,
          }}
        >
          {loads.map((l, i) => (
            <div
              key={l.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                opacity: grown[i] > 0 ? 1 : 0,
              }}
            >
              <span
                style={{
                  width: 13,
                  height: 13,
                  borderRadius: 3,
                  background: l.accent ?? accent,
                  boxShadow: `0 0 10px ${l.accent ?? accent}aa`,
                }}
              />
              <span style={{ fontFamily: F.regular, fontSize: 24, color: C.white }}>
                {l.label}
              </span>
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 24,
                  color: l.accent ?? accent,
                }}
              >
                {fmt(l.watts)} W
              </span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ position: "relative", width, height }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 14,
            background: `${C.panel}77`,
            border: `1px solid ${C.teal}33`,
            overflow: "hidden",
          }}
        >
          {loads.map((l, i) => {
            const tone = l.accent ?? accent;
            const from = cursor;
            cursor += l.watts;
            const end = from + l.watts * grown[i];
            const fitEnd = Math.min(end, capacity);
            const pieces: { key: string; x: number; w: number; over: boolean }[] =
              [];

            if (fitEnd > from) {
              pieces.push({
                key: `${l.label}-fit`,
                x: px(from),
                w: px(fitEnd - from),
                over: false,
              });
            }
            if (end > capacity) {
              const overFrom = Math.max(from, capacity);
              pieces.push({
                key: `${l.label}-over`,
                x: px(overFrom),
                w: px(end - overFrom),
                over: true,
              });
            }

            return pieces.map((piece) => (
              <div
                key={piece.key}
                style={{
                  position: "absolute",
                  left: piece.x,
                  top: 0,
                  width: piece.w,
                  height: "100%",
                  background: piece.over
                    ? `repeating-linear-gradient(135deg, ${C.danger}cc 0 10px, ${C.danger}66 10px 20px)`
                    : `linear-gradient(90deg, ${tone}55, ${tone})`,
                  boxShadow: `0 0 30px ${piece.over ? C.danger : tone}55`,
                  borderRight: piece.w > 2 ? `1px solid ${C.bgDeep}88` : undefined,
                }}
              />
            ));
          })}
        </div>

        {/* the breaker */}
        <div
          style={{
            position: "absolute",
            left: px(capacity),
            top: -18,
            bottom: -18,
            width: 3,
            background: C.white,
            boxShadow: glow(C.white, 0.8),
            opacity: interpolate(frame, [delay + 4, delay + 18], [0, 0.9], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        />
        {capacityLabel ? (
          <div
            style={{
              position: "absolute",
              left: px(capacity) + 14,
              top: -58,
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 2,
              color: C.white,
              whiteSpace: "nowrap",
              opacity: interpolate(frame, [delay + 6, delay + 20], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            {capacityLabel}
          </div>
        ) : null}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontFamily: F.mono,
          fontSize: 19,
          color: C.gray,
          opacity: 0.7,
        }}
      >
        <span>0 W</span>
        <span>{fmt(span)} W</span>
      </div>

      {note ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 26,
            color: C.gray,
            opacity: interpolate(
              frame,
              [noteAt ?? delay + 30, (noteAt ?? delay + 30) + 14],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            ),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
