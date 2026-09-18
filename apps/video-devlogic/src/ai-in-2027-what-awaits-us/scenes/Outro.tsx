import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { CAL_FROM, CAL_MONTHS, cal } from "../components/calendar";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. It runs after the narration stops, so it is the only place in the
 * film where the picture carries the frame alone — hence the channel mark at
 * full size rather than the small corner badge `Overlay` keeps on screen.
 *
 * The strip comes back one last time, lit only as far as the month the viewer
 * is actually standing in, and dims out under the card. That is the closing
 * argument of act 8 restated without a word of narration to lean on: the
 * calendar was the least important part, so it is the thing that goes dark.
 */
export const Outro: SceneComponent = () => {
  const frame = useCurrentFrame();

  const pulse = interpolate(frame % 60, [0, 30, 60], [0.55, 1, 0.55], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const strip = interpolate(frame, [off(0.4), off(2.2), off(5.4)], [0, 0.5, 0.1], {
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
          Watch the mechanism, not the date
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

      <div style={{ width: 1240, opacity: strip }}>
        <CalendarStrip
          from={CAL_FROM}
          months={CAL_MONTHS}
          delay={off(0.4)}
          height={54}
          filled={cal(2026, 8)}
          years={false}
        />
      </div>
    </AbsoluteFill>
  );
};
