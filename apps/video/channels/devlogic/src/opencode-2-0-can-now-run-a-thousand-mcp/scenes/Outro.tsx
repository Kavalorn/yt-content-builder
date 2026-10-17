import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. Runs after the narration stops, so the channel mark carries the
 * frame at full size, with the film's own motif — a row of server tiles —
 * underneath instead of a waveform.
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
          Agent tools, under the hood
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
          <span style={{ fontFamily: F.bold, fontSize: 52, color: C.neon, letterSpacing: 1 }}>Subscribe</span>
        </div>
      </Reveal>

      <div style={{ height: 56 }} />

      <div style={{ display: "flex", gap: 10 }}>
        {Array.from({ length: 28 }, (_, i) => {
          const on = interpolate(frame, [off(2.2) + i * 2, off(2.2) + i * 2 + 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div
              key={i}
              style={{
                width: 22,
                height: 22,
                borderRadius: 4,
                border: `1px solid ${C.neon}${on > 0 ? "aa" : "22"}`,
                background: `${C.neon}${on > 0 ? "30" : "08"}`,
                opacity: 0.3 + on * 0.7,
              }}
            />
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
