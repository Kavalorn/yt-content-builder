import { AbsoluteFill } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { ChipRow } from "../../shared/Chip";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { Icon } from "../../shared/Icons";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { CountUp, StatCard } from "../../shared/Stat";
import { TopKGate } from "../../shared/TopKGate";
import { UnitGrid } from "../../shared/UnitGrid";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { RouteMosaic } from "../components/RouteMosaic";
import { rel, type SceneComponent } from "../timeline";

/** Same active fraction, smaller pieces — which is the entire fix. */
export const FineGrained: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(261.58)} to={t(267.7)}>
        <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
          <ExpertGrid
            cols={4}
            rows={2}
            mode="moe"
            active={2}
            cell={96}
            gap={14}
            delay={t(262.0)}
            label="8 large experts"
            sub="2 awake"
          />
          <div style={{ fontFamily: F.mono, fontSize: 48, color: C.gray }}>▸</div>
          <ExpertGrid
            cols={8}
            rows={4}
            mode="moe"
            active={8}
            cell={44}
            gap={9}
            delay={t(264.4)}
            stagger={0.5}
            label="32 small experts"
            sub="8 awake · same arithmetic"
          />
        </div>
      </Phase>

      <Phase from={t(267.7)} to={t(274.16)}>
        <TopKGate
          delay={t(268.0)}
          width={1480}
          rowHeight={54}
          columns={2}
          k={4}
          label="DBRX · 16 experts, 4 taken"
          scoreAt={t(268.5)}
          pickAt={t(271.0)}
          candidates={[
            { label: "E1", score: 0.42 },
            { label: "E2", score: 0.81 },
            { label: "E3", score: 0.24 },
            { label: "E4", score: 0.66 },
            { label: "E5", score: 0.35 },
            { label: "E6", score: 0.93 },
            { label: "E7", score: 0.19 },
            { label: "E8", score: 0.58 },
            { label: "E9", score: 0.47 },
            { label: "E10", score: 0.12 },
            { label: "E11", score: 0.73 },
            { label: "E12", score: 0.29 },
            { label: "E13", score: 0.51 },
            { label: "E14", score: 0.08 },
            { label: "E15", score: 0.38 },
            { label: "E16", score: 0.61 },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The jump is not in size and not in cost — it is in how many different
 * circuits the same budget can build. Drawn as the combinations themselves,
 * at one cell each, because the ratio is unreadable as two numbers.
 */
export const Combinatorics: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 90 }}>
        <UnitGrid
          cols={7}
          rows={4}
          cell={14}
          gap={3}
          delay={t(274.8)}
          litOver={20}
          label="28"
          sub="2 of 8 · Mixtral"
          accent={C.gray}
        />
        <UnitGrid
          cols={52}
          rows={35}
          cell={14}
          gap={3}
          delay={t(280.2)}
          litOver={64}
          label="1,820"
          sub="4 of 16 · DBRX"
          unit="one cell = one way to route a token"
          accent={C.neon}
        />
      </div>

      <div style={{ height: 46 }} />

      <Reveal delay={t(285.4)} y={18}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <StatCard value="65×" label="more routes" accent={C.neon} delay={0} />
          <div style={{ fontFamily: F.regular, fontSize: 34, color: C.gray }}>
            at exactly the same cost per token
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The current record for granularity, and the number it produces. */
export const TwoFiftySix: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(291.76)} to={t(303.6)}>
        <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
          <ExpertGrid
            cols={16}
            rows={16}
            mode="moe"
            active={8}
            cell={26}
            gap={5}
            delay={t(292.2)}
            stagger={0.18}
            label="256 experts in one layer"
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
            <Reveal delay={t(292.6)} y={18}>
              <Title delay={0} size={58} align="left">
                DeepSeek-V3
              </Title>
            </Reveal>
            <Reveal delay={t(298.3)} y={18}>
              <StatCard value="8" label="experts per token" accent={C.neon} delay={0} />
            </Reveal>
            <Reveal delay={t(300.4)} y={18}>
              <StatCard value="256" label="to choose from" accent={C.gray} delay={0} />
            </Reveal>
          </div>
        </div>
      </Phase>

      <Phase from={t(303.6)} to={t(308.98)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={t(304.2)}>Ways to wire one layer</Kicker>
          <div style={{ height: 40 }} />
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 78,
              color: C.white,
              textShadow: textGlow(C.neon, 1),
            }}
          >
            <CountUp to={409_000_000_000_000} delay={t(304.5)} duration={54} group />
          </div>
          <div style={{ height: 26 }} />
          <Sub delay={t(307.0)} size={34} color={C.gray}>
            One layer. There are sixty more above it.
          </Sub>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The claim that only exists in time: the circuit is rebuilt per token. */
export const Bespoke: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <RouteMosaic
        delay={t(309.3)}
        startAt={t(309.9)}
        every={24}
        cols={16}
        rows={16}
        active={8}
        cell={26}
        gap={5}
        label="a new circuit for every fragment"
        tokens={[
          "Pho",
          "to",
          "syn",
          "the",
          "sis",
          "turns",
          "light",
          "into",
          "sug",
          "ar",
          ".",
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * The exception to the whole mechanism, drawn as an exception: one lane that
 * never goes through the gate.
 */
export const SharedExpert: SceneComponent = ({ start }) => {
  const t = rel(start);

  const lane = (
    color: string,
    label: string,
    sub: string,
    tag: string,
    delay: number,
  ) => (
    <Reveal delay={delay} duration={14} y={18} style={{ display: "block" }}>
      <div style={{ display: "flex", alignItems: "center", height: 120 }}>
        <div style={{ width: 120, height: 2, background: `${color}66` }} />
        <div
          style={{
            padding: "22px 34px",
            borderRadius: 12,
            border: `1px solid ${color}aa`,
            background: `${color}14`,
            boxShadow: glow(color, 0.4),
            minWidth: 420,
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>
            {label}
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 22,
              color: C.gray,
              marginTop: 8,
            }}
          >
            {sub}
          </div>
        </div>
        <div style={{ width: 120, height: 2, background: `${color}66` }} />
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            color,
            padding: "10px 20px",
            borderRadius: 999,
            border: `1px solid ${color}55`,
          }}
        >
          {tag}
        </div>
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={t(320.8)} size={50}>
        One expert that <Highlight delay={t(326.4)}>never gets voted on</Highlight>
      </Title>

      <div style={{ height: 54 }} />

      <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
        {lane(
          C.neon,
          "shared expert",
          "bypasses the router entirely",
          "every token",
          t(321.6),
        )}
        {lane(C.qwen, "router", "8 of 256, scored per token", "8 / 256", t(322.8))}
      </div>

      <div style={{ height: 52 }} />

      <Reveal delay={t(332.6)} y={18}>
        <ChipRow
          items={["“the”", "commas", "plurals", "spacing", "quotes"]}
          delay={0}
          stagger={4}
          size={28}
          accent={C.neon}
          justify="center"
        />
      </Reveal>
    </AbsoluteFill>
  );
};

/** What the split buys, and the bill that comes with it. */
export const FatalDanger: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(338.2)} to={t(344.1)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={t(338.5)}>What the routed experts are now free to do</Kicker>
          <div style={{ height: 44 }} />
          <ChipRow
            items={[
              "theorem proving",
              "recursion",
              "vector calculus",
              "type systems",
              "chemistry",
            ]}
            delay={t(339.1)}
            stagger={6}
            size={34}
            accent={C.neon}
            justify="center"
            style={{ maxWidth: 1400 }}
          />
        </div>
      </Phase>

      <Phase from={t(344.1)} to={t(350.46)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Icon name="alert" size={72} color={C.danger} />
          <div style={{ height: 30 }} />
          <Title delay={t(344.6)} size={54} accent={C.danger}>
            Hundreds of pieces. Nobody in charge of feeding them.
          </Title>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

export const ActFiveCard: SceneComponent = () => (
  <ChapterCard
    index="05"
    showKicker={false}
    title="Expert collapse"
    subtitle="the failure mode that nearly killed the idea"
    accent={C.danger}
  />
);
