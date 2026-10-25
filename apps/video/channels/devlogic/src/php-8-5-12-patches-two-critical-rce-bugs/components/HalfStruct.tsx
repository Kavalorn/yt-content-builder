import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

/**
 * An internal structure assembled slot by slot under a memory ceiling that is
 * hit halfway: the finished slots are solid, the rest stay hollow, and later a
 * "valid" stamp lands on the whole thing and corruption spreads out of the
 * hollow slots. The core picture of the OOM-corruption bug, so it lives with
 * the film.
 */
export const HalfStruct: React.FC<{
  buildAt: number;
  stopAt: number;
  stampAt: number;
  corruptAt: number;
}> = ({ buildAt, stopAt, stampAt, corruptAt }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const SLOTS = 10;
  const BUILT = 6; // how many get filled before the ceiling is hit
  const cell = 118;
  const gap = 14;

  // progress of the build 0..BUILT
  const built = interpolate(frame, [buildAt, stopAt], [0, BUILT], { ...clamp, easing: EASE });
  const stamp = interpolate(frame, [stampAt, stampAt + 16], [0, 1], { ...clamp, easing: EASE });
  const corrupt = interpolate(frame, [corruptAt, corruptAt + 24], [0, 1], { ...clamp });

  return (
    <div style={{ position: "relative" }}>
      <div style={{ display: "flex", gap }}>
        {Array.from({ length: SLOTS }).map((_, i) => {
          const isBuilt = i < BUILT;
          const f = interpolate(built, [i, i + 0.8], [0, 1], { ...clamp });
          const solid = isBuilt ? f : 0;
          // hollow slots carry the corruption first, then it bleeds left
          const red = isBuilt
            ? interpolate(corrupt, [0.5, 1], [0, 1], { ...clamp })
            : interpolate(corrupt, [0, 0.6], [0, 1], { ...clamp });
          const borderColor =
            red > 0.2
              ? `rgba(255,107,107,${0.4 + red * 0.6})`
              : solid > 0.5
                ? C.neon
                : C.panel;
          return (
            <div
              key={i}
              style={{
                width: cell,
                height: cell,
                borderRadius: 12,
                border: `${isBuilt ? 1 : 2}px ${isBuilt ? "solid" : "dashed"} ${borderColor}`,
                background: isBuilt
                  ? `rgba(21,242,214,${0.12 * solid})`
                  : `rgba(255,107,107,${0.12 * red})`,
                boxShadow:
                  red > 0.3 ? glow(C.danger, red) : solid > 0.5 ? glow(C.neon, 0.3) : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.mono,
                fontSize: 30,
                color: red > 0.3 ? C.danger : isBuilt ? C.white : C.gray,
              }}
            >
              {isBuilt ? (red > 0.3 ? "??" : "✓") : "·"}
            </div>
          );
        })}
      </div>

      <div
        style={{
          marginTop: 22,
          fontFamily: F.mono,
          fontSize: 18,
          letterSpacing: 1,
          color: C.gray,
          display: "flex",
          gap: 40,
        }}
      >
        <span style={{ color: C.neon }}>{BUILT} built</span>
        <span style={{ color: corrupt > 0.3 ? C.danger : C.gray }}>
          {SLOTS - BUILT} left half-built
        </span>
      </div>

      {/* valid stamp */}
      <div
        style={{
          position: "absolute",
          top: -24,
          right: 20,
          opacity: stamp * (1 - corrupt * 0.4),
          rotate: `${interpolate(stamp, [0, 1], [-18, -10])}deg`,
          scale: `${interpolate(stamp, [0, 1], [1.5, 1])}`,
          border: `4px solid ${corrupt > 0.4 ? C.danger : C.neon}`,
          borderRadius: 12,
          padding: "10px 22px",
          fontFamily: F.bold,
          fontSize: 34,
          letterSpacing: 4,
          color: corrupt > 0.4 ? C.danger : C.neon,
          textShadow: textGlow(corrupt > 0.4 ? C.danger : C.neon, 0.6),
        }}
      >
        VALID
      </div>
    </div>
  );
};
