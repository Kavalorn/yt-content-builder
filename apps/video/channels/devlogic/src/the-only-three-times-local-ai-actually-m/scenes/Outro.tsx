import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, F, glow, textGlow } from "../../shared/theme";
import { ScenarioTracker } from "../components/ScenarioTracker";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. The three opened cards stay as the film's summary, small, under
 * the channel mark and the one action the card asks for.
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
            width: 150,
            height: 150,
            objectFit: "contain",
            filter: `drop-shadow(0 0 34px ${C.neon}66)`,
          }}
        />
      </Reveal>

      <div style={{ height: 30 }} />

      <Reveal delay={off(0.8)} y={22}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 76,
            color: C.white,
            textShadow: textGlow(C.neon, 0.9),
            textAlign: "center",
          }}
        >
          Do the math first
        </div>
      </Reveal>

      <div style={{ height: 40 }} />

      <ScenarioTracker open={3} delay={off(1.3)} stagger={5} cardWidth={360} />

      <div style={{ height: 50 }} />

      <Reveal delay={off(2.2)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "22px 48px",
            borderRadius: 999,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}88`,
            boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
          }}
        >
          <Icon name="bell" size={40} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 48, color: C.neon, letterSpacing: 1 }}>Subscribe</span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
