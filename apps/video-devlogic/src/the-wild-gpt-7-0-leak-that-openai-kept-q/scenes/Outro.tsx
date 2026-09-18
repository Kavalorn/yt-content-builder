import { AbsoluteFill, Img, staticFile } from "remotion";
import { Reveal } from "../../shared/Reveal";
import { C, F, textGlow } from "../../shared/theme";
import { SubscribePill } from "../components/SubscribePill";
import { off, type SceneComponent } from "../timeline";

/**
 * End card. It runs after the narration stops, so it is the only place in the
 * film where the picture carries the frame alone — hence the channel mark at
 * full size instead of the small corner badge `Overlay` keeps on screen.
 */
export const Outro: SceneComponent = () => (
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
          fontSize: 80,
          color: C.white,
          textShadow: textGlow(C.neon, 0.9),
          textAlign: "center",
        }}
      >
        The leak, checked line by line
      </div>
    </Reveal>

    <div style={{ height: 34 }} />

    <SubscribePill delay={off(1.6)} />
  </AbsoluteFill>
);
