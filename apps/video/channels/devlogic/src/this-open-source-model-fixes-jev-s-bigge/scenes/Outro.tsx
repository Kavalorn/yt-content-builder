import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Tag } from "../components/Stage";
import { M } from "../palette";
import type { SceneProps } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (frame: number, at: number, dur = 12) =>
  interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });

/** End card: the film's split, one name per side of the line. The voice is
 * done, so the words here are labels, not a repeat of the verdict. */
export const Outro: React.FC<SceneProps> = () => {
  const frame = useCurrentFrame();
  const side = (name: string, what: string, color: string, at: number) => {
    const e = ramp(frame, at, 16);
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 16,
          width: 520,
          opacity: e,
          translate: `0px ${(1 - e) * 20}px`,
        }}
      >
        <div style={{ fontFamily: F.display, fontSize: 110, color, textShadow: textGlow(color, 0.8) }}>{name}</div>
        <Tag color={C.gray} size={26}>
          {what}
        </Tag>
      </div>
    );
  };
  const line = ramp(frame, 10, 20);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          {side("Jeeves", "rules & policies", M.jeeves, 4)}
          <div
            style={{
              width: 4,
              height: 180,
              borderRadius: 2,
              background: C.neon,
              boxShadow: glow(C.neon, 0.8),
              opacity: line,
            }}
          />
          {side("Jev", "world knowledge", M.jev, 12)}
        </div>
        <Tag color={C.gray} size={22} style={{ opacity: ramp(frame, 40, 16) }}>
          DevLogic · AI & software development
        </Tag>
      </div>
    </AbsoluteFill>
  );
};
