import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type BitField = {
  /** Caption under this run of bits — "sign", "exponent", "mantissa". */
  label?: string;
  /** May be fractional: 1.58 draws one whole cell and 58 % of a second one. */
  bits: number;
  accent?: string;
};

/**
 * One number's storage, drawn as the individual bits it occupies.
 *
 * `BarCompare` would render "32 vs 16 vs 1.58" as three lengths, which is the
 * same claim a bar chart always makes: this one is bigger than that one. The
 * claim a precision format actually makes is different — a bit is a countable
 * thing, and the viewer has to be able to *count* the boxes to believe that a
 * weight can live in fewer than two of them. So the unit cell is the bit, the
 * cell size is identical between rows, and the row length is therefore the
 * cost. Fractional widths are supported for exactly one reason: 1.58 bits is a
 * real number of bits, and rounding it up to two on screen would delete the
 * entire premise of the format.
 *
 * `fields` are laid out left to right with their own captions, so the same
 * component draws an IEEE float (sign / exponent / mantissa) and a ternary
 * weight (one unnamed run) without a second code path.
 */
export const BitWidth: React.FC<{
  fields: BitField[];
  /** Format name printed on the left — "FP16", "INT8", "ternary". */
  label?: string;
  /** Right-hand caption. Defaults to the summed bit count. */
  total?: string;
  /** Line under the row: what this format is being used for. */
  note?: string;
  cell?: number;
  gap?: number;
  accent?: string;
  /** Draws the whole row at low emphasis — the baseline being compared against. */
  dim?: boolean;
  delay?: number;
  stagger?: number;
  labelWidth?: number;
  style?: React.CSSProperties;
}> = ({
  fields,
  label,
  total,
  note,
  cell = 26,
  gap = 4,
  accent = C.neon,
  dim = false,
  delay = 0,
  stagger = 1.1,
  labelWidth = 190,
  style,
}) => {
  const frame = useCurrentFrame();
  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const sum = fields.reduce((a, f) => a + f.bits, 0);
  const totalLabel = total ?? `${Number(sum.toFixed(2))} bit${sum === 1 ? "" : "s"}`;

  let index = 0;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 26,
        opacity: appear,
        translate: `0px ${(1 - appear) * 16}px`,
        ...style,
      }}
    >
      {label ? (
        <div
          style={{
            width: labelWidth,
            paddingTop: cell * 0.18,
            fontFamily: F.bold,
            fontSize: 30,
            textAlign: "right",
            color: dim ? C.gray : accent,
            letterSpacing: 1,
          }}
        >
          {label}
        </div>
      ) : null}

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
          {fields.map((field, fi) => {
            const fieldAccent = field.accent ?? accent;
            const whole = Math.floor(field.bits + 1e-6);
            const frac = field.bits - whole;
            const widths = [
              ...Array.from({ length: whole }, () => 1),
              ...(frac > 0.01 ? [frac] : []),
            ];

            return (
              <div
                key={`${field.label ?? "field"}-${fi}`}
                style={{ display: "flex", flexDirection: "column", gap: 10 }}
              >
                <div style={{ display: "flex", gap, alignItems: "stretch" }}>
                  {widths.map((w, ci) => {
                    const at = delay + 8 + index++ * stagger;
                    const p = interpolate(frame, [at, at + 10], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: EASE,
                    });
                    const partial = w < 1;
                    return (
                      <div
                        key={ci}
                        style={{
                          width: cell * w,
                          height: cell,
                          borderRadius: 4,
                          background: dim
                            ? `${C.gray}1F`
                            : `${fieldAccent}${partial ? "3A" : "26"}`,
                          border: `1px solid ${dim ? `${C.gray}55` : `${fieldAccent}${partial ? "FF" : "99"}`}`,
                          boxShadow:
                            dim || !partial ? undefined : glow(fieldAccent, 0.5),
                          opacity: p,
                        }}
                      />
                    );
                  })}
                </div>
                {field.label ? (
                  <div
                    style={{
                      fontFamily: F.mono,
                      fontSize: 17,
                      letterSpacing: 1.5,
                      color: dim ? `${C.gray}AA` : C.gray,
                    }}
                  >
                    {field.label}
                  </div>
                ) : null}
              </div>
            );
          })}

          <div
            style={{
              paddingBottom: 2,
              fontFamily: F.bold,
              fontSize: 32,
              color: dim ? C.gray : accent,
              whiteSpace: "nowrap",
              opacity: interpolate(frame, [delay + 14, delay + 28], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {totalLabel}
          </div>
        </div>

        {note ? (
          <div
            style={{
              fontFamily: F.regular,
              fontSize: 22,
              color: C.gray,
              opacity: interpolate(frame, [delay + 20, delay + 34], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            {note}
          </div>
        ) : null}
      </div>
    </div>
  );
};
