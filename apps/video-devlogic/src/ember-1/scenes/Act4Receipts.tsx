import { interpolate, useCurrentFrame } from "remotion";
import { Chip, ChipRow } from "../../shared/Chip";
import { CostSheet } from "../../shared/CostSheet";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { ScatterFrontier } from "../../shared/ScatterFrontier";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { ScoreGrid } from "../../shared/ScoreGrid";
import { Scorecard } from "../../shared/Scorecard";
import { Highlight, Kicker, Mono, Title } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { Frame, Gap, note } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

/**
 * The price list, exactly as the argument needs it: three lines, and only one
 * of them is the expensive one. `CostSheet` carries the weight bars so the top
 * line is visibly the heavy one before the next scene explains why.
 */
export const PriceList: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Kicker delay={t(241.0)} accent={C.qwen}>
        The receipts
      </Kicker>
      <Gap h={14} />
      <Reveal delay={t(245.8)} y={16}>
        <Title size={64} align="left">
          Why reasoning is <Highlight delay={t(246.6)}>expensive</Highlight>
        </Title>
      </Reveal>
      <Gap h={44} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <CostSheet
          width={1400}
          delay={t(248.68)}
          stagger={18}
          title="Kimi K3 · public list price"
          accent={C.qwen}
          lines={[
            {
              label: "Output tokens",
              unit: "per million",
              price: "$15.00",
              weight: 1,
              accent: C.qwen,
              at: t(248.68),
            },
            {
              label: "Input tokens · uncached",
              unit: "per million",
              price: "$3.00",
              weight: 0.2,
              accent: C.teal,
              at: t(250.4),
            },
            {
              label: "Input tokens · cached",
              unit: "per million",
              price: "$0.30",
              weight: 0.04,
              accent: C.teal,
              at: t(251.6),
            },
          ]}
          note="five times the price of an uncached input token — and fifty times a cached one"
          noteAt={t(254.6)}
        />
      </div>
    </Frame>
  );
};

/**
 * One bar, two parts, and the part that is billed at the top rate is the part
 * nobody reads. The whole act rests on this picture, so it gets the frame to
 * itself and nothing else on screen competes with it.
 */
export const ThinkingIsOutput: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const grow = interpolate(frame, [t(258.4), t(260.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const trackW = 1480;
  const thinking = 0.92;

  return (
    <Frame>
      <Kicker delay={t(257.66)} accent={C.qwen}>
        Thinking is billed as output
      </Kicker>
      <Gap h={12} />
      <Reveal delay={t(257.66)} y={14}>
        <div style={{ fontFamily: F.bold, fontSize: 58, color: C.white }}>
          The most expensive line on the bill
        </div>
      </Reveal>
      <Gap h={56} />

      <div
        style={{
          width: trackW,
          margin: "0 auto",
          display: "flex",
          height: 150,
          borderRadius: 12,
          overflow: "hidden",
          border: `1px solid ${C.panel}`,
        }}
      >
        <div
          style={{
            width: `${trackW * thinking * grow}px`,
            background: `linear-gradient(90deg, ${C.teal}88, ${C.teal})`,
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 34,
              top: 24,
              opacity: grow,
            }}
          >
            <div
              style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}
            >
              thinking
            </div>
            <div style={{ ...note, color: C.bg, fontSize: 22 }}>
              92% of what it produces
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              right: 34,
              bottom: 24,
              padding: "8px 20px",
              borderRadius: 999,
              background: C.qwen,
              fontFamily: F.bold,
              fontSize: 26,
              color: C.bg,
              opacity: grow,
              whiteSpace: "nowrap",
            }}
          >
            $15 · per million
          </div>
        </div>
        <div
          style={{
            width: `${trackW * (1 - thinking) * grow}px`,
            background: C.neon,
            boxShadow: glow(C.neon, 0.8),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 30,
              color: C.bg,
              opacity: grow,
            }}
          >
            8%
          </span>
        </div>
      </div>

      <Gap h={22} />
      <div
        style={{
          display: "flex",
          width: trackW,
          margin: "0 auto",
          justifyContent: "space-between",
        }}
      >
        <span style={{ ...note, color: C.teal }}>
          the deliberation you never see
        </span>
        <span style={{ ...note, color: C.neon }}>the answer you asked for</span>
      </div>

      <Gap h={46} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <Panel delay={t(261.6)} width={1180} padding={30}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <Icon name="clock" size={30} color={C.qwen} />
            <div
              style={{
                fontFamily: F.regular,
                fontSize: 31,
                color: C.white,
                lineHeight: 1.3,
              }}
            >
              In an agentic workload, the expensive line is also the longest
              one — the model spends most of its output on the part of the work
              you never receive.
            </div>
          </div>
        </Panel>
      </div>
    </Frame>
  );
};

/**
 * Quality against cost, four configurations, and the line that decides which
 * of them anybody would run. The axes carry no numbers on purpose: the source
 * reports a frontier, not a table, and a made-up axis would be the one thing
 * in the film a viewer could catch out.
 */
export const Pareto: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const tail = interpolate(frame, [t(277.0), t(278.0)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame>
      <Kicker delay={t(266.9)}>Four ways to run the same model</Kicker>
      <Gap h={30} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <ScatterFrontier
          width={1420}
          height={620}
          xLabel="cost per task"
          yLabel="quality"
          delay={t(268.4)}
          stagger={9}
          frontier={[3, 2]}
          frontierAt={t(275.0)}
          frontierLabel="Pareto frontier"
          frontierSub="nobody offers more quality for the same money"
          points={[
            {
              label: "K3 · low effort",
              sub: "cheap, and weaker",
              x: 0.22,
              y: 0.5,
              accent: C.gray,
              dominated: true,
              at: t(268.4),
            },
            {
              label: "K3 · high effort",
              sub: "the middle, paying more",
              x: 0.52,
              y: 0.71,
              accent: C.gray,
              dominated: true,
              at: t(269.3),
            },
            {
              label: "K3 · maximum effort",
              sub: "quality at any price",
              x: 0.86,
              y: 0.9,
              accent: C.qwen,
              at: t(270.2),
            },
            {
              label: "Ember-1",
              sub: "cheaper than every K3 setting, at the same quality",
              x: 0.18,
              y: 0.87,
              accent: C.neon,
              at: t(271.2),
            },
          ]}
        />
      </div>
      <Gap h={10} />
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: 26,
          opacity: tail,
        }}
      >
        <Chip delay={t(277.0)} accent={C.neon} size={25}>
          on every benchmark with 50+ samples
        </Chip>
        <Chip delay={t(279.4)} accent={C.teal} size={25}>
          accuracy is the y-axis, not the excuse
        </Chip>
      </div>
    </Frame>
  );
};

/**
 * One benchmark, two rows, and the distance between the bar ends named.
 * Terminal Bench is the loudest row in the release, so it gets the duel; the
 * rest of the sheet follows it in the next scene.
 */
export const TerminalBench: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Kicker delay={t(284.94)}>Agentic coding, head to head</Kicker>
      <Gap h={34} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <ScoreDuel
          title="Terminal Bench"
          sub="pass rate"
          entries={[
            {
              label: "Kimi K3 · maximum effort",
              value: 80.9,
              display: "80.9%",
              accent: C.gray,
              at: t(286.0),
            },
            {
              label: "Ember-1",
              value: 82,
              display: "82%",
              accent: C.neon,
              at: t(286.8),
            },
          ]}
          min={0}
          max={100}
          width={1560}
          barHeight={76}
          labelWidth={520}
          gap={{ a: 0, b: 1, label: "+1.1 points", at: t(288.6) }}
          lead={1}
          leadAt={t(290.2)}
          delay={t(286.0)}
          accent={C.neon}
        />
      </div>
      <Gap h={40} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <ChipRow
          items={["−52% tokens", "≈$23 cheaper per run"]}
          delay={t(291.4)}
          stagger={16}
          accent={C.qwen}
          size={28}
        />
      </div>
      <Gap h={22} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <Mono size={23}>
          higher pass rate, at maximum effort, for half the tokens
        </Mono>
      </div>
    </Frame>
  );
};

/** The rest of the receipts, as a sheet: the figures the release printed, side
 * by side, with the row the report itself calls the closest call kept honest. */
export const BenchmarksSheet: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <Frame>
      <Kicker delay={t(296.12)}>The rest of the sheets</Kicker>
      <Gap h={30} />
      <div style={{ display: "flex", justifyContent: "center" }}>
        <Scorecard
          width={1520}
          size={34}
          rowHeight={112}
          delay={t(296.12)}
          stagger={6}
          columns={[
            { label: "Ember-1", accent: C.neon },
            { label: "Kimi K3 · max effort", accent: C.gray },
          ]}
          rows={[
            {
              label: "DeepSWE",
              sub: "generated SWE tasks",
              a: "75.2%",
              b: "66.4%",
              verdict: "win",
              at: t(296.12),
              verdictAt: t(297.6),
            },
            {
              label: "SWE-bench Verified",
              sub: "500 tasks · −15% tokens · −$68 per run",
              a: "92.2%",
              b: "93.2%",
              verdict: "tie",
              at: t(300.08),
              verdictAt: t(304.6),
            },
            {
              label: "Airline",
              sub: "the closest call of the set",
              a: "66%",
              b: "64%",
              verdict: "win",
              at: t(310.72),
              verdictAt: t(312.0),
            },
          ]}
        />
      </div>
    </Frame>
  );
};

/**
 * The report's own sentence, quoted and attributed, then the setting it is
 * really about. The quote is the one place in the act where a full line of
 * text is allowed — it is the source speaking, not the narration.
 */
export const MostCostOptimized: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const swap = interpolate(frame, [t(323.72), t(324.5)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <Frame>
      <div style={{ position: "relative", minHeight: 680 }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: 1 - swap,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 12,
              translate: "-50% 0",
              fontFamily: F.bold,
              fontSize: 420,
              lineHeight: 1,
              color: "transparent",
              WebkitTextStroke: `2px ${C.neon}44`,
            }}
          >
            “
          </div>
          <Kicker delay={t(316.58)}>Worth hearing twice</Kicker>
          <Gap h={40} />
          <div style={{ width: 1420, textAlign: "center" }}>
            <Title delay={t(317.2)} size={70} align="center">
              The most cost-optimized way to run K3 is{" "}
              <Highlight delay={t(319.4)}>no longer</Highlight> to make it think
              less.
            </Title>
          </div>
          <Gap h={34} />
          <Reveal delay={t(321.2)} y={12}>
            <div style={{ ...note, fontSize: 24, letterSpacing: 3 }}>
              — FIREWORKS, EMBER-1 RELEASE NOTES
            </div>
          </Reveal>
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
          <Kicker delay={t(323.72)}>Against K3 at low effort</Kicker>
          <Gap h={30} />
          <div style={{ display: "flex", justifyContent: "center" }}>
            <ScoreGrid
              width={1360}
              delay={t(324.2)}
              stagger={12}
              columns={[
                { label: "On price", accent: C.qwen },
                { label: "On quality", accent: C.neon },
              ]}
              rows={[
                { label: "Terminal Bench", scores: [3, 3], at: t(324.2) },
                { label: "DeepSWE", scores: [3, 3], at: t(325.0) },
                { label: "SWE-bench Verified", scores: [3, 3], at: t(325.8) },
                { label: "Airline", scores: [3, 3], at: t(326.6) },
              ]}
              note="the setting people reach for to save money — beaten on both axes"
            />
          </div>
          <Gap h={36} />
          <div style={{ display: "flex", justifyContent: "center" }}>
            <Reveal delay={t(330.62)} y={14}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 20,
                  padding: "18px 36px",
                  borderRadius: 999,
                  border: `2px solid ${C.neon}`,
                  background: `${C.neon}14`,
                  boxShadow: glow(C.neon, 0.7),
                }}
              >
                <Icon name="check" size={32} color={C.neon} />
                <span style={{ fontFamily: F.bold, fontSize: 36, color: C.neon }}>
                  cheaper, and better, on every benchmark tested
                </span>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </Frame>
  );
};