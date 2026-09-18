import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BulletList } from "../../shared/BulletList";
import { ChapterCard } from "../../shared/ChapterCard";
import { ChipRow } from "../../shared/Chip";
import { CodeBlock } from "../../shared/CodeBlock";
import { Icon } from "../../shared/Icons";
import { PrefixCache } from "../../shared/PrefixCache";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker, Sub } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** Who this act is about, and the one habit of theirs that matters. */
export const Agents: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ChipRow
        delay={t(383.3)}
        stagger={8}
        size={30}
        items={["Claude Code", "OpenClaw", "OpenCode"]}
      />

      <div style={{ height: 66 }} />

      <BulletList
        size={38}
        gap={30}
        delays={[t(390), t(392.4), t(394.2)]}
        items={[
          {
            text: "read a whole repository",
            icon: <Icon name="database" size={34} color={C.neon} />,
          },
          {
            text: "run terminal commands",
            icon: <Icon name="bolt" size={34} color={C.neon} />,
          },
          {
            text: "rewrite their own message history",
            icon: <Icon name="repeat" size={34} color={C.qwen} />,
          },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The two edits by name, on the same four lines of history. */
export const EditingHistory: SceneComponent = ({ start }) => {
  const t = rel(start);

  const lines = [
    { text: "system: you are a coding agent" },
    { text: "assistant: <thinking> 4,200 tokens </thinking>" },
    { text: "tool_result: 12,800 tokens of file dump" },
    { text: "assistant: here is the patch" },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(396.7)} to={t(401.6)}>
        <CodeBlock
          delay={t(396.9)}
          markAt={t(398.2)}
          width={1320}
          size={30}
          title="message history"
          lines={lines.map((l, i) =>
            i === 1
              ? { ...l, mark: "bad" as const, note: "OpenClaw deletes it" }
              : l,
          )}
        />
      </Phase>

      <Phase from={t(401.8)} to={t(405.5)}>
        <CodeBlock
          delay={t(401.9)}
          markAt={t(402.6)}
          width={1320}
          size={30}
          title="message history"
          lines={lines.map((l, i) =>
            i === 2
              ? { ...l, mark: "bad" as const, note: "OpenCode summarises it" }
              : l,
          )}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The cost of those edits, in the picture act 5 introduced. */
export const CacheBreaks: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <PrefixCache
        delay={t(405.9)}
        stagger={4}
        width={1480}
        height={320}
        label="cached states"
        segments={[
          { label: "system", size: 0.8 },
          { label: "repo map", size: 1.3 },
          { label: "tool call", size: 0.9 },
          { label: "tool output", size: 1.6 },
          { label: "reasoning", size: 1.2 },
          { label: "reply", size: 0.8 },
        ]}
        editAt={3}
        editFrame={t(407.4)}
        editLabel="summarised in place"
        restore="zero"
        restoreAt={t(411.4)}
        costLabel="the entire conversation, recalculated"
      />
    </AbsoluteFill>
  );
};

/** One number, held long enough to be uncomfortable. */
export const NineFortySix: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(417.4)}>
        <Kicker delay={0} accent={C.gray}>
          KTransformers · time to the first token
        </Kicker>
      </Reveal>

      <div style={{ height: 44 }} />

      <StatCard
        delay={t(421.6)}
        size={168}
        align="center"
        accent={C.danger}
        value={<CountUp to={946} suffix=" s" delay={t(422)} duration={64} />}
        label="on a context that had simply grown"
      />

      <Phase from={t(430)} to={t(433.3)}>
        <div style={{ position: "absolute", bottom: 96 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "18px 42px",
              borderRadius: 999,
              border: `1px solid ${C.danger}88`,
              background: `${C.danger}14`,
            }}
          >
            <Icon name="clock" size={34} color={C.danger} />
            <span style={{ fontFamily: F.mono, fontSize: 40, color: C.danger }}>
              15:46
            </span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The rest of the field, and the wall all three of them hit. */
export const Timeouts: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(433.6)}>
        <Kicker delay={0} accent={C.gray}>
          worst case before the first token
        </Kicker>
      </Reveal>

      <div style={{ height: 56 }} />

      <BarCompare
        width={1180}
        barHeight={66}
        max={946}
        delays={[t(433.7), t(434.4), t(437)]}
        items={[
          { label: "KTransformers", value: 946, display: "946 s", accent: C.danger },
          { label: "llama.cpp", value: 232, display: "232 s", accent: C.danger },
          { label: "Ollama", value: 179, display: "179 s", accent: C.qwen },
        ]}
      />

      <Phase from={t(439.4)} to={t(445.4)}>
        <div style={{ position: "absolute", bottom: 86 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "16px 38px",
              borderRadius: 999,
              border: `1px solid ${C.danger}88`,
              background: `${C.danger}14`,
            }}
          >
            <Icon name="cross" size={30} color={C.danger} />
            <span style={{ fontFamily: F.bold, fontSize: 36, color: C.danger }}>
              past the agent&apos;s timeout — the run dies
            </span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The fix: the identical strip, with the band starting later. */
export const Anchors: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <PrefixCache
        delay={t(446.1)}
        stagger={4}
        width={1480}
        height={320}
        label="anchored at every logical boundary"
        anchorLabel="anchor"
        segments={[
          { label: "system", size: 0.8, anchor: true },
          { label: "repo map", size: 1.3 },
          { label: "tool call", size: 0.9, anchor: true },
          { label: "tool output", size: 1.6 },
          { label: "reasoning", size: 1.2, anchor: true },
          { label: "reply", size: 0.8 },
        ]}
        editAt={3}
        editFrame={t(454.6)}
        editLabel="summarised in place"
        restore="anchor"
        restoreAt={t(456.6)}
        costLabel="only the new suffix"
      />
    </AbsoluteFill>
  );
};

/** Same chart as two scenes ago, one row longer. */
export const FortyFour: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(460.1)}>
        <Kicker delay={0} accent={C.gray}>
          worst case before the first token
        </Kicker>
      </Reveal>

      <div style={{ height: 50 }} />

      <BarCompare
        width={1180}
        barHeight={58}
        max={946}
        delays={[t(460.2), t(460.4), t(460.6), t(465.3)]}
        items={[
          { label: "KTransformers", value: 946, display: "946 s", accent: C.danger },
          { label: "llama.cpp", value: 232, display: "232 s", accent: C.danger },
          { label: "Ollama", value: 179, display: "179 s", accent: C.qwen },
          { label: "FreeToken", value: 44, display: "44 s", accent: C.neon },
        ]}
      />

      <div style={{ height: 46 }} />

      <Reveal delay={t(466.8)} y={16}>
        <Sub delay={0} size={32} color={C.gray}>
          same machine, same test, same growing context
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Third chapter card. */
export const MoneyCard: SceneComponent = () => (
  <ChapterCard
    index="03"
    kicker="Chapter"
    title="What it costs either way"
    subtitle="cloud tokens against a card on your desk"
  />
);
