import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ChapterCard } from "../../shared/ChapterCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { MatrixFactor } from "../../shared/MatrixFactor";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { SiliconDie } from "../../shared/SiliconDie";
import { StepLadder } from "../../shared/StepLadder";
import { Terminal } from "../../shared/Terminal";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** Act plate. The colour changes here, and stays changed for the whole act. */
export const HonestNow: SceneComponent = () => (
  <ChapterCard
    index="03"
    kicker="part three"
    title="The catch"
    subtitle="what you give up to get all of that"
    accent={C.danger}
  />
);

/** The trade, stated as a trade: one axis maxed, the other spent. */
export const Compromise: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 130 }}
    >
      <Kicker delay={off(0.2)} accent={C.danger}>
        what it costs
      </Kicker>
      <div style={{ height: 66 }} />
      <BarCompare
        items={[
          { label: "speed", value: 100, display: "maxed", accent: C.neon },
          { label: "flexibility", value: 5, display: "gone", accent: C.danger },
        ]}
        max={100}
        delays={[off(1.0), off(2.6)]}
        width={1300}
        barHeight={78}
      />
    </AbsoluteFill>
  );
};

/** The die, locked — and then what happens when you argue with it. */
export const Locked: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill>
      <Phase from={-16} to={off(4.9)} style={{ padding: 110 }}>
        <div style={{ position: "relative" }}>
          <SiliconDie
            label="mask-programmed"
            blocks={[
              { label: "weights", sub: "in metal", span: 3, cells: true },
              { label: "logic", span: 1 },
            ]}
            width={1200}
            height={360}
            accent={C.danger}
            delay={off(0.2)}
            stagger={7}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: interpolate(frame, [off(2.2), off(2.9)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
              filter: `drop-shadow(0 0 34px ${C.danger}aa)`,
            }}
          >
            <Icon name="lock" size={190} color={C.danger} strokeWidth={1.5} />
          </div>
        </div>
      </Phase>

      <Phase from={off(4.8)} to={off(12.0)} style={{ padding: 110 }}>
        <Terminal
          title="hc1-ctl"
          lines={[
            "swap-model --to mistral-7b",
            "# error: these weights are metal, not memory",
          ]}
          accent={C.danger}
          width={1180}
          fontSize={38}
          delay={off(5.2)}
          typeAt={off(5.6)}
          cps={22}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The only update path there is, and it runs through a factory. */
export const NewBatch: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 110 }}
    >
      <Kicker delay={off(0.2)} accent={C.danger}>
        the only update path
      </Kicker>
      <div style={{ height: 64 }} />
      <FlowChain
        nodes={[
          { label: "the model changes", accent: C.danger },
          { label: "new mask set", sub: "redesign" },
          { label: "fab run", sub: "months" },
          { label: "new chips", accent: C.neon },
        ]}
        delays={[off(0.6), off(1.7), off(2.7), off(3.7)]}
        nodeWidth={330}
        accent={C.qwen}
      />
    </AbsoluteFill>
  );
};

/** What is still writable, drawn at its real size relative to what is not. */
export const SramEscape: SceneComponent = () => {
  return (
    <AbsoluteFill>
      <Phase from={-16} to={off(7.1)} style={{ padding: 100 }}>
        <SiliconDie
          label="what the die actually contains"
          blocks={[
            {
              label: "Mask-ROM",
              sub: "frozen weights",
              span: 11,
              cells: true,
              accent: C.neon,
            },
            { label: "SRAM", sub: "context + LoRA", span: 2, accent: C.qwen },
          ]}
          active={1}
          activeAt={off(3.0)}
          note="the entire rewritable surface of the chip"
          noteAt={off(4.4)}
          width={1440}
          height={400}
          delay={off(0.3)}
          stagger={10}
        />
      </Phase>

      <Phase from={off(7.0)} to={off(14.3)} style={{ padding: 100 }}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <MatrixFactor
            big={{
              rows: 11,
              cols: 11,
              label: "base weights",
              sub: "set in stone",
              accent: C.neon,
              frozen: true,
            }}
            factors={[
              { rows: 11, cols: 2, label: "A", accent: C.qwen },
              { rows: 2, cols: 11, label: "B", accent: C.qwen },
            ]}
            op="×"
            cell={26}
            delay={off(7.4)}
            stagger={12}
            accent={C.qwen}
          />
          <div style={{ height: 54 }} />
          <Reveal delay={off(11.2)} y={20}>
            <div
              style={{
                fontFamily: F.regular,
                fontSize: 38,
                color: C.gray,
                textAlign: "center",
              }}
            >
              you can nudge its behaviour — you cannot change its mind
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The bet, and the one precedent that makes it a reasonable bet. */
export const Commoditize: SceneComponent = () => {
  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", padding: 110 }}
    >
      <Kicker delay={off(0.2)}>the precedent</Kicker>
      <div style={{ height: 46 }} />
      <StepLadder
        steps={[
          { label: "MPEG-2", sub: "1995 · decoded in software", accent: C.gray },
          { label: "H.264", sub: "2003 · a block on the die", accent: C.qwen },
          { label: "HEVC", sub: "2013 · in every phone", accent: C.qwen },
          { label: "AV1", sub: "2018 · fixed function, everywhere", accent: C.neon },
        ]}
        delays={[off(1.0), off(1.9), off(2.8), off(3.7)]}
        width={1420}
        height={400}
        accent={C.neon}
      />
      <div style={{ height: 40 }} />
      <Reveal delay={off(5.4)} y={20}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 40,
            color: C.white,
            textShadow: textGlow(C.neon, 0.8),
          }}
        >
          the bet: model architectures freeze the same way codecs did
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
