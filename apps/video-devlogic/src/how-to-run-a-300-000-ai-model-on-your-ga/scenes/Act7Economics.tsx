import { AbsoluteFill } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { ChapterCard } from "../../shared/ChapterCard";
import { ChipRow } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon } from "../../shared/Icons";
import { LineChart } from "../../shared/LineChart";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { ServerRack } from "../../shared/ServerRack";
import { SplitCompare } from "../../shared/SplitCompare";
import { StageRail } from "../../shared/StageRail";
import { StatCard } from "../../shared/Stat";
import { UnitGrid } from "../../shared/UnitGrid";
import { Kicker, Sub } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const Bubble: React.FC<{ text: string; mine?: boolean }> = ({ text, mine }) => (
  <div
    style={{
      alignSelf: mine ? "flex-end" : "flex-start",
      maxWidth: 620,
      padding: "18px 26px",
      borderRadius: 18,
      fontFamily: F.regular,
      fontSize: 27,
      lineHeight: 1.35,
      color: mine ? C.white : C.gray,
      background: mine ? `${C.neon}18` : `${C.panel}88`,
      border: `1px solid ${mine ? `${C.neon}55` : `${C.panel}`}`,
    }}
  >
    {text}
  </div>
);

/** The mental model everybody prices against. */
export const ChatbotMath: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <AppWindow delay={t(477.3)} title="chat" width={980} accent={C.gray}>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <Bubble mine text="rename this function and update the callers" />
          <Bubble text="Done — here is the diff." />
          <div
            style={{
              alignSelf: "center",
              marginTop: 10,
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 2,
              color: C.gray,
            }}
          >
            a few hundred tokens per turn
          </div>
        </div>
      </AppWindow>

      <Phase from={t(483.1)} to={t(487.1)}>
        <div style={{ position: "absolute", bottom: 92 }}>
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
              priced for a conversation, not a worker
            </span>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What the worker actually does, and how often. */
export const AgentLoop: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <StageRail
        width={1280}
        size={30}
        active={3}
        activeAt={t(492.4)}
        delays={[t(487.4), t(488.8), t(490.3), t(492)]}
        stages={[
          { label: "inspect files" },
          { label: "generate tests" },
          { label: "read the errors" },
          { label: "check the whole project" },
        ]}
      />

      <div style={{ height: 52 }} />

      <Reveal delay={t(493.2)} y={18}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Icon name="repeat" size={34} color={C.qwen} />
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.qwen }}>
            and again, from the top
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The volume, drawn as units, then what that volume is billed at. */
export const TokenBurn: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(495)} to={t(501)}>
        <UnitGrid
          delay={t(495.2)}
          cols={20}
          rows={3}
          cell={34}
          gap={7}
          unit="one cell = 100,000 tokens"
          label="one developer, one month"
          sub="1M on a quiet month, 6M on a busy one"
          lit={60}
          litOver={72}
          marks={[{ index: 9, label: "1M", color: C.neon, at: t(496.4) }]}
        />
      </Phase>

      <Phase from={t(501.2)} to={t(508)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <Reveal delay={t(501.4)}>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 40,
                letterSpacing: 1,
                color: C.gray,
              }}
            >
              $3.50 per million tokens, blended
            </div>
          </Reveal>

          <div style={{ height: 52 }} />

          <StatCard
            delay={t(504.2)}
            size={130}
            align="center"
            accent={C.qwen}
            value="$20–30"
            label="a month, one developer"
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The same bill, scaled up twice. */
export const TeamBill: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: 120,
        }}
      >
        <StatCard
          delay={t(508.3)}
          size={104}
          align="center"
          accent={C.qwen}
          value="$20–30"
          label="one developer · month"
        />
        <StatCard
          delay={t(512)}
          size={104}
          align="center"
          accent={C.danger}
          value="$20,000+"
          label="a small team · year"
        />
      </div>

      <div style={{ height: 56 }} />

      <Reveal delay={t(508.6)} y={16}>
        <Sub delay={0} size={32} color={C.gray}>
          power users clear hundreds a month on their own
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The other side of the trade: one payment, then a crossing. */
export const Breakeven: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={t(517.4)} to={t(525.6)}>
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: 90,
          }}
        >
          <GpuBoard
            delay={t(521.5)}
            width={560}
            label="RTX 4090"
            sub="bought once"
            tags={["≈ $1,500"]}
            mem={8}
            power
          />
          <StatCard
            delay={t(518)}
            size={92}
            align="center"
            value="one payment"
            label="instead of a monthly one"
          />
        </div>
      </Phase>

      <Phase from={t(525.8)} to={t(537.6)}>
        <div
          style={{ display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <Kicker delay={t(526)} accent={C.gray}>
            total spent, in dollars
          </Kicker>

          <div style={{ height: 30 }} />

          <LineChart
            delay={t(526.4)}
            drawDuration={78}
            width={1180}
            height={420}
            max={2400}
            xLabels={["0", "3", "6", "9", "12", "15", "18"]}
            series={[
              {
                label: "cloud API, month after month",
                color: C.danger,
                values: [0, 360, 720, 1080, 1440, 1800, 2160],
              },
              {
                label: "one card and fast memory",
                color: C.neon,
                values: [1700, 1700, 1700, 1700, 1700, 1700, 1700],
              },
            ]}
          />

          <div style={{ height: 24 }} />

          <Reveal delay={t(533)} y={16}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="bolt" size={32} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}>
                after the crossing, you are paying for electricity
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The part of the argument that is not about money at all. */
export const Privacy: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SplitCompare
        delay={t(538)}
        gap={80}
        centerGlyph="→"
        left={
          <Panel delay={t(538.2)} width={520} accent={C.danger} padding={44}>
            <Icon name="globe" size={48} color={C.danger} />
            <div style={{ height: 20 }} />
            <Sub delay={0} size={34} color={C.white} align="left">
              source code leaves the building
            </Sub>
          </Panel>
        }
        right={
          <Panel delay={t(549.2)} width={520} accent={C.neon} padding={44}>
            <Icon name="lock" size={48} color={C.neon} />
            <div style={{ height: 20 }} />
            <Sub delay={0} size={34} color={C.white} align="left">
              air-gapped, on your own metal
            </Sub>
          </Panel>
        }
      />

      <div style={{ height: 66 }} />

      <ChipRow
        delay={t(542.4)}
        stagger={8}
        size={28}
        accent={C.danger}
        items={["defense", "healthcare", "legal compliance"]}
      />
    </AbsoluteFill>
  );
};

/** The bookend of the cold open: the rack, and what replaces it. */
export const OnYourDesk: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SplitCompare
        delay={t(554)}
        gap={90}
        centerGlyph="→"
        left={
          <ServerRack
            delay={t(554.2)}
            stagger={4}
            width={330}
            height={420}
            accent={C.gray}
            title="multi-card cluster"
            units={[
              { label: "GPU node", u: 2, accent: C.gray },
              { label: "GPU node", u: 2, accent: C.gray },
              { label: "GPU node", u: 2, accent: C.gray },
            ]}
          />
        }
        right={
          <FeatureCard
            delay={t(559.4)}
            width={430}
            height={300}
            active
            accent={C.neon}
            icon={<Icon name="gpu" size={44} color={C.neon} />}
            title="one desktop"
            value="1 card"
            sub="nothing rented, nothing shared"
          />
        }
      />
    </AbsoluteFill>
  );
};

/** Fourth chapter card. */
export const CatchCard: SceneComponent = () => (
  <ChapterCard
    index="04"
    kicker="Chapter"
    title="The catch"
    subtitle="what the headline leaves out"
  />
);
