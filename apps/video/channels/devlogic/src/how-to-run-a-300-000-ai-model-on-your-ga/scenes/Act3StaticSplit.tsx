import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BranchFork } from "../../shared/BranchFork";
import { ChipRow } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { LayerStack } from "../../shared/LayerStack";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { StatCard } from "../../shared/Stat";
import { TileField } from "../../shared/TileField";
import { TopKGate } from "../../shared/TopKGate";
import { Kicker, Sub } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** How the existing tools deal with a model that does not fit: cut it in two
 * before the first token and never touch the cut again. */
export const StaticSplit: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ChipRow delay={t(126.2)} stagger={6} size={28} items={["llama.cpp", "Ollama"]} />

      <div style={{ height: 46 }} />

      <LayerStack
        delay={t(127.4)}
        stagger={7}
        width={1180}
        height={430}
        label="the model, cut once at load"
        highlight={[2, 3]}
        highlightAt={t(132.4)}
        note="pinned until you restart"
        noteAt={t(133.6)}
        layers={[
          { label: "layers 25–32", sub: "system memory", hatched: true },
          { label: "layers 17–24", sub: "system memory", hatched: true },
          { label: "layers 9–16", sub: "VRAM", accent: C.neon },
          { label: "layers 1–8", sub: "VRAM", accent: C.neon },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The plan was written before the prompt existed, and the router does not
 * read it. The lanes here have gaps on purpose — act 5 brings the same chart
 * back with the gaps filled. */
export const RouterIgnores: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(138.1)} to={t(145)}>
        <SplitCompare
          delay={t(138.4)}
          gap={70}
          centerGlyph="≠"
          left={
            <Panel delay={t(138.6)} width={560} accent={C.gray} padding={40}>
              <Kicker delay={0} accent={C.gray}>
                decided at load
              </Kicker>
              <div style={{ height: 18 }} />
              <Sub delay={0} size={34} color={C.white} align="left">
                layers 1–16 live on the card
              </Sub>
            </Panel>
          }
          right={
            <Panel delay={t(141.9)} width={560} accent={C.qwen} padding={40}>
              <Kicker delay={0} accent={C.qwen}>
                decided this millisecond
              </Kicker>
              <div style={{ height: 18 }} />
              <Sub delay={0} size={34} color={C.white} align="left">
                expert 212, layer 27, right now
              </Sub>
            </Panel>
          }
        />
      </Phase>

      <Phase from={t(145.2)} to={t(154.8)}>
        <ScheduleLanes
          delay={t(145.5)}
          stagger={10}
          span={12}
          width={1420}
          laneHeight={92}
          labelWidth={250}
          lanes={[
            {
              label: "GPU",
              sub: "stops in every gap",
              accent: C.neon,
              spans: [
                { from: 0, to: 2, label: "layer" },
                { from: 4, to: 6, label: "layer" },
                { from: 8, to: 10, label: "layer" },
              ],
            },
            {
              label: "CPU",
              sub: "runs what was left behind",
              accent: C.qwen,
              spans: [
                { from: 2, to: 4, label: "missing expert", at: t(149.4) },
                { from: 6, to: 8, label: "missing expert", at: t(150.2) },
                { from: 10, to: 12, label: "missing expert", at: t(151) },
              ],
            },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The smarter version of the same mistake: rank the experts by how often
 * they were used, keep the winners, and freeze that list forever. */
export const LockedHotExperts: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ChipRow delay={t(155.2)} size={28} items={["KTransformers"]} />

      <div style={{ height: 34 }} />

      <TopKGate
        delay={t(159.4)}
        stagger={5}
        k={4}
        columns={2}
        width={1320}
        rowHeight={62}
        input="past traffic"
        inputSub="measured before you arrive"
        label="experts ranked by how often they were used"
        scoreAt={t(159.8)}
        pickAt={t(161.6)}
        note="the list is frozen before your prompt exists"
        noteAt={t(163.6)}
        candidates={[
          { label: "expert 07", score: 0.94 },
          { label: "expert 31", score: 0.88 },
          { label: "expert 112", score: 0.81 },
          { label: "expert 06", score: 0.77 },
          { label: "expert 198", score: 0.52 },
          { label: "expert 240", score: 0.44 },
          { label: "expert 88", score: 0.31 },
          { label: "expert 212", score: 0.19 },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The measurement rig, and the share of the model that fit on it. The field
 * is 32 × 8 — the same 256 experts the grid in act 2 drew. */
export const TheTest: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ChipRow
        delay={t(167.4)}
        stagger={6}
        size={28}
        items={["RTX 5090", "Qwen 3.6"]}
      />

      <div style={{ height: 52 }} />

      <div style={{ width: 1180 }}>
        <TileField
          cols={32}
          rows={8}
          ratio={0.63}
          from={t(173.2)}
          to={t(175)}
          gap={6}
          passColor={C.neon}
          failColor={C.qwen}
        />
      </div>

      <div style={{ height: 44 }} />

      <Reveal delay={t(173.4)} y={18}>
        <StatCard
          value="37%"
          label="of the experts were on the card"
          delay={0}
          size={76}
          align="center"
        />
      </Reveal>
    </AbsoluteFill>
  );
};

/** What that share cost in practice, per engine. */
export const MissRates: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(177)}>
        <Kicker delay={0} accent={C.gray}>
          expert requests that missed the card
        </Kicker>
      </Reveal>

      <div style={{ height: 56 }} />

      <BarCompare
        width={1180}
        barHeight={70}
        max={100}
        delays={[t(177.4), t(182.7)]}
        items={[
          { label: "llama.cpp", value: 62, display: "62%", accent: C.danger },
          { label: "KTransformers", value: 41, display: "41%", accent: C.qwen },
        ]}
      />

      <Phase from={t(187)} to={t(190.9)}>
        <div style={{ position: "absolute", bottom: 92 }}>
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
            <Icon name="lock" size={28} color={C.danger} />
            <span style={{ fontFamily: F.bold, fontSize: 34, color: C.danger }}>
              nothing about either list can move
            </span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Same chart, one more row — which is the whole argument. */
export const UnifiedCache: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(191.3)}>
        <Kicker delay={0}>one pool, evicted on the fly</Kicker>
      </Reveal>

      <div style={{ height: 56 }} />

      <BarCompare
        width={1180}
        barHeight={70}
        max={100}
        delays={[t(191.4), t(191.6), t(196.3)]}
        items={[
          { label: "llama.cpp", value: 62, display: "62%", accent: C.danger },
          { label: "KTransformers", value: 41, display: "41%", accent: C.qwen },
          { label: "FreeToken", value: 16, display: "16%", accent: C.neon },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The choice every other engine makes when a weight is not where it is
 * needed — and the fact that FreeToken declines to make it. */
export const BinaryChoice: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <BranchFork
        delay={t(205.4)}
        width={1520}
        height={470}
        nodeWidth={410}
        trunk={{ label: "expert not on the card", sub: "mid-token", accent: C.gray }}
        branches={[
          { label: "ship the weights over PCIe", sub: "the bus pays", accent: C.neon },
          { label: "hand the work to the CPU", sub: "the clock pays", accent: C.qwen },
        ]}
        active={null}
      />

      <Phase from={t(214.6)} to={t(218.8)}>
        <div style={{ position: "absolute", bottom: 74 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "18px 40px",
              borderRadius: 999,
              border: `1px solid ${C.neon}88`,
              background: `${C.neon}14`,
            }}
          >
            <Icon name="sliders" size={30} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 36, color: C.neon }}>
              not a choice — a ratio
            </span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
