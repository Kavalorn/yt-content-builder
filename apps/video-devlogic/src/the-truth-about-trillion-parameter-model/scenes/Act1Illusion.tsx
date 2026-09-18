import { AbsoluteFill } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { BranchFork } from "../../shared/BranchFork";
import { ChapterCard } from "../../shared/ChapterCard";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { Icon } from "../../shared/Icons";
import { LimitCurve } from "../../shared/LimitCurve";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { CountUp, StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { MonolithBreak } from "../components/MonolithBreak";
import { rel, type SceneComponent } from "../timeline";

/**
 * Cold open. The headline number, counted out so it takes real time to
 * arrive, and then the one line that reframes it. Nothing else is on screen:
 * the first eight seconds have one job.
 */
export const Illusion: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(0.5)}>
        <Kicker delay={0} accent={C.gray}>
          On the spec sheet
        </Kicker>
      </Reveal>

      <div style={{ height: 34 }} />

      <div
        style={{
          fontFamily: F.mono,
          fontSize: 104,
          color: C.white,
          letterSpacing: -2,
          textShadow: textGlow(C.neon, 1),
        }}
      >
        <CountUp to={1_000_000_000_000} delay={t(0.8)} duration={68} group />
      </div>

      <div style={{ height: 18 }} />

      <Reveal delay={t(3.4)}>
        <div style={{ fontFamily: F.regular, fontSize: 46, color: C.gray }}>
          parameters
        </div>
      </Reveal>

      <div style={{ height: 70 }} />

      <Reveal delay={t(5.1)} y={22}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "18px 40px",
            borderRadius: 999,
            border: `1px solid ${C.qwen}88`,
            background: `${C.qwen}14`,
          }}
        >
          <Icon name="alert" size={34} color={C.qwen} />
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.qwen }}>
            sold, not switched on
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The picture the marketing implies: one block, every cell of it awake. It is
 * drawn dense on purpose, because act 1 ends by taking the same block apart.
 */
export const Monolith: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(8.6)}>
        <Title delay={0} size={58}>
          One brain. <Highlight delay={t(11.8)}>Always on.</Highlight>
        </Title>
      </Reveal>

      <div style={{ height: 56 }} />

      <ExpertGrid
        cols={22}
        rows={9}
        mode="dense"
        cell={38}
        gap={7}
        delay={t(9.4)}
        stagger={0.5}
        label="every parameter awake for every word"
      />

      <div style={{ height: 52 }} />

      <Phase from={t(15.74)} to={t(19.48)}>
        <div style={{ position: "absolute", bottom: 74 }}>
          <Sub delay={0} size={40} color={C.qwen}>
            Inside the data center, this is not what runs.
          </Sub>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What the dense picture would actually cost, against a wall nobody argues
 * with: the electricity supply. */
export const GridFails: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <LimitCurve
        delay={t(19.8)}
        drawDuration={52}
        ceiling={0.58}
        ceilingLabel="what the grid can deliver"
        xLabel="model size"
        yLabel="power drawn per token"
        width={1180}
        height={520}
        paths={[
          { label: "every neuron, every word", color: C.danger, delay: 4 },
          { label: "what actually ships", color: C.neon, capped: true, delay: 40 },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The number the whole film hangs on, drawn before it is said as a figure:
 * a block where almost nothing is lit. */
export const Asleep: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill
      style={{ justifyContent: "center", alignItems: "center", gap: 54 }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
        <ExpertGrid
          cols={16}
          rows={9}
          mode="moe"
          active={7}
          cell={36}
          gap={7}
          delay={t(26.3)}
          stagger={0.4}
          label="awake for this word"
          sub="the rest draws nothing"
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
          <StatCard
            value={<CountUp to={95} delay={t(27.6)} duration={34} suffix="%" />}
            label="asleep at any second"
            accent={C.neon}
            delay={t(27.4)}
          />
          <Reveal delay={t(33.4)} y={18}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 38,
                color: C.qwen,
                textShadow: textGlow(C.qwen, 0.5),
              }}
            >
              by design
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The fork the industry actually stood in front of. */
export const Necessity: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <BranchFork
        delay={t(36.8)}
        width={1520}
        height={480}
        nodeWidth={420}
        trunk={{
          label: "Keep scaling the dense network",
          sub: "one model, all of it, always",
        }}
        active={1}
        activeAt={t(42.6)}
        branches={[
          {
            label: "Pay for every parameter",
            sub: "on every token, forever",
            accent: C.danger,
          },
          {
            label: "Rebuild the architecture",
            sub: "quietly, from scratch",
            accent: C.neon,
          },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The substitution, with the material held constant: the same squares, no
 * longer one thing. */
export const Swarm: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <MonolithBreak
        delay={t(47.6)}
        at={t(52.3)}
        breakDuration={34}
        side={8}
        piece={44}
        beforeLabel="one network"
        afterLabel="a swarm of specialists"
      />
      <Phase from={t(57.4)} to={t(61.42)}>
        <div style={{ position: "absolute", bottom: 74 }}>
          <Sub delay={0} size={38} color={C.gray}>
            Same silicon. Same weights. A different rule for who wakes up.
          </Sub>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What the product surface never tells you, put on the product surface. */
export const HiveMind: SceneComponent = ({ start }) => {
  const t = rel(start);

  const rows = [
    { k: "weights loaded", v: "671B", tone: C.gray, at: 63.8 },
    { k: "used for this reply", v: "37B", tone: C.neon, at: 66.4 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <AppWindow
        url="chat · any frontier model"
        delay={t(61.9)}
        width={1280}
        height={560}
        accent={C.neon}
      >
        <div style={{ padding: "40px 54px" }}>
          <div
            style={{
              fontFamily: F.regular,
              fontSize: 34,
              color: C.white,
              padding: "24px 30px",
              borderRadius: 14,
              background: `${C.panel}88`,
              maxWidth: 760,
            }}
          >
            Explain why the sky is blue.
          </div>

          <div style={{ height: 46 }} />

          <div
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.gray,
              marginBottom: 22,
            }}
          >
            what the interface never shows
          </div>

          {rows.map((r) => (
            <Reveal
              key={r.k}
              delay={t(r.at)}
              duration={12}
              x={-24}
              y={0}
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: 28,
                marginBottom: 18,
              }}
            >
              <span
                style={{
                  fontFamily: F.mono,
                  fontSize: 30,
                  color: C.gray,
                  width: 420,
                }}
              >
                {r.k}
              </span>
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 54,
                  color: r.tone,
                  textShadow: r.tone === C.neon ? textGlow(C.neon, 0.8) : "none",
                }}
              >
                {r.v}
              </span>
            </Reveal>
          ))}

          <Reveal delay={t(70.6)} y={16}>
            <div
              style={{
                marginTop: 26,
                display: "inline-flex",
                alignItems: "center",
                gap: 14,
                padding: "14px 26px",
                borderRadius: 999,
                border: `1px solid ${C.neon}66`,
                background: `${C.neon}12`,
                boxShadow: glow(C.neon, 0.3),
              }}
            >
              <Icon name="layers" size={28} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 30, color: C.neon }}>
                5.5% of the model, answering you
              </span>
            </div>
          </Reveal>
        </div>
      </AppWindow>
    </AbsoluteFill>
  );
};

export const ActTwoCard: SceneComponent = () => (
  <ChapterCard
    index="02"
    showKicker={false}
    title="The architecture that broke"
    subtitle="every parameter, every token"
  />
);
