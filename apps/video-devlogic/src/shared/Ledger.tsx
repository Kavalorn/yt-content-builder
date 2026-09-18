import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, textGlow } from "./theme";

export type LedgerItem = {
  label: string;
  /** Short qualifier printed under the label. */
  sub?: string;
  /** Frame the row is written down. Overrides the stagger slot. */
  at?: number;
  /** `missing` strikes the row through and recolours it. */
  state?: "have" | "missing";
  /** Frame the row flips to `missing`. Defaults to the moment it appears. */
  missAt?: number;
};

/**
 * A list of things that are required, each one either written down or not.
 *
 * `BulletList` can stagger short points but it has no second state: every
 * bullet it draws is a bullet that is true. The recurring claim here is the
 * opposite shape — a fixed set of entries where the interesting information is
 * *which ones are absent*, and where absence is not decoration but the failure
 * itself. So a row can flip to `missing` on its own frame, keeping its slot,
 * struck through rather than removed: a requirement you did not meet is still
 * a requirement, and deleting the row would quietly let the list pass.
 *
 * `gate` prints the all-or-nothing line under the columns — the sentence that
 * turns a list into a test.
 */
export const Ledger: React.FC<{
  items: LedgerItem[];
  delay?: number;
  stagger?: number;
  columns?: 1 | 2;
  numbered?: boolean;
  width?: number;
  size?: number;
  accent?: string;
  missColor?: string;
  /** The all-or-nothing line under the list, and the frame it lands on. */
  gate?: string;
  gateAt?: number;
  style?: React.CSSProperties;
}> = ({
  items,
  delay = 0,
  stagger = 14,
  columns = 1,
  numbered = true,
  width = 1180,
  size = 30,
  accent = C.neon,
  missColor = C.danger,
  gate,
  gateAt,
  style,
}) => {
  const frame = useCurrentFrame();

  const gateP = interpolate(
    frame,
    [gateAt ?? delay + items.length * stagger, (gateAt ?? delay + items.length * stagger) + 14],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
  );

  return (
    <div style={{ width, ...style }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${columns}, 1fr)`,
          columnGap: 54,
          rowGap: size * 0.75,
        }}
      >
        {items.map((item, i) => {
          const at = item.at ?? delay + i * stagger;
          const p = interpolate(frame, [at, at + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const missAt = item.missAt ?? at;
          const miss =
            item.state === "missing"
              ? interpolate(frame, [missAt, missAt + 12], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                })
              : 0;
          const color = miss > 0.5 ? missColor : accent;

          return (
            <div
              key={item.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                opacity: p * (1 - miss * 0.45),
                translate: `${(1 - p) * -20}px 0px`,
              }}
            >
              <div
                style={{
                  width: size * 1.3,
                  height: size * 1.3,
                  flexShrink: 0,
                  borderRadius: 8,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: `1px solid ${color}77`,
                  background: `${color}14`,
                  boxShadow: `0 0 18px ${color}22`,
                }}
              >
                <Icon
                  name={miss > 0.5 ? "cross" : "check"}
                  size={size * 0.78}
                  color={color}
                  strokeWidth={2}
                />
              </div>

              {numbered ? (
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: size * 0.6,
                    letterSpacing: 2,
                    color: `${C.gray}99`,
                    width: size * 1.4,
                    flexShrink: 0,
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </div>
              ) : null}

              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: size,
                    lineHeight: 1.2,
                    color: miss > 0.5 ? missColor : C.white,
                    textDecoration: miss > 0.5 ? "line-through" : "none",
                    textDecorationColor: `${missColor}cc`,
                  }}
                >
                  {item.label}
                </div>
                {item.sub ? (
                  <div
                    style={{
                      fontFamily: F.mono,
                      fontSize: size * 0.6,
                      letterSpacing: 1,
                      color: C.gray,
                      marginTop: 4,
                    }}
                  >
                    {item.sub}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {gate ? (
        <div
          style={{
            marginTop: 40,
            paddingTop: 26,
            borderTop: `1px solid ${accent}33`,
            fontFamily: F.bold,
            fontSize: size * 0.92,
            color: accent,
            textShadow: textGlow(accent, 0.8),
            opacity: gateP,
            translate: `0px ${(1 - gateP) * 14}px`,
          }}
        >
          {gate}
        </div>
      ) : null}
    </div>
  );
};
