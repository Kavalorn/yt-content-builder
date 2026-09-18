import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type RackUnit = {
  label: string;
  sub?: string;
  /** Height in rack units. Defaults to 1. */
  u?: number;
  accent?: string;
  /** An unpopulated slot: outline only, no hardware in it. */
  empty?: boolean;
};

/**
 * A rack: a fixed enclosure with slots, and specific hardware mounted in them.
 *
 * A column of `Panel`s lists the same machines, but the sentence being made
 * whenever a rack appears is a sentence about *the box* — that this many
 * kilowatts and this much plumbing are the price of admission, or that a new
 * kind of card now sits in the same chassis as the old one. Slots, rails and a
 * coolant loop carry that; floating cards carry none of it, and they lose the
 * scale contrast that makes a single chip beside a rack mean anything.
 */
export const ServerRack: React.FC<{
  /** Top of the array is the top of the rack. */
  units: RackUnit[];
  title?: string;
  /** Which unit is lit. The rest dim rather than disappear. */
  active?: number | null;
  activeAt?: number;
  /** Draws the coolant loop down both rails — the cost of a dense rack. */
  liquid?: boolean;
  liquidAt?: number;
  /** Line under the rack. */
  caption?: string;
  captionAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  /** Per-unit entrance frames. Overrides the stagger when a slot has to land
   * on its own sentence rather than on the one that opened the rack. */
  delays?: number[];
  style?: React.CSSProperties;
}> = ({
  units,
  title,
  active = null,
  activeAt = 0,
  liquid = false,
  liquidAt = 0,
  caption,
  captionAt = 0,
  width = 400,
  height = 620,
  accent = C.neon,
  delay = 0,
  stagger = 4,
  delays,
  style,
}) => {
  const frame = useCurrentFrame();

  const totalU = units.reduce((sum, u) => sum + (u.u ?? 1), 0);
  const railW = 16;
  const gap = 5;
  const innerW = width - railW * 2 - 16;
  const lit = active !== null && frame >= activeAt;

  let cursor = 0;
  const bands = units.map((u) => {
    const h = ((u.u ?? 1) / totalU) * height;
    const top = cursor;
    cursor += h;
    return { top, height: h - gap };
  });

  const holes = Math.max(6, Math.round(height / 34));
  const coolant = interpolate(frame, [liquidAt, liquidAt + 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        width,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        ...style,
      }}
    >
      {title ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
            marginBottom: 14,
            opacity: interpolate(frame, [delay, delay + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {title}
        </div>
      ) : null}

      <div
        style={{
          position: "relative",
          width,
          height: height + 20,
          padding: `10px 8px`,
          borderRadius: 12,
          background: `linear-gradient(160deg, ${C.panel}88, ${C.bgDeep}dd)`,
          border: `1px solid ${C.panel}`,
          boxShadow: "0 26px 70px rgba(0,0,0,0.55)",
          opacity: interpolate(frame, [delay, delay + 16], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
          translate: `0px ${interpolate(frame, [delay, delay + 22], [24, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          })}px`,
        }}
      >
        {/* mounting rails */}
        {[0, 1].map((side) => (
          <div
            key={side}
            style={{
              position: "absolute",
              top: 10,
              bottom: 10,
              left: side === 0 ? 8 : undefined,
              right: side === 1 ? 8 : undefined,
              width: railW,
              borderRadius: 4,
              background: `${C.panel}cc`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-around",
              paddingBlock: 6,
            }}
          >
            {Array.from({ length: holes }).map((_, i) => (
              <span
                key={i}
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 2,
                  background: C.bgDeep,
                }}
              />
            ))}
          </div>
        ))}

        {/* coolant loop */}
        {liquid
          ? [0, 1].map((side) => (
              <div
                key={side}
                style={{
                  position: "absolute",
                  top: 4,
                  bottom: 4,
                  left: side === 0 ? 0 : undefined,
                  right: side === 1 ? 0 : undefined,
                  width: 7,
                  borderRadius: 6,
                  background: `linear-gradient(180deg, ${C.teal}, ${accent}aa)`,
                  boxShadow: glow(accent, 0.5),
                  opacity: coolant * 0.9,
                }}
              />
            ))
          : null}

        <div style={{ position: "relative", width: "100%", height }}>
          {units.map((u, i) => {
            const tone = u.accent ?? accent;
            const shown = !lit || active === i;
            const step = delays?.[i] ?? delay + 12 + i * stagger;
            const enter = interpolate(frame, [step, step + 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            });

            return (
              <div
                key={`${u.label}-${i}`}
                style={{
                  position: "absolute",
                  top: bands[i].top,
                  left: railW + 4,
                  width: innerW,
                  height: bands[i].height,
                  borderRadius: 5,
                  border: `1px solid ${u.empty ? `${C.gray}33` : `${tone}${shown ? "aa" : "33"}`}`,
                  background: u.empty
                    ? "transparent"
                    : `linear-gradient(180deg, ${tone}${shown ? "24" : "0e"}, ${C.bgDeep}cc)`,
                  boxShadow: shown && lit && !u.empty ? glow(tone, 0.7) : "none",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  paddingInline: 12,
                  opacity: enter * (shown ? 1 : 0.4),
                  overflow: "hidden",
                }}
              >
                {u.empty ? null : (
                  <span
                    style={{
                      width: 4,
                      height: "58%",
                      borderRadius: 2,
                      background: tone,
                      boxShadow: glow(tone, 0.5),
                      flexShrink: 0,
                    }}
                  />
                )}
                <span style={{ minWidth: 0, flex: 1 }}>
                  <span
                    style={{
                      display: "block",
                      fontFamily: F.bold,
                      fontSize: 22,
                      lineHeight: 1.1,
                      color: u.empty ? `${C.gray}88` : shown ? C.white : C.gray,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {u.label}
                  </span>
                  {u.sub ? (
                    <span
                      style={{
                        display: "block",
                        fontFamily: F.mono,
                        fontSize: 15,
                        color: shown ? tone : C.gray,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {u.sub}
                    </span>
                  ) : null}
                </span>
                {/* vents */}
                {u.empty ? null : (
                  <span
                    style={{
                      width: 26,
                      height: "62%",
                      flexShrink: 0,
                      borderRadius: 3,
                      background: `repeating-linear-gradient(0deg, ${C.gray}2e 0 2px, transparent 2px 6px)`,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {caption ? (
        <div
          style={{
            marginTop: 18,
            fontFamily: F.regular,
            fontSize: 26,
            color: C.gray,
            textAlign: "center",
            opacity: interpolate(frame, [captionAt, captionAt + 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {caption}
        </div>
      ) : null}
    </div>
  );
};
