import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Funnel } from "../../shared/Funnel";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, F, glow, textGlow } from "../../shared/theme";
import { layerBands } from "../components/layers";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. The channel mark at full size, a small funnel still pouring, and
 * the subscribe pill — the one place the visuals carry the frame alone.
 */
export const Outro: SceneComponent = () => {
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.55, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 110 }}>
      <Funnel
        bands={layerBands().map((b) => ({ accent: b.accent }))}
        width={420}
        height={460}
        gutter={0}
        labelWidth={0}
        gap={8}
        showLabels={false}
        focus={3}
        focusAt={off(0.6)}
        flow
        flowAt={0}
        survive={[1, 0.3, 0.1, 0.04]}
        particles={60}
        delay={off(0.1)}
        stagger={4}
      />

      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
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

        <div style={{ height: 40 }} />

        <Reveal delay={off(0.9)} y={22}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 76,
              lineHeight: 1.1,
              color: C.white,
              textShadow: textGlow(C.neon, 0.9),
            }}
          >
            See you at
            <br />
            the narrow end
          </div>
        </Reveal>

        <div style={{ height: 40 }} />

        <Reveal delay={off(1.6)} y={20}>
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
            }}
          >
            <Icon name="bell" size={40} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 50, color: C.neon, letterSpacing: 1 }}>Subscribe</span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
