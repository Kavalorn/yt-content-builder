import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { ChipRow } from "../../shared/Chip";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { Icon } from "../../shared/Icons";
import { LineChart } from "../../shared/LineChart";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { StepLadder } from "../../shared/StepLadder";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { MonolithBreak } from "../components/MonolithBreak";
import { rel, type SceneComponent } from "../timeline";

/** The opening number, brought back and finally labelled. */
export const AwayFromBrute: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Panel delay={t(836.2)} width={1240} height={500} accent={C.gray} padding={64}>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          keynote · slide 14
        </div>
        <div style={{ height: 40 }} />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 132,
            color: C.white,
            textShadow: textGlow(C.neon, 0.5),
          }}
        >
          1.8 trillion
        </div>
        <div style={{ height: 18 }} />
        <div style={{ fontFamily: F.regular, fontSize: 44, color: C.gray }}>
          parameters
        </div>

        <Reveal delay={t(844.4)} y={0} duration={12}>
          <div
            style={{
              marginTop: 40,
              display: "inline-flex",
              alignItems: "center",
              gap: 16,
              padding: "16px 34px",
              borderRadius: 10,
              border: `2px solid ${C.qwen}`,
              color: C.qwen,
              fontFamily: F.bold,
              fontSize: 36,
              letterSpacing: 2,
              textTransform: "uppercase",
              transform: "rotate(-3deg)",
            }}
          >
            <Icon name="alert" size={30} color={C.qwen} />
            a headline, not a workload
          </div>
        </Reveal>
      </Panel>
    </AbsoluteFill>
  );
};

/** The two curves that used to be one curve. */
export const Precision: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={t(851.9)} size={50}>
        Storage went up. The <Highlight delay={t(859.2)}>bill stayed flat</Highlight>.
      </Title>

      <div style={{ height: 50 }} />

      <LineChart
        delay={t(852.7)}
        drawDuration={58}
        width={1240}
        height={440}
        max={700}
        suffix="B"
        xLabels={["2019", "2021", "2023", "2025"]}
        series={[
          { label: "parameters held", color: C.gray, values: [1.5, 17, 175, 671] },
          { label: "parameters run per token", color: C.neon, values: [1.5, 13, 21, 37] },
        ]}
      />
    </AbsoluteFill>
  );
};

/** What is actually working when you ask a question. */
export const MicroTeam: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ExpertGrid
        cols={24}
        rows={8}
        mode="moe"
        active={8}
        cell={24}
        gap={5}
        delay={t(867.1)}
        stagger={0.1}
        label="the model you are talking to"
      />

      <div style={{ height: 60 }} />

      <Reveal delay={t(873.2)} y={20}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={0}>assembled for this word, and dropped after it</Kicker>
          <div style={{ height: 34 }} />
          <ChipRow
            items={[
              "syntax",
              "arithmetic",
              "chemistry",
              "code",
              "idiom",
              "units",
              "names",
              "tense",
            ]}
            delay={t(874.0)}
            stagger={4}
            size={30}
            accent={C.neon}
            justify="center"
            style={{ maxWidth: 1400 }}
          />
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The comparison the narration reaches for at the end. Drawn as named regions
 * because the claim is specifically that only some of them are working at any
 * moment — an undifferentiated blob would make no argument at all.
 */
export const BrainRegions: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();

  const regions = [
    { label: "language", cx: 300, cy: 250, rx: 92, ry: 66, lit: true },
    { label: "hearing", cx: 436, cy: 330, rx: 78, ry: 52, lit: true },
    { label: "vision", cx: 612, cy: 296, rx: 86, ry: 58, lit: false },
    { label: "motor", cx: 420, cy: 152, rx: 96, ry: 56, lit: false },
    { label: "memory", cx: 580, cy: 178, rx: 74, ry: 50, lit: false },
  ];

  const appear = interpolate(frame, [t(880.3), t(881.3)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const litIn = interpolate(frame, [t(887.2), t(888.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
        <svg width={820} height={430} viewBox="0 0 820 430" opacity={appear}>
          <path
            d="M180 240 C160 120, 300 40, 440 48 C610 58, 720 140, 700 260 C688 340, 560 400, 420 392 C300 386, 196 330, 180 240 Z"
            fill={`${C.panel}33`}
            stroke={`${C.gray}66`}
            strokeWidth={2}
          />
          {regions.map((r) => (
            <g key={r.label}>
              <ellipse
                cx={r.cx}
                cy={r.cy}
                rx={r.rx}
                ry={r.ry}
                fill={`${C.panel}66`}
                stroke={`${C.gray}55`}
                strokeWidth={1.5}
              />
              <text
                x={r.cx}
                y={r.cy + 8}
                textAnchor="middle"
                style={{ fontFamily: F.mono, fontSize: 22, fill: C.gray }}
              >
                {r.label}
              </text>
            </g>
          ))}
          {regions
            .filter((r) => r.lit)
            .map((r) => (
              <g key={`lit-${r.label}`} opacity={litIn}>
                <ellipse
                  cx={r.cx}
                  cy={r.cy}
                  rx={r.rx}
                  ry={r.ry}
                  fill={`${C.neon}22`}
                  stroke={C.neon}
                  strokeWidth={2}
                />
                <text
                  x={r.cx}
                  y={r.cy + 8}
                  textAnchor="middle"
                  style={{ fontFamily: F.mono, fontSize: 22, fill: C.neon }}
                >
                  {r.label}
                </text>
              </g>
            ))}
        </svg>

        <div style={{ width: 520 }}>
          <Title delay={t(880.4)} size={46} align="left">
            Your brain does the same thing
          </Title>
          <div style={{ height: 36 }} />
          <Reveal delay={t(887.4)} y={18}>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 16,
                padding: "16px 30px",
                borderRadius: 999,
                border: `1px solid ${C.neon}88`,
                background: `${C.neon}12`,
                boxShadow: glow(C.neon, 0.35),
              }}
            >
              <Icon name="ear" size={30} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.neon }}>
                listening to a sentence
              </span>
            </div>
          </Reveal>
          <div style={{ height: 34 }} />
          <Sub delay={t(890.6)} size={32} color={C.gray} align="left">
            The rest of it is not switched on. That is not a flaw.
          </Sub>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The close: what changed, and what it leaves behind. */
export const EraOver: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(894.38)} to={t(901.8)}>
        <StepLadder
          delay={t(894.8)}
          stagger={26}
          width={1340}
          height={470}
          openTop
          steps={[
            { label: "fine-grained routing", sub: "hundreds of small experts" },
            { label: "sub-1-bit weights", sub: "three values, encoded away" },
            { label: "unified memory", sub: "a desk instead of a data hall" },
          ]}
        />
      </Phase>

      <Phase from={t(901.8)} to={t(908.6)}>
        <MonolithBreak
          delay={t(902.2)}
          at={t(903.6)}
          breakDuration={30}
          side={7}
          piece={46}
          beforeLabel="the dense era"
          afterLabel="an intricate dance of specialists"
        />
      </Phase>

      <Phase from={t(908.6)} to={t(914.7)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Icon name="bolt" size={74} color={C.neon} />
          <div style={{ height: 30 }} />
          <Title delay={t(909.2)} size={54}>
            The winning trick is knowing when to stay off
          </Title>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The question to the room, and the only place the comments are asked for. */
export const YourCall: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <BranchFork
        delay={t(915.1)}
        width={1520}
        height={430}
        nodeWidth={430}
        trunk={{ label: "What comes after this", sub: "your call" }}
        active={null}
        branches={[
          {
            label: "Thousands of micro experts",
            sub: "more of the same idea, smaller",
            accent: C.neon,
          },
          {
            label: "Something that is not a transformer",
            sub: "a different machine entirely",
            accent: C.qwen,
          },
        ]}
      />

      <div style={{ height: 56 }} />

      <Reveal delay={t(922.2)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "20px 42px",
            borderRadius: 999,
            border: `1px solid ${C.neon}88`,
            background: `${C.neon}14`,
            boxShadow: glow(C.neon, 0.4),
          }}
        >
          <Icon name="users" size={34} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 38, color: C.neon }}>
            comments are open
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
