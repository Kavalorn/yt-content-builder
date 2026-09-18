import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type CostLine = {
  label: string;
  /** What is actually being billed — "1M output tokens", "per GPU-hour". */
  unit?: string;
  /** The price as it is printed on the bill. */
  price: string;
  /** Short qualifier to the right of the price — "4× the input rate". */
  note?: string;
  /** 0…1 share of the bill this line is. Drives the bar under the row. */
  weight?: number;
  accent?: string;
  at?: number;
  /** The line stops being charged: the price is struck and replaced. */
  zeroAt?: number;
  zeroPrice?: string;
};

/**
 * A price list where each row carries what is billed, at what rate, and
 * whether it is billed at all.
 *
 * `BarCompare` can rank prices and nothing else: it turns every row into one
 * number, drops the unit, and has no way to say "this line is on the invoice
 * and costs nothing". That sentence is the whole argument whenever a vendor
 * removes a charge rather than lowering it, and it only lands if the row stays
 * on screen — an unbilled line that disappears reads as a line that was never
 * offered. So a zeroed row keeps its position, its unit and its bar slot, and
 * only the figure changes, struck through with the replacement beside it.
 *
 * `Ledger` is the neighbour for requirements that are either met or missing;
 * it has no rates and no total, and a bill without a total is not a bill.
 */
export const CostSheet: React.FC<{
  lines: CostLine[];
  title?: string;
  /** Bottom row, drawn under a rule. */
  total?: string;
  totalLabel?: string;
  totalAt?: number;
  note?: string;
  noteAt?: number;
  width?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  lines,
  title,
  total,
  totalLabel = "per run",
  totalAt,
  note,
  noteAt,
  width = 1180,
  accent = C.neon,
  delay = 0,
  stagger = 18,
  style,
}) => {
  const frame = useCurrentFrame();

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        width,
        borderRadius: 18,
        background: C.panelSoft,
        border: `1px solid ${accent}33`,
        boxShadow: "0 30px 90px rgba(0,0,0,0.5)",
        overflow: "hidden",
        opacity: enter,
        translate: `0px ${(1 - enter) * 22}px`,
        ...style,
      }}
    >
      {title ? (
        <div
          style={{
            padding: "16px 34px",
            background: C.panel,
            borderBottom: `1px solid ${accent}1f`,
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          {title}
        </div>
      ) : null}

      <div style={{ padding: "12px 34px 20px" }}>
        {lines.map((l, i) => {
          const at = l.at ?? delay + 16 + i * stagger;
          const e = interpolate(frame, [at, at + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const tone = l.accent ?? C.white;
          const zeroed =
            l.zeroAt !== undefined
              ? interpolate(frame, [l.zeroAt, l.zeroAt + 14], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                })
              : 0;

          return (
            <div
              key={l.label}
              style={{
                padding: "22px 0",
                borderBottom: i === lines.length - 1 ? "none" : `1px solid ${C.panel}`,
                opacity: e,
                translate: `0px ${(1 - e) * 14}px`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  gap: 30,
                }}
              >
                <div>
                  <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>
                    {l.label}
                  </div>
                  {l.unit ? (
                    <div
                      style={{
                        fontFamily: F.mono,
                        fontSize: 21,
                        color: C.gray,
                        marginTop: 6,
                      }}
                    >
                      {l.unit}
                    </div>
                  ) : null}
                </div>

                <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
                  {l.note ? (
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: 22,
                        color: l.accent ?? C.gray,
                        opacity: 1 - zeroed,
                      }}
                    >
                      {l.note}
                    </span>
                  ) : null}
                  <span
                    style={{
                      fontFamily: F.bold,
                      fontSize: 44,
                      color: tone,
                      opacity: 1 - zeroed * 0.6,
                      textDecoration: zeroed > 0.5 ? "line-through" : "none",
                      textDecorationColor: `${C.gray}aa`,
                    }}
                  >
                    {l.price}
                  </span>
                  {l.zeroPrice && zeroed > 0 ? (
                    <span
                      style={{
                        fontFamily: F.bold,
                        fontSize: 50,
                        color: accent,
                        opacity: zeroed,
                        textShadow: textGlow(accent, 1),
                      }}
                    >
                      {l.zeroPrice}
                    </span>
                  ) : null}
                </div>
              </div>

              {l.weight !== undefined ? (
                <div
                  style={{
                    marginTop: 16,
                    height: 10,
                    borderRadius: 6,
                    background: "rgba(42,50,58,0.6)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${Math.max(0, l.weight * (1 - zeroed)) * 100}%`,
                      borderRadius: 6,
                      background: l.accent ?? accent,
                      boxShadow: glow(l.accent ?? accent, 0.4),
                    }}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {total ? (
        <div
          style={{
            padding: "24px 34px 30px",
            borderTop: `2px solid ${accent}55`,
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            opacity: interpolate(
              frame,
              [totalAt ?? delay + 70, (totalAt ?? delay + 70) + 14],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            ),
          }}
        >
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.gray,
            }}
          >
            {totalLabel}
          </span>
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 60,
              color: accent,
              textShadow: textGlow(accent, 1),
            }}
          >
            {total}
          </span>
        </div>
      ) : null}

      {note ? (
        <div
          style={{
            padding: "0 34px 26px",
            fontFamily: F.regular,
            fontSize: 26,
            color: C.gray,
            opacity: interpolate(
              frame,
              [noteAt ?? delay + 80, (noteAt ?? delay + 80) + 14],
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
