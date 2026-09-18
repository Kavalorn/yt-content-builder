import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "./theme";

export type RailStage = {
  label: string;
  /** Short caption under the label — a unit, a verb, a name. */
  sub?: string;
  accent?: string;
};

/**
 * Numbered stages on a spine, with one of them lit.
 *
 * `FlowChain` draws a pipeline: arrows between nodes assert that the thing on
 * the left turns into the thing on the right, which is exactly the claim a
 * lifecycle index must not make — stage six does not consume stage five, and
 * teams routinely adopt them out of order. `TimeRuler` is a continuous axis and
 * cannot say "six", the number that is the whole point.
 *
 * What this draws is a *register*: the same six names in the same six places
 * every time it appears, so that a film can point at one of them across twenty
 * minutes and the viewer knows which one without a legend. `active` lights one
 * and drops the rest to a third of their weight; `done` fills markers that have
 * already been dealt with; `order` prints an adoption rank inside the marker
 * instead of its position, which is how a later act says "second first, then
 * fourth" without redrawing the rail.
 */
export const StageRail: React.FC<{
  stages: RailStage[];
  /** Per-stage entrance frames. Overrides `delay` / `stagger`. */
  delays?: number[];
  delay?: number;
  stagger?: number;
  /** Index kept lit. The rest sit dim. `null` shows all equally. */
  active?: number | null;
  /** Frame `active` takes effect. */
  activeAt?: number;
  /** Indices drawn with a filled marker — already handled. */
  done?: number[];
  /** Adoption rank per stage, printed in place of the position number. */
  order?: (number | null)[];
  width?: number;
  accent?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({
  stages,
  delays,
  delay = 0,
  stagger = 12,
  active = null,
  activeAt,
  done,
  order,
  width = 1560,
  accent = C.neon,
  size = 26,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = stages.length;
  const marker = size * 2.1;

  const focus =
    active === null
      ? 0
      : interpolate(frame, [activeAt ?? delay, (activeAt ?? delay) + 12], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  const spine = interpolate(frame, [delay, delay + 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ width, position: "relative", ...style }}>
      {/* the spine, drawn behind the markers */}
      <div
        style={{
          position: "absolute",
          left: width / (n * 2),
          top: marker / 2 - 1,
          width: (width * (n - 1)) / n * spine,
          height: 2,
          background: `linear-gradient(90deg, ${accent}66, ${accent}22)`,
        }}
      />

      <div style={{ display: "flex" }}>
        {stages.map((s, i) => {
          const d = delays?.[i] ?? delay + i * stagger;
          const p = interpolate(frame, [d, d + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const isActive = active === i;
          const dim = isActive ? 1 : 1 - focus * 0.68;
          const color = s.accent ?? accent;
          const filled = done?.includes(i) ?? false;
          const rank = order ? (order[i] ?? "—") : i + 1;

          return (
            <div
              key={s.label}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                opacity: p * dim,
                translate: `0px ${(1 - p) * 16}px`,
              }}
            >
              <div
                style={{
                  width: marker,
                  height: marker,
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.mono,
                  fontSize: size * 0.82,
                  letterSpacing: 0,
                  color: filled || isActive ? C.bg : color,
                  background: filled || isActive ? color : C.bg,
                  border: `2px solid ${color}${isActive || filled ? "" : "88"}`,
                  boxShadow: isActive ? `0 0 26px ${color}88` : "none",
                }}
              >
                {rank}
              </div>

              <div
                style={{
                  marginTop: 16,
                  fontFamily: F.bold,
                  fontSize: size,
                  lineHeight: 1.15,
                  color: isActive ? C.white : C.white,
                  textAlign: "center",
                  maxWidth: width / n - 24,
                  textShadow: isActive ? textGlow(color, 0.7) : "none",
                }}
              >
                {s.label}
              </div>

              {s.sub ? (
                <div
                  style={{
                    marginTop: 8,
                    fontFamily: F.regular,
                    fontSize: size * 0.72,
                    lineHeight: 1.25,
                    color: C.gray,
                    textAlign: "center",
                    maxWidth: width / n - 24,
                  }}
                >
                  {s.sub}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
};
