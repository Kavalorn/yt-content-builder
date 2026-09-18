import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { STAGES } from "../components/stages";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. It runs after the narration stops, so it is the only place in the
 * film where the picture carries the frame alone — hence the channel mark at
 * full size rather than the small corner badge `Overlay` keeps on screen.
 *
 * The six-stage rail comes back one last time as a thin strip with only the
 * second marker lit, and then sinks under the card. That is act 15's advice
 * restated with no narration to lean on: of the six, exactly one is where you
 * start, and it is not the visible one.
 */
export const Outro: SceneComponent = () => {
  const frame = useCurrentFrame();

  const pulse = interpolate(frame % 60, [0, 30, 60], [0.55, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const strip = interpolate(frame, [off(0.4), off(2.2), off(5.4)], [0, 0.45, 0.1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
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
          Log the run before you pick the tool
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
          <Icon name="check" size={40} color={C.neon} strokeWidth={2} />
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

      <div style={{ height: 70 }} />

      <div style={{ display: "flex", gap: 12, opacity: strip }}>
        {STAGES.map((s, i) => (
          <div
            key={s.label}
            style={{
              width: 190,
              padding: "14px 0",
              borderRadius: 8,
              textAlign: "center",
              border: `1px solid ${i === 1 ? C.neon : C.gray}${i === 1 ? "" : "33"}`,
              background: i === 1 ? `${C.neon}18` : "transparent",
              fontFamily: F.mono,
              fontSize: 19,
              letterSpacing: 2,
              color: i === 1 ? C.neon : C.gray,
            }}
          >
            {s.label}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
