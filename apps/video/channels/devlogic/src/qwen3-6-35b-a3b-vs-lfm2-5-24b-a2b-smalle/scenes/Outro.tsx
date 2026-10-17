import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, F, glow, textGlow } from "../../shared/theme";
import { LFM, LfmMark, QWEN, QwenMark } from "../components/models";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. Runs after the narration stops, so the channel mark carries the
 * frame at full size, with the film's two corners under the line.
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
          style={{ width: 180, height: 180, objectFit: "contain", filter: `drop-shadow(0 0 34px ${C.neon}66)` }}
        />
      </Reveal>

      <div style={{ height: 40 }} />

      <Reveal delay={off(0.9)} y={22}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 80,
            color: C.white,
            textShadow: textGlow(C.neon, 0.9),
            textAlign: "center",
          }}
        >
          Read the whole table
        </div>
      </Reveal>

      <div style={{ height: 34 }} />

      <Reveal delay={off(1.5)} y={18}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <LfmMark size={64} />
          <span style={{ fontFamily: F.mono, fontSize: 30, color: LFM }}>LFM2.5</span>
          <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>vs</span>
          <span style={{ fontFamily: F.mono, fontSize: 30, color: QWEN }}>Qwen3.6</span>
          <QwenMark size={64} />
        </div>
      </Reveal>

      <div style={{ height: 50 }} />

      <Reveal delay={off(2.2)} y={20}>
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
    </AbsoluteFill>
  );
};
