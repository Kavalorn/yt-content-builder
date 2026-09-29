import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { ChipRow } from "../../shared/Chip";
import { SplitCompare } from "../../shared/SplitCompare";
import { BulletList } from "../../shared/BulletList";
import { Waveform } from "../../shared/Waveform";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, rel, type SceneComponent } from "../timeline";

/** The industry-level claim that closes the argument. */
export const FundamentalShift: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={48} align="left">
        A fundamental shift in the AI industry.
      </Title>
      <div style={{ height: 44 }} />
      <Reveal delay={at(9.44)}>
        <Sub size={30} color={C.white} align="left">
          As AI becomes a utility — as ubiquitous as electricity — the
          hardware powering it has to <Highlight delay={at(11)}>evolve</Highlight>.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The recap of everything that made the chip work. */
export const RecapArrived: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={46} align="left">
        The era of custom, specialized AI silicon has arrived.
      </Title>
      <div style={{ height: 56 }} />
      <ChipRow
        delay={at(4.76)}
        stagger={10}
        accent={C.neon}
        size={26}
        justify="flex-start"
        items={["Broadcom partnership", "Inference-focused", "AI-accelerated design"]}
      />
    </AbsoluteFill>
  );
};

/** Where the two companies actually stand, side by side. */
export const StillChallenger: SceneComponent = ({ start }) => {
  const at = rel(start);
  const box = (title: string, sub: string, accent: string) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, width: 460 }}>
      <div style={{ fontFamily: F.bold, fontSize: 36, color: accent }}>{title}</div>
      <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, textAlign: "center" }}>{sub}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <SplitCompare
        delay={at(0)}
        centerGlyph="vs"
        left={box("Nvidia", "still dominates training, pushing Vera Rubin", C.gray)}
        right={box("Jalapeño", "a serious challenger, in inference", C.neon)}
      />
      <div style={{ height: 50 }} />
      <Reveal delay={at(9.88)}>
        <Sub size={28} color={C.white} align="left">
          The hardware market is fracturing into specialized niches.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** What this means for the viewer, directly. */
export const GoodNewsUsers: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>For us, the users</Kicker>
      </Reveal>
      <div style={{ height: 40 }} />
      <BulletList
        delay={at(2.66)}
        stagger={14}
        size={32}
        items={[
          "Cheaper API costs",
          "Faster response times",
          "More complex agents, without breaking the bank",
        ]}
      />
    </AbsoluteFill>
  );
};

/** The thesis statement, stated once more before the CTA. */
export const HardwareOwnership: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={at(0)} size={46} align="center">
        Won by those who build the best models —{" "}
        <Highlight delay={at(2)}>and those who own the hardware.</Highlight>
      </Title>
    </AbsoluteFill>
  );
};

/** Mid-video call to action: comments and subscribe. */
export const CtaClose: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.5, 1, 0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Reveal delay={at(0)}>
        <Sub size={34} color={C.white} align="center">
          Will custom silicon dethrone Nvidia, or is the GPU king here to stay?
        </Sub>
      </Reveal>
      <Reveal delay={at(5.53)} style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Icon name="users" size={40} color={C.qwen} />
        <Sub size={30} color={C.qwen} align="center">
          Drop your take in the comments.
        </Sub>
      </Reveal>
      <div style={{ height: 20 }} />
      <Reveal delay={at(11.94)}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "22px 46px",
            borderRadius: 999,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}88`,
            boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
          }}
        >
          <Icon name="check" size={34} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.neon, letterSpacing: 1 }}>
            Like &amp; Subscribe
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** End card. Runs after the narration stops. */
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
          More AI, dismantled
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
          <span style={{ fontFamily: F.bold, fontSize: 52, color: C.neon, letterSpacing: 1 }}>
            Subscribe
          </span>
        </div>
      </Reveal>

      <div style={{ height: 56 }} />

      <Reveal delay={off(2.4)} y={18}>
        <Waveform
          width={760}
          height={70}
          bars={54}
          color={C.neon}
          amplitude={0.45}
          speed={0.9}
          seed="outro"
        />
      </Reveal>
    </AbsoluteFill>
  );
};
