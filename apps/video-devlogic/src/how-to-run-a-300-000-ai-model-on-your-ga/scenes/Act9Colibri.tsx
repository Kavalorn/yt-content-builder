import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BranchFork } from "../../shared/BranchFork";
import { BulletList } from "../../shared/BulletList";
import { ChipRow } from "../../shared/Chip";
import { ClaimCard } from "../../shared/ClaimCard";
import { DeskRig } from "../../shared/DeskRig";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { StatCard } from "../../shared/Stat";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The rival, and the one design decision that makes it different: the weights
 * are not in memory at all. Same rig as acts 1, 2 and 8 — a different part
 * of it is lit. */
export const Colibri: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(653.2)} to={t(658.3)}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Reveal delay={t(653.3)}>
            <Kicker delay={0}>the emerging rival</Kicker>
          </Reveal>

          <div style={{ height: 30 }} />

          <Title delay={t(653.6)} size={132}>
            Colibri
          </Title>

          <div style={{ height: 46 }} />

          <ChipRow
            delay={t(655.6)}
            stagger={7}
            size={30}
            items={["written in C", "open source", "no cluster"]}
          />
        </div>
      </Phase>

      <Phase from={t(658.5)} to={t(665.6)}>
        <DeskRig
          delay={t(658.8)}
          stagger={5}
          width={1300}
          height={380}
          title="Colibri"
          parts={[
            { kind: "gpu", label: "GPU", sub: "optional", dim: true },
            { kind: "cpu", label: "CPU", sub: "does the math" },
            {
              kind: "ram",
              label: "system memory",
              sub: "not the store any more",
              dim: true,
            },
            {
              kind: "ssd",
              label: "NVMe SSD",
              sub: "where the experts sit",
              accent: C.neon,
              fill: 1,
              at: t(660.8),
            },
          ]}
          link={{ label: "PCIe", weight: 0.55, flowAt: t(662.2) }}
          note="weights stream off the drive, expert by expert"
          noteAt={t(663.2)}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** What that buys: the smallest machine in the film running the biggest model
 * in it, and the price of doing it that way. */
export const LaptopNoGpu: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(665.9)} to={t(672.4)}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              gap: 130,
            }}
          >
            <StatCard
              delay={t(666.1)}
              size={120}
              align="center"
              accent={C.neon}
              value="25 GB"
              label="of memory, in a laptop"
            />
            <StatCard
              delay={t(669.9)}
              size={120}
              align="center"
              accent={C.qwen}
              value="750B"
              label="parameters, running on it"
            />
          </div>

          <div style={{ height: 54 }} />

          <Reveal delay={t(670.6)} y={16}>
            <Sub delay={0} size={32} color={C.gray}>
              the weights never all sit in memory at once
            </Sub>
          </Reveal>
        </div>
      </Phase>

      <Phase from={t(672.6)} to={t(675.2)}>
        <DeskRig
          delay={t(672.7)}
          stagger={4}
          width={1200}
          height={320}
          parts={[
            { kind: "gpu", label: "dedicated GPU", sub: "not required", missing: true },
            { kind: "cpu", label: "CPU", sub: "does the math" },
            { kind: "ram", label: "system memory", sub: "25 GB", fill: 0.6 },
            {
              kind: "ssd",
              label: "NVMe SSD",
              sub: "750B of weights",
              accent: C.neon,
              fill: 1,
            },
          ]}
        />
      </Phase>

      <Phase from={t(675.5)} to={t(681.2)}>
        <SplitCompare
          delay={t(675.6)}
          gap={80}
          centerGlyph="but"
          left={
            <Panel delay={t(675.7)} width={520} accent={C.qwen} padding={44}>
              <Icon name="clock" size={48} color={C.qwen} />
              <div style={{ height: 20 }} />
              <Sub delay={0} size={34} color={C.white} align="left">
                slower than caching in memory
              </Sub>
            </Panel>
          }
          right={
            <Panel delay={t(678.8)} width={520} accent={C.neon} padding={44}>
              <Icon name="check" size={48} color={C.neon} />
              <div style={{ height: 20 }} />
              <Sub delay={0} size={34} color={C.white} align="left">
                reading does not wear the drive
              </Sub>
            </Panel>
          }
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The dispute, on the only axis that settles it: what existed when. */
export const PullRequests: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(681.6)}>
        <Kicker delay={0} accent={C.gray}>
          what the forums pointed at
        </Kicker>
      </Reveal>

      <div style={{ height: 52 }} />

      <ScheduleLanes
        delay={t(682)}
        stagger={60}
        span={12}
        width={1560}
        laneHeight={88}
        labelWidth={380}
        ticks={["weeks earlier", "the Berkeley paper"]}
        lanes={[
          {
            label: "llama.cpp #25294",
            sub: "device-side expert cache",
            accent: C.neon,
            spans: [{ from: 0.3, to: 4.4, label: "merged", at: t(687.6) }],
          },
          {
            label: "llama.cpp #24528",
            sub: "hybrid CPU + GPU execution",
            accent: C.teal,
            spans: [{ from: 1.4, to: 5.4, label: "proposed", at: t(694.3) }],
          },
          {
            label: "FreeToken",
            sub: "the paper that named it",
            accent: C.qwen,
            spans: [{ from: 9.6, to: 12, label: "published", at: t(691.7) }],
          },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The accusation itself, kept at the standing it actually has. */
export const Attribution: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ClaimCard
        delay={t(698.4)}
        width={1320}
        size={56}
        source="the accusation, in the forums"
        headline="community work, repackaged as a paper"
        lines={["neither pull request is cited"]}
        status="rumor"
        statusLabel="contested"
        statusAt={t(702.6)}
      />

      <div style={{ height: 56 }} />

      <Reveal delay={t(704.2)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "16px 38px",
            borderRadius: 999,
            border: `1px solid ${C.qwen}88`,
            background: `${C.qwen}14`,
          }}
        >
          <Icon name="chart" size={30} color={C.qwen} />
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.qwen }}>
            independent benchmarks challenged the numbers too
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The one number the community put against the official ones. */
export const FifteenPercent: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(707.7)}>
        <Kicker delay={0} accent={C.gray}>
          in several independent tests · time to finish the same job
        </Kicker>
      </Reveal>

      <div style={{ height: 58 }} />

      <BarCompare
        width={1180}
        barHeight={72}
        max={115}
        delays={[t(708.6), t(711.5)]}
        items={[
          { label: "GPU only", value: 100, display: "baseline", accent: C.neon },
          {
            label: "the hybrid split",
            value: 115,
            display: "15% slower",
            accent: C.danger,
          },
        ]}
      />

      <div style={{ height: 46 }} />

      <Reveal delay={t(713.2)} y={16}>
        <Sub delay={0} size={32} color={C.gray}>
          synchronisation stalls eat the gain
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** What survives the dispute, and the part of it that does not. */
export const Baseline: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(715.5)} to={t(724.7)}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Reveal delay={t(715.6)}>
            <Kicker delay={0} accent={C.gray}>
              what is not in dispute
            </Kicker>
          </Reveal>

          <div style={{ height: 60 }} />

          <BulletList
            size={38}
            gap={32}
            delays={[t(716), t(721.4)]}
            items={[
              {
                text: "scheduling alone stretched consumer hardware past its limits",
                icon: <Icon name="bolt" size={34} color={C.neon} />,
              },
              {
                text: "a new baseline for what one local machine can do",
                icon: <Icon name="target" size={34} color={C.neon} />,
              },
            ]}
          />
        </div>
      </Phase>

      <Phase from={t(724.9)} to={t(733.1)}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Reveal delay={t(725.1)} y={18}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "18px 40px",
                borderRadius: 999,
                border: `1px solid ${C.neon}88`,
                background: `${C.neon}14`,
              }}
            >
              <Icon name="lock" size={32} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.neon }}>
                private intelligence, on hardware you own
              </span>
            </div>
          </Reveal>

          <div style={{ height: 64 }} />

          <SplitCompare
            delay={t(729.1)}
            gap={70}
            centerGlyph="?"
            left={
              <Panel delay={t(729.2)} width={470} accent={C.qwen} padding={40}>
                <Sub delay={0} size={34} color={C.white} align="left">
                  academic breakthrough
                </Sub>
              </Panel>
            }
            right={
              <Panel delay={t(729.6)} width={470} accent={C.teal} padding={40}>
                <Sub delay={0} size={34} color={C.white} align="left">
                  community engineering
                </Sub>
              </Panel>
            }
          />

          <div style={{ height: 44 }} />

          <Reveal delay={t(731.4)} y={16}>
            <Sub delay={0} size={32} color={C.gray}>
              the line between them is still being argued
            </Sub>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The question, left open on purpose — the fork never resolves. */
export const YourCall: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <BranchFork
        delay={t(733.4)}
        width={1520}
        height={440}
        nodeWidth={420}
        trunk={{ label: "your machine", sub: "either way you pay for it", accent: C.gray }}
        branches={[
          { label: "buy the memory", sub: "run frontier models locally", accent: C.neon },
          { label: "keep the subscription", sub: "pay per million tokens", accent: C.qwen },
        ]}
        active={null}
      />

      <div style={{ height: 40 }} />

      <Reveal delay={t(739.3)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "16px 38px",
            borderRadius: 999,
            border: `1px solid ${C.neon}88`,
            background: `${C.neon}14`,
          }}
        >
          <Icon name="users" size={30} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}>
            tell us in the comments
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
