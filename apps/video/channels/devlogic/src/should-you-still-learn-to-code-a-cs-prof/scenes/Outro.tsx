import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, F, glow, textGlow } from "../../shared/theme";
import { YesAndMark } from "../components/YesAnd";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. The only place the visuals carry the frame alone, so the channel
 * mark is full size, with the film's YES / AND lockup underneath as its
 * signature.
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
          style={{ width: 170, height: 170, objectFit: "contain", filter: `drop-shadow(0 0 34px ${C.neon}66)` }}
        />
      </Reveal>
      <div style={{ height: 36 }} />
      <Reveal delay={off(0.9)} y={22}>
        <div style={{ fontFamily: F.bold, fontSize: 76, color: C.white, textShadow: textGlow(C.neon, 0.9), textAlign: "center" }}>
          AI and software, without the hype
        </div>
      </Reveal>
      <div style={{ height: 34 }} />
      <Reveal delay={off(1.6)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "24px 50px",
            borderRadius: 999,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}88`,
            boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
          }}
        >
          <Icon name="check" size={40} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 50, color: C.neon, letterSpacing: 1 }}>Subscribe</span>
        </div>
      </Reveal>
      <div style={{ height: 60 }} />
      <YesAndMark slotsAt={off(2.4)} yesAt={off(2.4)} andAt={off(2.6)} lockAt={off(2.8)} openAt={off(3.0)} size={56} />
    </AbsoluteFill>
  );
};
