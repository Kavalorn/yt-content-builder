import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, F, glow, textGlow } from "../../shared/theme";
import { FEATURES } from "../components/FeatureLog";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. The seven that made it in stay as the film's summary, with the
 * one that got its own home beside them in its own colour, under the channel
 * mark and the one action the card asks for.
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
            width: 140,
            height: 140,
            objectFit: "contain",
            filter: `drop-shadow(0 0 34px ${C.neon}66)`,
          }}
        />
      </Reveal>

      <div style={{ height: 26 }} />

      <Reveal delay={off(0.7)} y={22}>
        <div style={{ fontFamily: F.bold, fontSize: 76, color: C.white, textShadow: textGlow(C.neon, 0.9), textAlign: "center" }}>
          Pi 1.0 · what made the cut
        </div>
      </Reveal>

      <div style={{ height: 40 }} />

      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 16, width: 1500 }}>
        {FEATURES.map((f, i) => (
          <Reveal key={f.label} delay={off(1.1) + i * 3} y={14}>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 22px",
                borderRadius: 999,
                border: `1px solid ${C.neon}88`,
                background: `${C.neon}10`,
                fontFamily: F.bold,
                fontSize: 28,
                color: C.white,
              }}
            >
              <Icon name={f.icon} size={28} color={C.neon} />
              {f.short}
            </span>
          </Reveal>
        ))}
        <Reveal delay={off(1.1) + FEATURES.length * 3 + 4} y={14}>
          <span
            style={{
              padding: "10px 22px",
              borderRadius: 999,
              border: `1px dashed ${C.minimax}`,
              background: `${C.minimax}14`,
              fontFamily: F.bold,
              fontSize: 28,
              color: C.white,
            }}
          >
            + Pi Durable
          </span>
        </Reveal>
      </div>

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
