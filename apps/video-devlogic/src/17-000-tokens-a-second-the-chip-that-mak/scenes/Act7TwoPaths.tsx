import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { SiliconDie } from "../../shared/SiliconDie";
import { SplitCompare } from "../../shared/SplitCompare";
import { TileField } from "../../shared/TileField";
import { Kicker, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

const pathCard = (
  title: string,
  sub: string,
  tags: string[],
  accent: string,
  delay: number,
) => (
  <div style={{ width: 620, textAlign: "center" }}>
    <div
      style={{
        fontFamily: F.bold,
        fontSize: 62,
        lineHeight: 1.1,
        color: accent,
        textShadow: textGlow(accent, 1.1),
      }}
    >
      {title}
    </div>
    <div
      style={{
        marginTop: 18,
        fontFamily: F.regular,
        fontSize: 30,
        color: C.gray,
      }}
    >
      {sub}
    </div>
    <div style={{ height: 34 }} />
    <ChipRow items={tags} delay={delay} stagger={16} accent={accent} size={26} />
  </div>
);

/** The thesis of the whole film, as two columns that both stay. */
export const TwoPaths: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 100 }}
    >
      <Kicker delay={off(0.2)}>AI silicon, from here on</Kicker>
      <div style={{ height: 70 }} />
      <SplitCompare
        delay={off(0.8)}
        gap={80}
        centerGlyph={
          <span style={{ fontFamily: F.bold, fontSize: 52, color: C.gray }}>/</span>
        }
        left={pathCard(
          "Universal trainers",
          "anything, eventually",
          ["flexible", "expensive", "hungry"],
          C.qwen,
          off(3.4),
        )}
        right={pathCard(
          "Hardwired executors",
          "one thing, immediately",
          ["frozen", "cheap", "absurdly fast"],
          C.neon,
          off(5.4),
        )}
      />
    </AbsoluteFill>
  );
};

/** The product they actually want to sell: your model, as a part number. */
export const ModelFoundry: SceneComponent = () => {
  return (
    <AbsoluteFill>
      <Phase from={-16} to={off(4.15)} style={{ padding: 130 }}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Kicker delay={off(0.2)}>the business they want to be in</Kicker>
          <div style={{ height: 56 }} />
          <Title delay={off(0.7)} size={92}>
            Send a model. Get back a chip.
          </Title>
        </div>
      </Phase>

      <Phase from={off(4.05)} to={off(14.2)} style={{ padding: 100 }}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <FlowChain
            nodes={[
              { label: "upload weights", sub: "your final network" },
              { label: "mask generation", sub: "the model becomes metal" },
              { label: "fab run", sub: "60 days", accent: C.qwen },
              { label: "your silicon", sub: "one task, nothing else", accent: C.neon },
            ]}
            delays={[off(4.6), off(6.0), off(7.4), off(9.0)]}
            nodeWidth={330}
            accent={C.neon}
          />
          <div style={{ height: 66 }} />
          <Reveal delay={off(11.2)} y={20}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "16px 38px",
                borderRadius: 999,
                border: `1px solid ${C.neon}66`,
                background: `${C.neon}12`,
                boxShadow: glow(C.neon, 0.4),
              }}
            >
              <Icon name="clock" size={32} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>
                a model release becomes a hardware release
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Not every problem keeps the same chip. Roughly half of them leave. */
export const ClearSignal: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 120 }}
    >
      <Kicker delay={off(0.2)} accent={C.qwen}>
        every AI problem, on the same chip
      </Kicker>
      <div style={{ height: 56 }} />
      <div style={{ width: 1440 }}>
        <TileField
          cols={32}
          rows={7}
          ratio={0.46}
          from={off(2.2)}
          to={off(5.4)}
          failColor={C.neon}
          passColor={C.qwen}
          gap={7}
          seed={23}
        />
      </div>
      <div style={{ height: 58 }} />
      <Reveal delay={off(5.8)} y={20}>
        <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>
          the ones that stopped changing get their own silicon
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The closing image: a die whose entire area is the model. */
export const BakedIn: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 100 }}
    >
      <Kicker delay={off(0.2)}>what ships next</Kicker>
      <div style={{ height: 54 }} />
      <SiliconDie
        blocks={[{ label: "the model", sub: "and nothing else", cells: true }]}
        width={1440}
        height={420}
        delay={off(0.5)}
      />
    </AbsoluteFill>
  );
};

/** The one call to action in the film. */
export const Subscribe: SceneComponent = () => {
  const frame = useCurrentFrame();

  const pulse = interpolate(frame % 60, [0, 30, 60], [0.4, 1, 0.4], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 110 }}
    >
      <Reveal delay={off(0.3)} y={22}>
        <Img
          src={staticFile("brand/ChannelLogo.png")}
          style={{
            width: 150,
            height: 150,
            objectFit: "contain",
            filter: `drop-shadow(0 0 32px ${C.neon}66)`,
          }}
        />
      </Reveal>

      <div style={{ height: 52 }} />

      <div style={{ display: "flex", gap: 40 }}>
        <Reveal delay={off(1.4)} y={22}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "22px 46px",
              borderRadius: 999,
              border: `1px solid ${C.gray}66`,
              background: `${C.panelSoft}`,
            }}
          >
            <Icon name="sparkle" size={34} color={C.gray} />
            <span style={{ fontFamily: F.bold, fontSize: 42, color: C.gray }}>
              Like
            </span>
          </div>
        </Reveal>

        <Reveal delay={off(2.4)} y={22}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "22px 52px",
              borderRadius: 999,
              border: `1px solid ${C.neon}99`,
              background: `${C.neon}18`,
              boxShadow: glow(C.neon, 0.3 + pulse * 0.7),
            }}
          >
            <Icon name="users" size={34} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 42, color: C.neon }}>
              Subscribe
            </span>
          </div>
        </Reveal>
      </div>

      <div style={{ height: 66 }} />

      <Reveal delay={off(7.4)} y={20}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 54,
            color: C.white,
            textShadow: textGlow(C.neon, 0.9),
          }}
        >
          Stay curious.
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
