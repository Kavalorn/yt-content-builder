import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. It runs after the narration stops, so it is the only place in the
 * film where the picture carries the frame alone — hence the channel mark at
 * full size rather than the small corner badge `Overlay` keeps on screen.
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

      <div style={{ height: 40 }} />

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
          More AI, taken apart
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
          <Icon name="check" size={38} color={C.neon} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 48,
              color: C.neon,
              letterSpacing: 1,
            }}
          >
            Subscribe
          </span>
        </div>
      </Reveal>

      <div style={{ height: 52 }} />

      <Reveal delay={off(2.4)} y={18}>
        <ExpertGrid
          cols={26}
          rows={3}
          mode="moe"
          active={9}
          cell={20}
          gap={5}
          delay={0}
          stagger={0.3}
        />
      </Reveal>
    </AbsoluteFill>
  );
};
