import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Reveal } from "../../shared/Reveal";
import { Waveform } from "../../shared/Waveform";
import { C, F, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** End card. Runs after the narration stops. */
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
            fontSize: 78,
            color: C.white,
            textShadow: textGlow(C.neon, 0.9),
            textAlign: "center",
          }}
        >
          The 1-bit future starts now
        </div>
      </Reveal>

      <div style={{ height: 56 }} />

      <Reveal delay={off(1.7)} y={18} style={{ opacity: 0.4 + pulse * 0.6 }}>
        <Waveform
          width={760}
          height={70}
          bars={54}
          color={C.neon}
          amplitude={0.45}
          speed={0.9}
          seed="outro"
        />
      </Reveal>
    </AbsoluteFill>
  );
};
