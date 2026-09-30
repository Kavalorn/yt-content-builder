import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. Runs after the narration stops, so the channel mark carries the
 * frame at full size. The dashed neon rail under the title is the film's
 * firewall line — the last thing the closing scene was about.
 */
export const Outro: SceneComponent = () => {
  const frame = useCurrentFrame();

  const pulse = interpolate(frame % 60, [0, 30, 60], [0.55, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rail = interpolate(frame, [off(1.0), off(1.8)], [0, 1], {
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
          Keep watching the walls
        </div>
      </Reveal>

      <div
        style={{
          marginTop: 26,
          width: 760,
          height: 4,
          scale: `${rail} 1`,
          background: `repeating-linear-gradient(90deg, ${C.neon} 0 18px, transparent 18px 30px)`,
          filter: `drop-shadow(0 0 8px ${C.neon})`,
        }}
      />

      <div style={{ height: 44 }} />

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
          <Icon name="bell" size={40} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 52, color: C.neon, letterSpacing: 1 }}>Subscribe</span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
