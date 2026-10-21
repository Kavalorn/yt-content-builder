import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "../../shared/theme";

/**
 * The film's question as one object: `next_token()` struck through, then a
 * question mark. Act 6 brings it back and pulls the strike out again
 * (`unstrikeAt`) — the verdict withdrawn rather than announced.
 */
export const DeadQuestion: React.FC<{
  enterAt: number;
  strikeAt: number;
  markAt: number;
  unstrikeAt?: number;
  size?: number;
}> = ({ enterAt, strikeAt, markAt, unstrikeAt, size = 128 }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [enterAt, enterAt + 14], [0, 1], { ...clamp, easing: EASE });
  const strike = interpolate(frame, [strikeAt, strikeAt + 12], [0, 1], { ...clamp, easing: EASE });
  const unstrike = unstrikeAt === undefined ? 0 : interpolate(frame, [unstrikeAt, unstrikeAt + 16], [0, 1], { ...clamp, easing: EASE });
  const mark = interpolate(frame, [markAt, markAt + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.3, opacity: enter, translate: `0px ${(1 - enter) * 20}px` }}>
      <div style={{ position: "relative", fontFamily: F.mono, fontSize: size, color: unstrike > 0.5 ? C.white : C.gray, whiteSpace: "nowrap" }}>
        next_token()
        <div
          style={{
            position: "absolute",
            left: -size * 0.1,
            right: -size * 0.1,
            top: "52%",
            height: size * 0.08,
            borderRadius: size * 0.04,
            background: C.danger,
            boxShadow: `0 0 24px ${C.danger}88`,
            scale: `${strike * (1 - unstrike)} 1`,
            transformOrigin: unstrike > 0 ? "right center" : "left center",
          }}
        />
      </div>
      <div
        style={{
          fontFamily: F.display,
          fontSize: size * 1.5,
          lineHeight: 1,
          color: C.neon,
          textShadow: textGlow(C.neon, 1.2),
          opacity: mark,
          translate: `0px ${(1 - mark) * 24}px`,
        }}
      >
        ?
      </div>
    </div>
  );
};
