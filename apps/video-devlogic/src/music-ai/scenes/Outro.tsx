import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Reveal } from "../../shared/Reveal";
import { Mono } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { Mark } from "../Mark";
import { ALL } from "../platforms";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. Runs after the narration stops, so it is the only place in the
 * film where the picture holds the frame alone — and the only place the three
 * accents sit together with nothing being compared. The music fade in
 * `BackgroundMusic` is timed to land here.
 */
export const Outro: SceneComponent = () => {
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.55, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={off(0.2)} y={26}>
        <Img
          src={staticFile("brand/ChannelLogo.png")}
          style={{
            width: 200,
            height: 200,
            objectFit: "contain",
            filter: `drop-shadow(0 0 36px ${C.neon}66)`,
          }}
        />
      </Reveal>

      <div style={{ height: 44 }} />

      <Reveal delay={off(0.9)} y={22}>
        <div
          style={{
            padding: "26px 56px",
            borderRadius: 999,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}88`,
            boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
            fontFamily: F.bold,
            fontSize: 52,
            letterSpacing: 1,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.8),
          }}
        >
          Subscribe
        </div>
      </Reveal>

      <div style={{ height: 62 }} />

      <div style={{ display: "flex", gap: 90 }}>
        {ALL.map((p, i) => (
          <Mark key={p.name} platform={p} delay={off(1.8 + i * 0.4)} size={62} />
        ))}
      </div>

      <div style={{ height: 40 }} />
      <Mono delay={off(3.2)} size={20} color={C.gray} style={{ letterSpacing: 5 }}>
        SUNO · UDIO · MINIMAX — TECHNICAL BREAKDOWN
      </Mono>
    </AbsoluteFill>
  );
};
