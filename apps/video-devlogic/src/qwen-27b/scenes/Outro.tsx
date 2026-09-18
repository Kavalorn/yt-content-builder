import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { MemoryStack } from "../../shared/MemoryStack";
import { Reveal } from "../../shared/Reveal";
import { C, F, glow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";
import { CLASS_Q4, MODEL, Q4_GB_LOW } from "../numbers";

/**
 * End card. Runs after the narration stops, so it is the only place in the film
 * where the visuals carry the frame alone — and the music fade lands here.
 *
 * The track at the bottom is the one from act 3 with nothing overflowing it:
 * 14 GB of weights inside a 24 GB ceiling, both colours calm. It closes the
 * argument without a caption, because by this point the viewer reads that track
 * fluently — which is the whole reason it was worth building as a component.
 */
export const Outro: SceneComponent = () => {
  const frame = useCurrentFrame();

  const pulse = interpolate(frame % 60, [0, 30, 60], [0.55, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        gap: 40,
      }}
    >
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

      <Reveal delay={off(0.9)} y={22}>
        <div
          style={{
            padding: "24px 58px",
            borderRadius: 16,
            background: C.neon,
            color: C.bg,
            fontFamily: F.bold,
            fontSize: 52,
            letterSpacing: 3,
            boxShadow: `0 0 ${34 * pulse}px ${C.neon}bb`,
          }}
        >
          SUBSCRIBE
        </div>
      </Reveal>

      <Reveal delay={off(1.6)} y={18}>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 28,
            letterSpacing: 6,
            color: C.gray,
            textShadow: glow(C.neon, 0.3),
          }}
        >
          {MODEL}
        </div>
      </Reveal>

      <div style={{ marginTop: 34 }}>
        <MemoryStack
          segments={[{ label: "4-bit weights", gb: Q4_GB_LOW, accent: C.neon }]}
          capacity={CLASS_Q4}
          capacityLabel={`${CLASS_Q4} GB card`}
          scaleMax={28}
          delay={off(2.4)}
          width={980}
          height={54}
        />
      </div>
    </AbsoluteFill>
  );
};
