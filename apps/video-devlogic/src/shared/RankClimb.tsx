import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow, textGlow } from "./theme";

export type RankEntry = {
  label: string;
  sub?: string;
  /** Score shown at the right edge. Omit when the source gives none. */
  value?: string;
  accent?: string;
};

/**
 * A leaderboard at the moment one entry overtakes the ones above it.
 *
 * `StepLadder` is milestones of one subject rising in time; `BarCompare`
 * ranks by magnitude and needs a number for every row. An overtake is
 * neither: the claim is an order change, and it is often made without the
 * other entrants' scores at all. So the rank numbers stay fixed in their
 * slots, the rows slide past them in one quick move (`moveAt`), and only the
 * climber has to carry a figure — which arrives as it lands.
 */
export const RankClimb: React.FC<{
  /** Starting order, top first. */
  entries: RankEntry[];
  /** Index (in `entries`) of the row that climbs. */
  mover: number;
  /** Slot it lands in, 0 = top. */
  to?: number;
  moveAt?: number;
  moveDuration?: number;
  /** Frame the climber's figure appears. Defaults to the moment it lands. */
  valueAt?: number;
  title?: string;
  /** Badge on the climbing row, shown once it lands. */
  badge?: string;
  width?: number;
  rowHeight?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  entries,
  mover,
  to = 0,
  moveAt = 0,
  moveDuration = 18,
  valueAt,
  title,
  badge,
  width = 1200,
  rowHeight = 110,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const gap = 18;
  const slot = rowHeight + gap;
  const move = interpolate(frame, [moveAt, moveAt + moveDuration], [0, 1], {
    ...clamp,
    easing: EASE_IO,
  });
  const landed = interpolate(frame, [moveAt + moveDuration - 4, moveAt + moveDuration + 10], [0, 1], clamp);
  const headP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const valueP =
    valueAt === undefined ? landed : interpolate(frame, [valueAt, valueAt + 10], [0, 1], clamp);

  const final = entries.map((_, i) => i).filter((i) => i !== mover);
  final.splice(to, 0, mover);
  const finalSlot = (i: number) => final.indexOf(i);

  return (
    <div style={{ width, ...style }}>
      {title ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: C.gray,
            marginBottom: 28,
            opacity: headP,
          }}
        >
          {title}
        </div>
      ) : null}
      <div style={{ position: "relative", height: entries.length * slot - gap }}>
        {entries.map((_, s) => (
          <div
            key={`rank-${s}`}
            style={{
              position: "absolute",
              left: 0,
              top: s * slot,
              width: 110,
              height: rowHeight,
              display: "flex",
              alignItems: "center",
              fontFamily: F.bold,
              fontSize: 56,
              color: s === to && landed > 0 ? accent : `${C.gray}88`,
              textShadow: s === to ? textGlow(accent, landed) : "none",
              opacity: interpolate(frame, [delay + s * stagger, delay + s * stagger + 12], [0, 1], clamp),
            }}
          >
            #{s + 1}
          </div>
        ))}

        {entries.map((e, i) => {
          const isMover = i === mover;
          const tint = e.accent ?? (isMover ? accent : C.gray);
          const y = interpolate(move, [0, 1], [i * slot, finalSlot(i) * slot]);
          const inAt = delay + i * stagger;
          const inP = interpolate(frame, [inAt, inAt + 12], [0, 1], { ...clamp, easing: EASE });

          return (
            <div
              key={e.label}
              style={{
                position: "absolute",
                left: 130,
                right: 0,
                top: 0,
                height: rowHeight,
                translate: `0 ${y + (1 - inP) * 16}px`,
                opacity: inP,
                zIndex: isMover ? 2 : 1,
                display: "flex",
                alignItems: "center",
                padding: "0 36px",
                borderRadius: 14,
                background: isMover ? `linear-gradient(90deg, ${tint}2a, ${C.panel}cc)` : `${C.panel}99`,
                border: `1px solid ${isMover ? tint : C.panel}`,
                boxShadow: isMover ? glow(tint, 0.5 + landed * 0.7) : "none",
              }}
            >
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 44,
                    color: isMover ? C.white : C.gray,
                    textShadow: isMover ? textGlow(tint, 0.6) : "none",
                  }}
                >
                  {e.label}
                </span>
                {e.sub ? (
                  <span
                    style={{
                      fontFamily: F.mono,
                      fontSize: 20,
                      letterSpacing: 2,
                      color: C.gray,
                      textTransform: "uppercase",
                    }}
                  >
                    {e.sub}
                  </span>
                ) : null}
              </div>
              {isMover && badge ? (
                <span
                  style={{
                    marginRight: 30,
                    padding: "8px 18px",
                    borderRadius: 999,
                    fontFamily: F.mono,
                    fontSize: 20,
                    letterSpacing: 2,
                    color: C.bg,
                    background: tint,
                    opacity: landed,
                  }}
                >
                  {badge}
                </span>
              ) : null}
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 60,
                  color: isMover ? tint : C.gray,
                  textShadow: isMover ? textGlow(tint, 1) : "none",
                  opacity: isMover ? valueP : 1,
                }}
              >
                {e.value ?? ""}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
