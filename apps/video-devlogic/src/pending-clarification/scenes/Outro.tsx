import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Reveal } from "../../shared/Reveal";
import { C, F, glow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. Runs after the narration stops, so it is the only place in the
 * film where the visuals carry the frame alone. The small orb at the bottom
 * is the same marker from scene 1.1 (`TeleportLink`'s `Marker`) — it is the
 * one that landed on the Moon side and never came back, closing the loop
 * without a caption having to say so.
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

      <div style={{ height: 58 }} />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
        }}
      >
        <VoiceOrb accent={C.neon} size={92} delay={off(1.7)} />
        <Reveal delay={off(2.2)} y={10}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 5,
              textTransform: "uppercase",
              color: C.gray,
            }}
          >
            Moon
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
