import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Waveform } from "../../shared/Waveform";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. Runs after the narration stops (191.87s), so it is the only
 * place in the film where the visuals carry the frame with no voice under
 * them — hence the channel mark at full size rather than the small corner
 * badge `Overlay` keeps on screen. Mirrors `tts-storytelling/scenes/Outro.tsx`.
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
            width: 190,
            height: 190,
            objectFit: "contain",
            filter: `drop-shadow(0 0 34px ${C.neon}66)`,
          }}
        />
      </Reveal>

      <div style={{ height: 44 }} />

      <Reveal delay={off(0.9)} y={22}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 82,
            color: C.white,
            textShadow: textGlow(C.neon, 0.9),
            textAlign: "center",
          }}
        >
          More local AI, dismantled
        </div>
      </Reveal>

      <div style={{ height: 30 }} />

      <Reveal delay={off(1.6)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "26px 52px",
            borderRadius: 999,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}88`,
            boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
          }}
        >
          <Icon name="check" size={40} color={C.neon} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 52,
              color: C.neon,
              letterSpacing: 1,
            }}
          >
            Subscribe
          </span>
        </div>
      </Reveal>

      <div style={{ height: 56 }} />

      <Reveal delay={off(2.4)} y={18}>
        <Waveform
          width={760}
          height={70}
          bars={54}
          color={C.neon}
          amplitude={0.45}
          speed={0.9}
          seed="outro-drift"
        />
      </Reveal>
    </AbsoluteFill>
  );
};
