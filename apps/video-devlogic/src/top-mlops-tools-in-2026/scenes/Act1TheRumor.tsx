import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Struck } from "../components/Struck";
import { ToolMark } from "../components/ToolMark";
import { RECEIPT } from "../components/receipt";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/** Relative heights only. The narration never gives a score, so neither do we. */
const SHIPPED = [0.46, 0.38, 0.55, 0.5, 0.61, 0.44, 0.58];

/**
 * The cold open. A bar that is taller than the rest, and no way back to it.
 *
 * There is no number anywhere in this act, because the recording never says
 * one — the claim is ordinal ("better than anything you have shipped"), so the
 * chart is ordinal too and says so under itself. What lands on "nobody can
 * rebuild it" is not a word but the provenance strip going to dashes: the
 * viewer sees the reason before the reason is stated, which is the whole job
 * of the first eight seconds.
 */
export const TheModelNobodyCanRebuild: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 26, height: 420 }}>
        {SHIPPED.map((h, i) => (
          <Reveal key={i} delay={r(0.84 + i * 0.12)} y={18}>
            <div
              style={{
                width: 96,
                height: 420 * h,
                borderRadius: "10px 10px 0 0",
                background: `linear-gradient(180deg, ${C.gray}33, ${C.gray}0D)`,
                borderTop: `2px solid ${C.gray}88`,
              }}
            />
          </Reveal>
        ))}

        <div style={{ width: 34 }} />

        <Reveal delay={r(3.58)} y={26}>
          <div
            style={{
              width: 128,
              height: 420 * 0.96,
              borderRadius: "10px 10px 0 0",
              background: `linear-gradient(180deg, ${C.neon}55, ${C.neon}0D)`,
              borderTop: `3px solid ${C.neon}`,
              boxShadow: glow(C.neon, 0.9),
            }}
          />
        </Reveal>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 26,
          marginTop: 18,
          width: 96 * 7 + 26 * 8 + 34 + 128,
        }}
      >
        <Mono delay={r(1.6)} size={20} color={C.gray} style={{ width: 96 * 7 + 26 * 6 }}>
          SHIPPED
        </Mono>
        <div style={{ width: 34 }} />
        <Mono delay={r(3.9)} size={20} color={C.neon} style={{ width: 128 }}>
          LAPTOP
        </Mono>
      </div>

      <Mono delay={r(4.9)} size={19} color={`${C.gray}88`} style={{ marginTop: 26 }}>
        schematic — rank, not values
      </Mono>

      {/* what is missing underneath it — the reason, six seconds early */}
      <div style={{ display: "flex", gap: 16, marginTop: 44 }}>
        {["commit", "data", "params", "seed"].map((k, i) => (
          <Reveal key={k} delay={r(6.62 + i * 0.09)} y={12}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 22px",
                borderRadius: 10,
                border: `1px solid ${C.danger}55`,
                background: `${C.danger}10`,
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 1,
                color: C.gray,
              }}
            >
              {k}
              <span style={{ color: C.danger, fontSize: 26 }}>—</span>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const EvidenceCard: React.FC<{
  icon: "branch" | "database" | "sliders";
  title: string;
  delay: number;
  children: React.ReactNode;
}> = ({ icon, title, delay, children }) => (
  <Panel delay={delay} accent={C.gray} width={430} padding={34} style={{ gap: 18 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
      <Icon name={icon} size={28} color={C.gray} />
      <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{title}</div>
    </div>
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>{children}</div>
  </Panel>
);

const Line: React.FC<{ children: React.ReactNode; color?: string; dim?: boolean }> = ({
  children,
  color = C.gray,
  dim,
}) => (
  <div
    style={{
      fontFamily: F.mono,
      fontSize: 22,
      letterSpacing: 1,
      color,
      opacity: dim ? 0.45 : 1,
      textDecoration: dim ? "line-through" : "none",
    }}
  >
    {children}
  </div>
);

/** Three reasons, each landing on the clause that names it. */
export const WhatMovedOn: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 34, alignItems: "flex-start" }}>
        <EvidenceCard icon="branch" title="Code" delay={r(8.32)}>
          <Line color={C.neon}>a91f2c ← the run</Line>
          <Line dim>+ 47 commits</Line>
          <Line>HEAD d0c7be</Line>
        </EvidenceCard>

        <EvidenceCard icon="database" title="Data" delay={r(9.84)}>
          <Line dim>filter/v1 · january</Line>
          <Line color={C.qwen}>filter/v2 · march</Line>
          <Line>sampling changed</Line>
        </EvidenceCard>

        <EvidenceCard icon="sliders" title="Flags" delay={r(12.32)}>
          <Line>--lr 3e-4</Line>
          <Line>--warmup 500</Line>
          <Reveal delay={r(13.96)} y={8}>
            <Line color={C.danger}>--???</Line>
          </Reveal>
        </EvidenceCard>
      </div>

      <Reveal delay={r(15.84)} y={14} style={{ marginTop: 46 }}>
        <Mono size={24} color={C.danger} style={{ letterSpacing: 5 }}>
          NOBODY WROTE IT DOWN
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Two words, one crossing-out. The shortest scene in the film. */
export const NotAResult: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Struck at={r(18.42)} color={C.danger} to={0.28}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 128,
            letterSpacing: 8,
            color: C.neon,
            textShadow: textGlow(C.neon),
          }}
        >
          RESULT
        </div>
      </Struck>

      <Reveal delay={r(19.96)} y={22} style={{ marginTop: 40 }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 128,
            letterSpacing: 8,
            color: C.gray,
          }}
        >
          RUMOR
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The receipt. Every row lands on the phrase that names it, which is why the
 * timings here are the raw `.toon` timestamps rather than an even stagger —
 * "the random seeds" is under a second long and "the metrics" runs five.
 */
export const SevenThings: SceneComponent = ({ start }) => {
  const r = rel(start);

  const AT = [24.58, 26.04, 30.46, 32.02, 33.18, 36, 41.5];

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <Kicker delay={r(20.92)}>The rebuild bill</Kicker>
        <div style={{ height: 46 }} />
        <Ledger
          items={RECEIPT.map((item, i) => ({ ...item, at: r(AT[i]) }))}
          width={1180}
          size={36}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Seven ticks, one of them gone, and what is left of the run. */
export const MissAnyOne: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const miss = interpolate(frame, [r(48.6), r(49.1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
        <Reveal delay={r(47)} y={20}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 150,
              color: C.white,
              lineHeight: 1,
            }}
          >
            7
          </div>
        </Reveal>

        <div style={{ display: "flex", gap: 16 }}>
          {RECEIPT.map((item, i) => {
            const broken = i === 3;
            const color = broken && miss > 0.5 ? C.danger : C.neon;
            return (
              <Reveal key={item.label} delay={r(47.1 + i * 0.07)} y={14}>
                <div
                  style={{
                    width: 76,
                    height: 76,
                    borderRadius: 12,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: `1px solid ${color}88`,
                    background: `${color}14`,
                    opacity: broken ? 1 - miss * 0.35 : 1,
                  }}
                >
                  <Icon
                    name={broken && miss > 0.5 ? "cross" : "check"}
                    size={38}
                    color={color}
                    strokeWidth={2}
                  />
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>

      <Reveal delay={r(49.9)} y={16} style={{ marginTop: 48 }}>
        <Mono size={30} color={C.danger} style={{ letterSpacing: 4 }}>
          reproducible = false
        </Mono>
      </Reveal>

      {/* what the number has actually become */}
      <Reveal delay={r(51.12)} y={22} style={{ marginTop: 52 }}>
        <div
          style={{
            width: 470,
            padding: 24,
            borderRadius: "18px 18px 18px 4px",
            background: `${C.panel}cc`,
            border: `1px solid ${C.gray}33`,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 74 }}>
            {[0.4, 0.55, 0.48, 0.7, 0.62, 0.95].map((h, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: `${h * 100}%`,
                  background: `${C.gray}55`,
                  borderRadius: 3,
                }}
              />
            ))}
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, letterSpacing: 1 }}>
            Screenshot 2026-01-14.png
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The subject arrives, and the thing it is not about arrives with it. */
export const NotDeploymentYet: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Title delay={r(54.38)} size={132} accent={C.neon}>
        MLOps
      </Title>

      <div style={{ height: 66 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", maxWidth: 900 }}>
          {["commit", "data", "params", "seeds", "env", "metrics", "artifacts"].map((k, i) => (
            <Chip key={k} delay={r(56.66 + i * 0.06)} accent={C.neon} size={24}>
              {k}
            </Chip>
          ))}
        </div>

        <div style={{ width: 1, height: 90, background: `${C.gray}44` }} />

        <Struck at={r(58.9)} color={C.gray} to={0.4}>
          <Chip delay={r(58.14)} accent={C.gray} size={24}>
            deployment
          </Chip>
        </Struck>
      </div>

      <div style={{ height: 74 }} />

      <Struck at={r(61.3)} color={C.gray} to={0.3}>
        <div
          style={{
            padding: "22px 70px",
            borderRadius: 16,
            border: `1px dashed ${C.gray}66`,
            fontFamily: F.bold,
            fontSize: 40,
            color: C.gray,
            letterSpacing: 2,
          }}
        >
          ONE PRODUCT THAT DOES ALL OF IT
        </div>
      </Struck>
    </AbsoluteFill>
  );
};

const GroupCaption: React.FC<{ delay: number; children: React.ReactNode }> = ({
  delay,
  children,
}) => (
  <Reveal delay={delay} y={10}>
    <div
      style={{
        fontFamily: F.mono,
        fontSize: 20,
        letterSpacing: 3,
        textTransform: "uppercase",
        color: C.gray,
        marginTop: 14,
      }}
    >
      {children}
    </div>
  </Reveal>
);

/**
 * The names arrive, already wearing the colour they will keep for twenty
 * minutes. Nothing explains it here on purpose: act 5 states the rule, and the
 * viewer gets to discover the first act was already obeying it.
 */
export const TheyMixComponents: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(63.5)}>The actual stack</Kicker>

      <div style={{ height: 54 }} />

      <div style={{ display: "flex", gap: 26, alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <div style={{ display: "flex", gap: 18 }}>
            <ToolMark tool="mlflow" delay={r(65.22)} size={38} role={null} />
            <ToolMark tool="kubeflow" delay={r(65.96)} size={38} role={null} />
            <ToolMark tool="wandb" delay={r(66.74)} size={38} role={null} />
          </div>
          <GroupCaption delay={r(67.96)}>tracking · orchestration</GroupCaption>
        </div>
      </div>

      <div style={{ height: 46 }} />

      <div style={{ display: "flex", gap: 44, alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <ToolMark tool="dvc" delay={r(69.86)} size={38} role={null} />
          <GroupCaption delay={r(70.64)}>data versioning</GroupCaption>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <ToolMark tool="feast" delay={r(71.84)} size={38} role={null} />
          <GroupCaption delay={r(72.36)}>feature stores</GroupCaption>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
          <Reveal delay={r(73.56)} y={18}>
            <div
              style={{
                padding: "16px 24px",
                borderRadius: 18,
                border: `1px solid ${C.qwen}88`,
                background: `${C.qwen}12`,
                fontFamily: F.bold,
                fontSize: 38,
                color: C.white,
                textShadow: textGlow(C.qwen, 0.6),
                whiteSpace: "nowrap",
              }}
            >
              Cloud platforms
            </div>
          </Reveal>
          <GroupCaption delay={r(75.18)}>end to end</GroupCaption>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Nine numbered slots and no names.
 *
 * The recording says nine, and naming nine specific products here would mean
 * inventing a list the survey never read out — the film covers eight tools and
 * a category, and that arithmetic is mine, not the source's. So the grid holds
 * positions rather than brands, and the two things the act actually promises —
 * a pair that look alike, and a first install — are drawn onto positions.
 */
export const NineTools: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const link = interpolate(frame, [r(89.66), r(90.44)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const notEqual = interpolate(frame, [r(91.44), r(91.9)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const first = interpolate(frame, [r(92.88), r(93.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const cell = 148;
  const gap = 22;

  return (
    <AbsoluteFill style={centre}>
      <Mono delay={r(77.76)} size={26} color={C.gray} style={{ letterSpacing: 8 }}>
        JANUARY 2026
      </Mono>
      <div style={{ height: 18 }} />
      <Kicker delay={r(79.28)}>Survey of the field</Kicker>

      <div style={{ height: 52 }} />

      <div style={{ position: "relative" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(3, ${cell}px)`,
            gap,
          }}
        >
          {Array.from({ length: 9 }, (_, i) => {
            const paired = i === 4 || i === 5;
            const isFirst = i === 0;
            const ring = paired ? link : isFirst ? first : 0;
            return (
              <Reveal key={i} delay={r(81.26 + i * 0.05)} y={16}>
                <div
                  style={{
                    width: cell,
                    height: cell,
                    borderRadius: 18,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: F.mono,
                    fontSize: 34,
                    letterSpacing: 2,
                    color: ring > 0.4 ? C.neon : C.gray,
                    border: `1px solid ${ring > 0.4 ? C.neon : C.gray}${ring > 0.4 ? "" : "33"}`,
                    background: ring > 0.4 ? `${C.neon}12` : `${C.panel}44`,
                    boxShadow: ring > 0.4 ? glow(C.neon, 0.5) : "none",
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </div>
              </Reveal>
            );
          })}
        </div>

        {/* the pair that look identical, and the mark that says they are not */}
        <div
          style={{
            position: "absolute",
            left: cell + gap + cell / 2 + 22,
            top: cell + gap + cell / 2 - 30,
            fontFamily: F.bold,
            fontSize: 58,
            color: C.neon,
            textShadow: textGlow(C.neon),
            opacity: notEqual,
          }}
        >
          ≠
        </div>

        {/* the one you install first */}
        <div
          style={{
            position: "absolute",
            left: -132,
            top: cell / 2 - 20,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 4,
            color: C.neon,
            opacity: first,
          }}
        >
          FIRST
        </div>
      </div>

      <Reveal delay={r(84.22)} y={12} style={{ marginTop: 40 }}>
        <Mono size={22} color={C.gray} style={{ letterSpacing: 6 }}>
          01 → 09
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};
