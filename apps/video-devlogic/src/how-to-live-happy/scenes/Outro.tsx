import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, EASE } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

export const Outro: SceneComponent = () => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, off(1)], [0, 1], {
    easing: EASE,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        background: C.bg,
        opacity: fadeIn,
      }}
    >
      <div
        style={{
          fontSize: 64,
          fontWeight: 700,
          color: C.neon,
          textAlign: "center" as const,
        }}
      >
        Subscribe for more
      </div>
    </AbsoluteFill>
  );
};
