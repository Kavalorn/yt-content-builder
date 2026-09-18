import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ChapterCard } from "../../shared/ChapterCard";
import { DeskRig } from "../../shared/DeskRig";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon } from "../../shared/Icons";
import { MemoryStack } from "../../shared/MemoryStack";
import { MemoryWall } from "../../shared/MemoryWall";
import { ModelBadge } from "../../shared/ModelBadge";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { TokenStream } from "../../shared/TokenStream";
import { Kicker, Sub } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The old shape: one block, every cell of it awake for every word. Drawn
 * dense on purpose — the next scene is the same grid with the lights off. */
export const DenseWall: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(35.3)}>
        <Kicker delay={0} accent={C.gray}>
          standard dense network
        </Kicker>
      </Reveal>

      <div style={{ height: 48 }} />

      <ExpertGrid
        cols={26}
        rows={8}
        mode="dense"
        cell={34}
        gap={6}
        delay={t(39.2)}
        stagger={0.4}
        label="one token"
        sub="switches on all of it"
      />

      <Phase from={t(44.2)} to={t(48.6)}>
        <div style={{ position: "absolute", bottom: 88 }}>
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
            <Icon name="cross" size={28} color={C.danger} />
            <span style={{ fontFamily: F.bold, fontSize: 34, color: C.danger }}>
              cost per token = the entire model
            </span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Same block, routed. Most of it stays dark, and one specific model is put
 * on the table as the thing the rest of the act measures. */
export const Sparse: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ExpertGrid
        cols={26}
        rows={8}
        mode="moe"
        active={16}
        cell={34}
        gap={6}
        delay={t(49.1)}
        stagger={0.4}
        label="sparse network"
        sub="a router switches on a handful"
      />

      <Phase from={t(53.1)} to={t(57.4)}>
        <div style={{ position: "absolute", bottom: 74 }}>
          <ModelBadge
            name="DeepSeek-V4-Flash"
            sub="mixture of experts"
            delay={0}
            orbSize={72}
            nameSize={46}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The two numbers the whole film hangs on: how many experts a layer holds,
 * and how few of them a token actually wakes. 32 × 8 cells is 256 exactly. */
export const SixOfTwoFiftySix: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <StatCard
        value={<CountUp to={284} delay={t(57.9)} duration={42} suffix="B" />}
        label="parameters in the model"
        delay={t(57.8)}
        size={92}
      />

      <div style={{ height: 56 }} />

      <ExpertGrid
        cols={32}
        rows={8}
        mode="moe"
        active={6}
        cell={30}
        gap={5}
        delay={t(61.9)}
        stagger={0.3}
        label="experts in one layer"
        sub="256 present · 6 selected"
      />
    </AbsoluteFill>
  );
};

/** Compute is the easy half, and the card you already own covers it. */
export const ThirteenActive: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: 90,
        }}
      >
        <BarCompare
          delay={t(68)}
          stagger={16}
          width={780}
          barHeight={56}
          max={284}
          items={[
            { label: "held in the model", value: 284, display: "284B", accent: C.gray },
            { label: "run for one token", value: 13, display: "13B", accent: C.neon },
          ]}
        />

        <GpuBoard
          delay={t(72.6)}
          width={540}
          label="consumer card"
          sub="16 or 24 GB of VRAM"
          tags={["13B active", "no sweat"]}
          mem={8}
          memAccent={C.neon}
          power
        />
      </div>

      <Phase from={t(77.3)} to={t(83.4)}>
        <div style={{ position: "absolute", bottom: 78 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "16px 36px",
              borderRadius: 999,
              border: `1px solid ${C.neon}88`,
              background: `${C.neon}14`,
            }}
          >
            <Icon name="check" size={28} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}>
              the math fits
            </span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** And the other half: everything the token did not use is still required,
 * and at four bits it is still 140 GB. */
export const WhereTheRestLives: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(83.6)} to={t(94.4)}>
        <ExpertGrid
          cols={32}
          rows={8}
          mode="moe"
          active={6}
          cell={30}
          gap={5}
          delay={t(84)}
          stagger={0.2}
          label="271B still required"
          sub="the 250 unlit ones do not go anywhere"
        />
        <div style={{ position: "absolute", bottom: 96 }}>
          <Reveal delay={t(91.1)} y={18}>
            <Sub delay={0} size={36} color={C.qwen}>
              unpredictable, one layer to the next
            </Sub>
          </Reveal>
        </div>
      </Phase>

      <Phase from={t(94.4)} to={t(99.5)}>
        <MemoryStack
          delay={t(94.9)}
          width={1420}
          height={230}
          capacity={24}
          capacityLabel="24 GB card"
          scaleMax={150}
          segments={[
            { label: "weights at 4-bit", gb: 140, display: "140 GB", accent: C.qwen },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** Where the overflow goes, and what it costs to keep dragging it back. */
export const TrafficJam: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(99.7)} to={t(105)}>
        <DeskRig
          delay={t(99.9)}
          stagger={5}
          width={1300}
          height={330}
          parts={[
            { kind: "gpu", label: "GPU", sub: "24 GB", fill: 0.16, fillLabel: "what fits" },
            { kind: "cpu", label: "CPU", sub: "8 cores", dim: true },
            {
              kind: "ram",
              label: "system memory",
              sub: "140 GB of weights",
              accent: C.qwen,
              fill: 1,
            },
          ]}
          link={{ label: "PCIe", weight: 0.45 }}
        />
      </Phase>

      <Phase from={t(105)} to={t(114.4)}>
        <MemoryWall
          delay={t(105.3)}
          width={1500}
          computeLabel="GPU"
          computeSub="13B of math per token"
          memoryLabel="system memory"
          memorySub="271B parked"
          payload="expert weights"
          trafficAt={t(105.9)}
          travel={30}
          moveCost={0.94}
          computeCost={0.16}
          moveLabel="moving weights"
          computeCostLabel="doing the math"
          costsAt={t(110.1)}
          costColor={C.danger}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** What that looks like from the outside: a cursor that barely moves. */
export const Crawl: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TokenStream
        delay={t(114.8)}
        emitAt={t(115.2)}
        emitEvery={26}
        size={40}
        width={1080}
        label="output"
        accent={C.neon}
        tokens={["def", " load", "_model", "(", "path", "):"]}
      />

      <div style={{ height: 50 }} />

      <Reveal delay={t(116.4)} y={16}>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 26,
            letterSpacing: 3,
            color: C.danger,
          }}
        >
          bus busy · accelerator idle
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** First chapter card. The tease sentence gets the title of what it teases. */
export const TrapCard: SceneComponent = () => (
  <ChapterCard
    index="01"
    kicker="Chapter"
    title="Splitting the model by hand"
    subtitle="what today's engines do instead"
  />
);
