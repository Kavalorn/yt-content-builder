import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Waveform } from "../../shared/Waveform";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. It runs after the narration stops, so it is the only place in the
 * film where the picture carries the frame alone — hence the channel mark at
 * full size rather than the small corner badge the `Overlay` keeps on screen.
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
            width: 180,
            height: 180,
            objectFit: "contain",
            filter: `drop-shadow(0 0 34px ${C.neon}66)`,
          }}
        />
      </Reveal>

      <div style={{ height: 38 }} />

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
          Same answers. Less thinking.
        </div>
      </Reveal>

      <div style={{ height: 26 }} />

      <Reveal delay={off(1.5)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "24px 48px",
            borderRadius: 999,
            border: `2px solid ${C.neon}`,
            background: `${C.neon}18`,
            boxShadow: glow(C.neon, 1 + pulse),
          }}
        >
          <Icon name="sparkle" size={34} color={C.neon} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 44,
              color: C.white,
              letterSpacing: 2,
            }}
          >
            Subscribe
          </span>
        </div>
      </Reveal>

      <div style={{ height: 40 }} />

      <Reveal delay={off(2.6)} y={14}>
        <Waveform
          bars={60}
          width={780}
          height={90}
          color={C.teal}
          amplitude={0.7}
          speed={0.8}
          robotic
          seed="ember-outro"
        />
      </Reveal>
    </AbsoluteFill>
  );
};