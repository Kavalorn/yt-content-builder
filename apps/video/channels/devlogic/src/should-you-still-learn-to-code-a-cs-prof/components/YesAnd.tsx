import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The film's two-word answer as one lockup: YES is a closed, solid slot, AND
 * is an open one with a live ellipsis. It returns three times — the reveal in
 * act 1, the turn in act 4 ("here's the and", YES receding) and the ending —
 * so the viewer reads the state of the argument from which half is lit.
 */
export const YesAndMark: React.FC<{
  slotsAt?: number;
  yesAt?: number;
  andAt?: number;
  /** YES becomes solid. */
  lockAt?: number;
  /** AND starts to glow and its ellipsis pulses. */
  openAt?: number;
  dimYesAt?: number;
  /** YES comes back to full strength after `dimYesAt`. */
  wakeYesAt?: number;
  dimAndAt?: number;
  size?: number;
  style?: React.CSSProperties;
}> = ({ slotsAt = 0, yesAt = 0, andAt = 0, lockAt, openAt, dimYesAt, wakeYesAt, dimAndAt, size = 150, style }) => {
  const frame = useCurrentFrame();
  const ramp = (f: number | undefined, d = 14) =>
    f === undefined ? 0 : interpolate(frame, [f, f + d], [0, 1], { ...clamp, easing: EASE });

  const slots = ramp(slotsAt);
  const yes = ramp(yesAt, 12);
  const and = ramp(andAt, 12);
  const lock = ramp(lockAt);
  const open = ramp(openAt, 20);
  const dimYes = ramp(dimYesAt, 18) * (1 - ramp(wakeYesAt, 18));
  const dimAnd = ramp(dimAndAt, 18);

  const box = (w: number): React.CSSProperties => ({
    position: "relative",
    width: w,
    height: size * 1.36,
    borderRadius: size * 0.16,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    opacity: slots,
  });

  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.28, ...style }}>
      <div
        style={{
          ...box(size * 2.9),
          border: `3px ${yes > 0.5 ? "solid" : "dashed"} ${yes > 0.5 ? C.neon : `${C.gray}66`}`,
          background: lock > 0 ? `rgba(21, 242, 214, ${0.95 * lock})` : "transparent",
          boxShadow: lock > 0 ? glow(C.neon, 1.4 * lock) : "none",
          opacity: slots * (1 - dimYes * 0.75),
        }}
      >
        <div
          style={{
            fontFamily: F.display,
            fontSize: size,
            lineHeight: 1,
            color: lock > 0.5 ? C.bgDeep : C.neon,
            textShadow: lock > 0.5 ? "none" : textGlow(C.neon, 0.8),
            opacity: yes,
            translate: `0px ${(1 - yes) * -size * 0.3}px`,
          }}
        >
          YES
        </div>
        <div
          style={{
            position: "absolute",
            right: -size * 0.2,
            top: -size * 0.2,
            width: size * 0.42,
            height: size * 0.42,
            borderRadius: size,
            background: C.bgDeep,
            border: `3px solid ${C.neon}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: lock,
          }}
        >
          <Icon name="check" size={size * 0.26} color={C.neon} strokeWidth={2.5} />
        </div>
      </div>

      <div
        style={{
          ...box(size * 3.5),
          border: `3px ${and > 0.5 ? "solid" : "dashed"} ${and > 0.5 ? C.neon : `${C.gray}66`}`,
          background: `rgba(21, 242, 214, ${0.08 * open})`,
          boxShadow: open > 0 ? glow(C.neon, 0.5 + open) : "none",
          opacity: slots * (1 - dimAnd * 0.75),
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            fontFamily: F.display,
            fontSize: size,
            lineHeight: 1,
            color: C.white,
            textShadow: textGlow(C.neon, 0.4 + open),
            opacity: and,
            translate: `0px ${(1 - and) * -size * 0.3}px`,
          }}
        >
          AND
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                color: C.neon,
                opacity:
                  openAt === undefined || frame < openAt
                    ? 0.35
                    : interpolate(Math.sin((frame - openAt) / 6 - i * 0.9), [-1, 1], [0.25, 1]),
              }}
            >
              .
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
