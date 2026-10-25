import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

/**
 * The memory_limit ceiling: a gauge that fills until it meets a hard line,
 * at which point PHP stops the request with a fatal error. Specific to this
 * film's "hit the ceiling at the wrong moment" beat.
 */
export const MemCeiling: React.FC<{
  riseAt: number;
  hitAt: number;
  fatalLabel?: string;
}> = ({ riseAt, hitAt, fatalLabel = "Fatal error" }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const H = 440;
  const W = 220;
  const ceilingY = 70; // px from top where memory_limit sits
  const fill = interpolate(frame, [riseAt, hitAt], [0, 1], { ...clamp, easing: EASE });
  const fillH = fill * (H - ceilingY);
  const hit = interpolate(frame, [hitAt, hitAt + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
      <div
        style={{
          position: "relative",
          width: W,
          height: H,
          borderRadius: 16,
          border: `1px solid ${C.panel}`,
          background: C.panelSoft,
          overflow: "hidden",
        }}
      >
        {/* rising memory */}
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            width: W,
            height: fillH,
            background: `linear-gradient(0deg, ${C.neon}44, ${C.neon}22)`,
            borderTop: `2px solid ${C.neon}`,
          }}
        />
        {/* ceiling line */}
        <div
          style={{
            position: "absolute",
            top: ceilingY,
            left: 0,
            width: W,
            height: 3,
            background: hit > 0 ? C.danger : C.gray,
            boxShadow: hit > 0 ? glow(C.danger, hit) : "none",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: ceilingY - 30,
            left: 0,
            width: W,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 17,
            letterSpacing: 1,
            color: hit > 0 ? C.danger : C.gray,
          }}
        >
          memory_limit
        </div>
      </div>

      <div style={{ opacity: hit, translate: `${interpolate(hit, [0, 1], [-18, 0])}px 0px` }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 44,
            color: C.danger,
            textShadow: textGlow(C.danger, hit),
          }}
        >
          {fatalLabel}
        </div>
        <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, marginTop: 10 }}>
          Request stopped — normal
        </div>
      </div>
    </div>
  );
};
