import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type DieBlock = {
  label: string;
  sub?: string;
  /** Relative width of the area inside the die. Defaults to 1. */
  span?: number;
  accent?: string;
  /** Fine cell texture inside the block — an array of storage, not logic. */
  cells?: boolean;
};

/**
 * A chip drawn as a floorplan: a package, the die inside it, and named areas
 * that take up a proportion of that die.
 *
 * A row of `FeatureCard`s or `Panel`s can list the same block names, but a
 * list says only "these things exist". Every hardware claim worth animating is
 * instead a claim about *area on one piece of silicon* — that the weights sit
 * on the die rather than in a box beside it, or that the rewritable part is a
 * sliver next to something enormous. Proportional spans say that in the shape
 * itself, and the package outline is what makes "this is one chip, not a rack"
 * readable with no caption at all.
 *
 * Nothing travels between the blocks. Traffic across a die is `MemoryWall`'s
 * subject; this diagram is about what the silicon is spent on.
 */
export const SiliconDie: React.FC<{
  blocks: DieBlock[];
  /** Which block is lit. The rest dim rather than disappear. */
  active?: number | null;
  /** Frame the highlight lands on. Before it every block reads equally. */
  activeAt?: number;
  /** Caption printed on the package, above the die. */
  label?: string;
  /** Line under the package, revealed at `noteAt`. */
  note?: string;
  noteAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  blocks,
  active = null,
  activeAt = 0,
  label,
  note,
  noteAt = 0,
  width = 1180,
  height = 470,
  accent = C.neon,
  delay = 0,
  stagger = 5,
  style,
}) => {
  const frame = useCurrentFrame();

  const lit = active !== null && frame >= activeAt;

  // The pad ring: enough ticks to read as a package, few enough that they stay
  // separate pads at 1920 rather than turning into a solid grey line.
  const padsX = 26;
  const padsY = 10;

  return (
    <div style={{ width, ...style }}>
      <div
        style={{
          position: "relative",
          width,
          height,
          borderRadius: 22,
          background: `linear-gradient(155deg, ${C.panel} 0%, ${C.bgDeep} 100%)`,
          border: `1px solid ${C.panel}`,
          boxShadow: "0 26px 70px rgba(0,0,0,0.5)",
          opacity: interpolate(frame, [delay, delay + 16], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
          translate: `0px ${interpolate(frame, [delay, delay + 22], [26, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          })}px`,
        }}
      >
        {/* pad ring */}
        {Array.from({ length: padsX }).map((_, i) => (
          <React.Fragment key={`x-${i}`}>
            <div
              style={{
                position: "absolute",
                top: 10,
                left: `${((i + 0.5) / padsX) * 100}%`,
                width: 10,
                height: 5,
                borderRadius: 2,
                background: `${C.gray}44`,
              }}
            />
            <div
              style={{
                position: "absolute",
                bottom: 10,
                left: `${((i + 0.5) / padsX) * 100}%`,
                width: 10,
                height: 5,
                borderRadius: 2,
                background: `${C.gray}44`,
              }}
            />
          </React.Fragment>
        ))}
        {Array.from({ length: padsY }).map((_, i) => (
          <React.Fragment key={`y-${i}`}>
            <div
              style={{
                position: "absolute",
                left: 10,
                top: `${((i + 0.5) / padsY) * 100}%`,
                width: 5,
                height: 10,
                borderRadius: 2,
                background: `${C.gray}44`,
              }}
            />
            <div
              style={{
                position: "absolute",
                right: 10,
                top: `${((i + 0.5) / padsY) * 100}%`,
                width: 5,
                height: 10,
                borderRadius: 2,
                background: `${C.gray}44`,
              }}
            />
          </React.Fragment>
        ))}

        {/* die */}
        <div
          style={{
            position: "absolute",
            inset: 34,
            borderRadius: 12,
            padding: label ? "16px 18px 18px" : 18,
            background: `${C.bgDeep}dd`,
            border: `1px solid ${accent}33`,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {label ? (
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 19,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: C.gray,
                marginBottom: 12,
              }}
            >
              {label}
            </div>
          ) : null}

          <div style={{ flex: 1, display: "flex", gap: 12 }}>
            {blocks.map((b, i) => {
              const tone = b.accent ?? accent;
              const on = !lit || active === i;
              const enter = interpolate(
                frame,
                [delay + 14 + i * stagger, delay + 14 + i * stagger + 14],
                [0, 1],
                {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                },
              );

              return (
                <div
                  key={b.label}
                  style={{
                    flex: b.span ?? 1,
                    minWidth: 0,
                    borderRadius: 8,
                    border: `1px solid ${tone}${on ? "aa" : "33"}`,
                    background: b.cells
                      ? `repeating-linear-gradient(90deg, ${tone}${
                          on ? "26" : "10"
                        } 0 6px, transparent 6px 12px), repeating-linear-gradient(0deg, ${tone}${
                          on ? "26" : "10"
                        } 0 6px, transparent 6px 12px)`
                      : `${tone}${on ? "1e" : "0d"}`,
                    boxShadow: on && lit ? glow(tone, 0.8) : "none",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                    padding: 10,
                    opacity: enter * (on ? 1 : 0.45),
                    textAlign: "center",
                  }}
                >
                  <span
                    style={{
                      fontFamily: F.bold,
                      fontSize: 26,
                      lineHeight: 1.15,
                      color: on ? C.white : C.gray,
                    }}
                  >
                    {b.label}
                  </span>
                  {b.sub ? (
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: 18,
                        color: on ? tone : C.gray,
                      }}
                    >
                      {b.sub}
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {note ? (
        <div
          style={{
            marginTop: 22,
            fontFamily: F.regular,
            fontSize: 28,
            color: C.gray,
            textAlign: "center",
            opacity: interpolate(frame, [noteAt, noteAt + 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
