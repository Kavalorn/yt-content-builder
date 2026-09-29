import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { PrefixCache } from "../../shared/PrefixCache";
import { Reveal } from "../../shared/Reveal";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The same 256 experts as act 2, and the one moment when all of them are
 * awake at once. The cut between the two grids is the whole statement. */
export const Prefill: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(301.7)} to={t(305.5)}>
        <ExpertGrid
          cols={32}
          rows={8}
          mode="moe"
          active={6}
          cell={30}
          gap={5}
          delay={t(301.9)}
          stagger={0.2}
          label="one token at a time"
          sub="six experts per layer"
        />
      </Phase>

      <Phase from={t(305.7)} to={t(316.3)}>
        <ExpertGrid
          cols={32}
          rows={8}
          mode="dense"
          cell={30}
          gap={5}
          delay={t(306)}
          stagger={0.25}
          label="thousands of tokens at once"
          sub="almost every expert, in every layer"
        />
        <div style={{ position: "absolute", bottom: 92 }}>
          <Reveal delay={t(312.4)} y={18}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "16px 36px",
                borderRadius: 999,
                border: `1px solid ${C.danger}77`,
                background: `${C.danger}14`,
              }}
            >
              <Icon name="alert" size={28} color={C.danger} />
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.danger }}>
                for a few seconds it is a dense model again
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What that costs on three different links, before a single token comes out. */
export const TransferTime: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(316.7)}>
        <Kicker delay={0} accent={C.gray}>
          140 GB across the bus, before the first token
        </Kicker>
      </Reveal>

      <div style={{ height: 60 }} />

      <BarCompare
        width={1180}
        barHeight={70}
        max={11}
        delays={[t(322.4), t(327), t(330.4)]}
        items={[
          { label: "PCIe 5.0", value: 2, display: "2 s", accent: C.neon },
          { label: "PCIe 4.0", value: 5, display: "5 s", accent: C.qwen },
          { label: "laptop, ×8", value: 10.5, display: "10 s+", accent: C.danger },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The same lane chart act 3 left full of holes, first with the holes at their
 * worst and then with the loader running inside them. */
export const DoubleBuffer: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(335.4)} to={t(340.2)}>
        <ScheduleLanes
          delay={t(335.6)}
          stagger={8}
          span={12}
          width={1420}
          laneHeight={92}
          labelWidth={250}
          lanes={[
            {
              label: "PCIe",
              sub: "one long transfer",
              accent: C.qwen,
              spans: [{ from: 0, to: 12, label: "140 GB of weights" }],
            },
            {
              label: "GPU",
              sub: "nothing to do yet",
              accent: C.gray,
              spans: [{ from: 0, to: 12, label: "idle", ghost: true }],
            },
          ]}
        />
      </Phase>

      <Phase from={t(340.6)} to={t(355.2)}>
        <ScheduleLanes
          delay={t(344.4)}
          stagger={8}
          span={12}
          width={1420}
          laneHeight={92}
          labelWidth={250}
          overlap={{ from: 3, to: 6, label: "both, always", at: t(350.4) }}
          lanes={[
            {
              label: "buffer A",
              sub: "computed now",
              accent: C.neon,
              spans: [
                { from: 0, to: 3, label: "layer 1" },
                { from: 6, to: 9, label: "layer 3" },
              ],
            },
            {
              label: "buffer B",
              sub: "filling now",
              accent: C.teal,
              spans: [
                { from: 3, to: 6, label: "layer 2" },
                { from: 9, to: 12, label: "layer 4" },
              ],
            },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** Why the loader is allowed to run ahead at all. */
export const HiddenTransfer: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <FlowChain
        delay={t(355.7)}
        stagger={20}
        nodeWidth={380}
        nodes={[
          { label: "every expert is needed", sub: "no exceptions during prefill" },
          { label: "nothing left to predict", sub: "no routing to wait for" },
          { label: "the loader runs ahead", sub: "a whole layer early", accent: C.neon },
        ]}
      />

      <Phase from={t(361.2)} to={t(364)}>
        <div style={{ position: "absolute", bottom: 130 }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 40,
              color: C.neon,
              textShadow: textGlow(C.neon, 0.7),
            }}
          >
            paid for with time you were spending anyway
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What switching it off costs, measured. */
export const TwentySixPercent: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <StatCard
        delay={t(364.6)}
        size={150}
        align="center"
        accent={C.danger}
        value={
          <CountUp to={26} prefix="−" suffix="%" delay={t(365)} duration={40} />
        }
        label="throughput, with double buffering turned off"
      />
    </AbsoluteFill>
  );
};

/** First sight of the picture act 6 is built on: a prompt as cached blocks,
 * and an edit that costs all of them. */
export const ResetTease: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <PrefixCache
        delay={t(371.2)}
        stagger={5}
        width={1480}
        height={320}
        label="the prompt, as the engine cached it"
        segments={[
          { label: "system", size: 0.8 },
          { label: "repo map", size: 1.3 },
          { label: "tool call", size: 0.9 },
          { label: "tool output", size: 1.6 },
          { label: "reasoning", size: 1.2 },
          { label: "reply", size: 0.8 },
        ]}
        editAt={3}
        editFrame={t(373.4)}
        editLabel="agent rewrites it"
        restore="zero"
        restoreAt={t(378)}
        costLabel="recomputed from the very first token"
      />
    </AbsoluteFill>
  );
};
