import { interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { ChipRow } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Slider } from "../../shared/Slider";
import { CountUp, StatCard } from "../../shared/Stat";
import { StepLadder } from "../../shared/StepLadder";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, EASE_IO, F, glow } from "../../shared/theme";
import { Frame, Gap, Meter, note } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

/**
 * The obvious fix, tested and rejected. The dial is a real `Slider` because
 * the sentence is about a control that exists and gets moved — and the two
 * gauges next to it are driven from the slider's own value, so turning the
 * effort down visibly buys less thinking at a price the user cannot pay.
 */
export const EffortDial: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const moveAt = t(84.31);
  const moveDuration = 46;
  const value = interpolate(
    frame,
    [moveAt, moveAt + moveDuration],
    [9, 2],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE_IO,
    },
  );

  const quality = 0.56 + 0.42 * ((value - 1) / 9);
  const cost = 0.18 + 0.82 * ((value - 1) / 9);

  const failed = interpolate(frame, [t(89.23), t(90.1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame>
      <Kicker delay={t(81.91)} accent={C.qwen}>
        The obvious fix
      </Kicker>
      <Gap h={12} />
      <Reveal delay={t(81.91)} y={14}>
        <div style={{ fontFamily: F.bold, fontSize: 58, color: C.white }}>
          Turn the effort dial down
        </div>
      </Reveal>
      <Gap h={52} />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 46,
        }}
      >
        <Slider
          label="Reasoning effort"
          fromValue={9}
          toValue={2}
          min={1}
          max={10}
          decimals={0}
          delay={t(81.91)}
          moveAt={moveAt}
          moveDuration={moveDuration}
          width={1420}
          fromLabel="maximum"
          toLabel="lower"
          accent={C.qwen}
        />

        <div
          style={{
            width: 1420,
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          <Meter
            label="quality"
            pct={quality}
            color={quality < 0.7 ? C.danger : C.neon}
            value={quality < 0.7 ? "too low to ship" : "held"}
            delay={t(85.4)}
            height={46}
            labelWidth={240}
          />
          <Meter
            label="price"
            pct={cost}
            color={cost > 0.8 ? C.qwen : C.teal}
            value={cost > 0.8 ? "full price" : "cheaper"}
            delay={t(85.8)}
            height={46}
            labelWidth={240}
          />
        </div>
      </div>

      <Gap h={40} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "16px 30px",
            borderRadius: 999,
            border: `2px solid ${C.danger}`,
            background: `${C.danger}18`,
            opacity: failed,
            transform: `scale(${0.9 + failed * 0.1})`,
          }}
        >
          <Icon name="cross" size={30} color={C.danger} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 32,
              color: C.danger,
              letterSpacing: 1,
            }}
          >
            tried exactly that — did not work
          </span>
        </div>
      </div>
    </Frame>
  );
};

/**
 * The two ends of the dial, side by side, with nothing in the middle. Since
 * the trade-off is a shape rather than a number, the picture is the gap.
 */
export const NoMiddle: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const enter = interpolate(frame, [t(92.47), t(93.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const card = (
    title: string,
    sub: string,
    metric: string,
    pct: number,
    color: string,
    icon: "clock" | "dollar",
  ) => (
    <Panel delay={t(92.47)} width={560} padding={34}>
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <Icon name={icon} size={30} color={color} />
        <span style={{ ...note, letterSpacing: 3, color }}>{title}</span>
      </div>
      <Gap h={26} />
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 46,
          color: C.white,
          lineHeight: 1.15,
        }}
      >
        {sub}
      </div>
      <Gap h={24} />
      <div
        style={{
          height: 16,
          borderRadius: 5,
          background: "#232B33",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct * 100 * enter}%`,
            height: "100%",
            background: color,
            boxShadow: glow(color, 0.6),
          }}
        />
      </div>
      <Gap h={14} />
      <div style={{ ...note, color }}>{metric}</div>
    </Panel>
  );

  return (
    <Frame>
      <Kicker delay={t(92.47)} accent={C.qwen}>
        Cheap, or good
      </Kicker>
      <Gap h={34} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 34,
        }}
      >
        {card("lower effort", "Quality falls off a cliff", "loss too large to accept", 0.24, C.danger, "clock")}
        <div
          style={{
            textAlign: "center",
            opacity: enter,
            width: 190,
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 60, color: C.gray }}>
            ↔
          </div>
          <div style={{ ...note, letterSpacing: 3 }}>nothing between</div>
        </div>
        {card("maximum effort", "The bill comes straight back", "paying full price again", 1, C.qwen, "dollar")}
      </div>
      <Gap h={54} />
      <Reveal delay={t(96.4)} y={12}>
        <div style={{ textAlign: "center" }}>
          <Mono size={25}>
            an inference setting moves the price, never the appetite
          </Mono>
        </div>
      </Reveal>
    </Frame>
  );
};

/**
 * What the users actually asked for, and then the settings panel that cannot
 * give it to them: four knobs, one per row, and the thinking bar behind every
 * one of them nailed at the same length.
 */
export const WhatUsersWanted: SceneComponent = ({ start }) => {
  const t = rel(start);
  const rows = [
    { name: "temperature", value: "0.7" },
    { name: "top_p", value: "0.95" },
    { name: "max tokens", value: "1M" },
    { name: "effort level", value: "low" },
  ];

  return (
    <Frame>
      <Kicker delay={t(100.45)}>What the users asked for</Kicker>
      <Gap h={34} />
      <div style={{ display: "flex", gap: 40, alignItems: "stretch" }}>
        <div style={{ width: 640, display: "flex", flexDirection: "column", gap: 26 }}>
          <div style={{ display: "flex", gap: 26 }}>
            <FeatureCard
              icon={<Icon name="target" size={30} color={C.neon} />}
              title="K3's coding ability"
              value="held"
              accent={C.neon}
              delay={t(101.4)}
              width={300}
            />
            <FeatureCard
              icon={<Icon name="dollar" size={30} color={C.neon} />}
              title="cost"
              value="lower"
              accent={C.neon}
              delay={t(103.2)}
              width={300}
            />
          </div>
          <Panel delay={t(105.4)} padding={28}>
            <div style={{ ...note, letterSpacing: 3 }}>
              WHY IT HURTS AT SCALE
            </div>
            <Gap h={20} />
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 10,
                height: 92,
              }}
            >
              {Array.from({ length: 9 }).map((_, i) => (
                <Reveal key={i} delay={t(105.8) + i * 5} y={10}>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <div
                      style={{
                        width: 34,
                        height: 62,
                        borderRadius: 4,
                        background: `${C.teal}AA`,
                      }}
                    />
                    <div
                      style={{
                        width: 34,
                        height: 18,
                        borderRadius: 4,
                        background: C.neon,
                      }}
                    />
                  </div>
                </Reveal>
              ))}
              <Reveal delay={t(108.6)} y={0}>
                <div style={{ ...note, marginLeft: 12, paddingBottom: 4 }}>
                  long traces × every run
                </div>
              </Reveal>
            </div>
          </Panel>
        </div>

        <div style={{ flex: 1 }}>
          <AppWindow title="Inference settings" delay={t(110.41)} width="100%">
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 18,
                padding: "6px 4px 10px",
              }}
            >
              {rows.map((r, i) => (
                <Reveal key={r.name} delay={t(111.1) + i * 9} y={10}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 20,
                      padding: "16px 22px",
                      borderRadius: 12,
                      background: "#232B33",
                      border: `1px solid ${C.panel}`,
                    }}
                  >
                    <span
                      style={{
                        width: 240,
                        fontFamily: F.mono,
                        fontSize: 26,
                        color: C.white,
                      }}
                    >
                      {r.name}
                    </span>
                    <span
                      style={{
                        width: 90,
                        fontFamily: F.mono,
                        fontSize: 26,
                        color: C.gray,
                      }}
                    >
                      {r.value}
                    </span>
                    <div
                      style={{
                        flex: 1,
                        height: 14,
                        borderRadius: 4,
                        background: `linear-gradient(90deg, ${C.teal}00, ${C.teal}55)`,
                      }}
                    />
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: 20,
                        color: C.danger,
                        whiteSpace: "nowrap",
                      }}
                    >
                      thinking: unchanged
                    </span>
                  </div>
                </Reveal>
              ))}
            </div>
          </AppWindow>
        </div>
      </div>
    </Frame>
  );
};

/**
 * Fifty experiments, lit one at a time. A number that size is a sentence until
 * it is drawn as cells, and the point of the beat is exactly that it took
 * fifty of them to find the ones that worked.
 */
export const TrainingCampaign: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Reveal delay={t(117.47)} y={14}>
        <Title size={64} align="left">
          Keep the quality, <Highlight delay={t(119.4)}>cut the tokens</Highlight>
        </Title>
      </Reveal>
      <Gap h={16} />
      <Reveal delay={t(122.47)} y={12}>
        <Sub size={34} align="left">
          There is only one way left to do that: it has to learn it.
        </Sub>
      </Reveal>
      <Gap h={48} />

      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <UnitGrid
          cols={10}
          rows={5}
          cell={54}
          gap={10}
          unit="one training experiment"
          label="50+"
          sub="training experiments"
          litOver={60}
          delay={t(125.75)}
          marks={[
            { index: 7, color: C.neon, at: t(132.6) },
            { index: 21, color: C.neon, at: t(133.2) },
            { index: 38, color: C.neon, at: t(133.8) },
          ]}
        />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", gap: 26 }}>
            <StatCard
              value={<CountUp to={200} delay={t(127.99)} duration={24} suffix="+" />}
              label="evaluations behind it"
              delay={t(127.99)}
              size={78}
            />
            <StatCard
              value="1st"
              label="model in the series"
              accent={C.teal}
              delay={t(133.2)}
              size={78}
            />
          </div>
          <Panel delay={t(130.09)} padding={28}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="sliders" size={28} color={C.neon} />
              <span style={{ ...note, letterSpacing: 3, color: C.neon }}>
                NEW TRAINING ALGORITHMS
              </span>
            </div>
            <Gap h={16} />
            <div
              style={{
                fontFamily: F.regular,
                fontSize: 29,
                color: C.white,
                lineHeight: 1.35,
              }}
            >
              written specifically to shorten the reasoning — without losing
              accuracy on the way
            </div>
          </Panel>
        </div>
      </div>
      <Gap h={20} />
      <Reveal delay={t(127.99)} y={0}>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <ChipRow
            items={["experiments", "evaluations", "new methods"]}
            delay={t(129.6)}
            stagger={10}
            accent={C.teal}
            size={22}
          />
        </div>
      </Reveal>
    </Frame>
  );
};

/**
 * One idea becoming one experiment the same day. The chain is drawn as a
 * chain, and the thing that is missing from it — a graphics card somebody has
 * to provision — gets its own zero.
 */
export const Serverless: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Kicker delay={t(135.89)} accent={C.neon}>
        On their own training platform
      </Kicker>
      <Gap h={12} />
      <Reveal delay={t(135.89)} y={14}>
        <div style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>
          Serverless, end to end
        </div>
      </Reveal>
      <Gap h={56} />

      <div style={{ display: "flex", justifyContent: "center" }}>
        <FlowChain
          nodes={[
            { label: "Idea", sub: "same day" },
            { label: "Experiment", sub: "no card to provision" },
            { label: "Launched model", sub: "a fraction of the time & cost" },
          ]}
          delay={t(137.6)}
          stagger={26}
          accent={C.neon}
          nodeWidth={330}
        />
      </div>
      <Gap h={56} />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 44,
        }}
      >
        <StatCard
          value="0"
          label="GPUs anyone had to babysit"
          delay={t(140.4)}
          size={104}
        />
        <Panel delay={t(143.2)} width={720} padding={30}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Icon name="server" size={30} color={C.teal} />
            <span style={{ ...note, letterSpacing: 3 }}>
              THE PLATFORM DID THE WAITING
            </span>
          </div>
          <Gap h={18} />
          <div
            style={{
              fontFamily: F.regular,
              fontSize: 30,
              color: C.white,
              lineHeight: 1.35,
            }}
          >
            capacity arrives when the run starts and disappears when it ends
          </div>
        </Panel>
      </div>
    </Frame>
  );
};

/**
 * Trained on their own traffic, not the customers', and the first of a run of
 * releases. The second half is a staircase with the top left open, because the
 * narration says the series is coming rather than finished.
 */
export const OwnData: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const swap = interpolate(frame, [t(158.41), t(159.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame>
      <div style={{ position: "relative", minHeight: 620 }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 1 - swap,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Kicker delay={t(149.79)}>A wide span of tasks</Kicker>
          <Gap h={26} />
          <ChipRow
            items={[
              "mathematics",
              "coding",
              "instruction following",
              "conversation",
              "search",
              "tool use",
              "software engineering",
            ]}
            delay={t(150.6)}
            stagger={9}
            accent={C.neon}
            size={26}
            justify="center"
          />
          <Gap h={52} />
          <div style={{ display: "flex", justifyContent: "center" }}>
            <Ledger
              width={900}
              delay={t(153.6)}
              stagger={12}
              accent={C.neon}
              items={[
                { label: "their own data", state: "have" },
                { label: "customer data", state: "missing" },
              ]}
              gate="so the savings carry into every workload, and none of it was yours"
              gateAt={t(156.2)}
            />
          </div>
        </div>

        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: swap,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <Kicker delay={t(158.41)}>Fireworks' own model</Kicker>
          <Gap h={30} />
          <div style={{ display: "flex", justifyContent: "center" }}>
            <StepLadder
              width={1180}
              height={420}
              delay={t(159.2)}
              stagger={22}
              openTop
              steps={[
                { label: "Ember-1", sub: "shipping now", accent: C.neon },
                { label: "next", sub: "in the series", accent: C.teal },
                { label: "next", sub: "in the series", accent: C.teal },
              ]}
            />
          </div>
        </div>
      </div>
    </Frame>
  );
};