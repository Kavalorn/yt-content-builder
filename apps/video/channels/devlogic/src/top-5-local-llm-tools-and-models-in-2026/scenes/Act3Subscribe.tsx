import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";
import { Sub, Title } from "../../shared/Type";
import { off, type SceneComponent } from "../timeline";

/**
 * "If tools like this are useful to you, subscribe, there is more coming
 * every week." (36 – 40.48s) — the one on-screen CTA the whole film carries
 * (CLAUDE.md rule 14).
 */
export const Subscribe: SceneComponent = () => {
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 50, [0, 25, 50], [0.55, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <Title delay={off(0.4)} size={68}>
        More tools like this,
      </Title>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          padding: "24px 48px",
          borderRadius: 999,
          background: `${C.neon}18`,
          border: `1px solid ${C.neon}88`,
          boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
          opacity: interpolate(frame, [off(1.2), off(1.9)], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <Icon name="check" size={38} color={C.neon} />
        <span style={{ fontFamily: F.bold, fontSize: 44, color: C.neon }}>
          Subscribe
        </span>
      </div>

      <Sub delay={off(2.6)} size={26}>
        every week
      </Sub>
    </AbsoluteFill>
  );
};
