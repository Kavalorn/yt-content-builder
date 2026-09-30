import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { DailyRuns } from "../../shared/DailyRuns";
import { C, EASE, F, textGlow } from "../../shared/theme";
import type { SceneProps } from "../timeline";

/** End card: the project's name, the run so far, and the date to come back. */
export const Outro: React.FC<SceneProps> = () => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [4, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  const blink = Math.floor(frame / 18) % 2 === 0 ? 1 : 0.35;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 60,
          opacity: e,
          translate: `0px ${interpolate(e, [0, 1], [24, 0])}px`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <div style={{ width: 30, height: 30, borderRadius: 15, background: C.danger, opacity: blink }} />
          <div style={{ fontFamily: F.display, fontSize: 150, color: C.white, lineHeight: 1 }}>
            Live<span style={{ color: C.neon, textShadow: textGlow(C.neon, 1.2) }}>Nerf</span>
          </div>
        </div>
        <DailyRuns
          days={30}
          filled={6}
          fillFrom={6}
          fillTo={20}
          width={1400}
          cellHeight={56}
          numbers={false}
          delay={6}
          stagger={0.4}
          pins={[{ day: 32, label: "Verdict", sub: "≈ Oct 24", color: C.neon, at: 24 }]}
        />
      </div>
    </AbsoluteFill>
  );
};
