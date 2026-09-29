import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StageRail } from "../../shared/StageRail";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { STAGES } from "../components/stages";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
  flexDirection: "column",
};

/**
 * The rail arrives whole, before any of it is named.
 *
 * "Two people arguing about two different stages" is the reason the film needs
 * a register at all, so the argument is drawn literally: two speakers pointing
 * at different positions on the same object. After this scene the rail is
 * furniture — acts 12 and 15 point at it without reintroducing it.
 */
export const SixStagesByName: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(198.44)}>The lifecycle it automates</Kicker>

      <div style={{ height: 44 }} />

      <Reveal delay={r(200.6)} y={20}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 150,
            lineHeight: 1,
            color: C.neon,
            textShadow: textGlow(C.neon),
          }}
        >
          6
        </div>
      </Reveal>

      <div style={{ height: 56 }} />

      {/* the argument the names exist to prevent */}
      <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
        <Reveal delay={r(206.22)} x={-26} y={0}>
          <div
            style={{
              padding: "18px 30px",
              borderRadius: "16px 16px 16px 4px",
              background: `${C.panel}cc`,
              border: `1px solid ${C.gray}33`,
              fontFamily: F.mono,
              fontSize: 26,
              color: C.gray,
            }}
          >
            &ldquo;the tool is wrong&rdquo;
          </div>
        </Reveal>

        <Reveal delay={r(207.36)} y={12}>
          <div style={{ display: "flex", gap: 10 }}>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                style={{
                  width: 44,
                  height: 12,
                  borderRadius: 6,
                  background: i === 1 || i === 4 ? C.neon : `${C.gray}33`,
                  boxShadow: i === 1 || i === 4 ? `0 0 14px ${C.neon}88` : "none",
                }}
              />
            ))}
          </div>
        </Reveal>

        <Reveal delay={r(207.54)} x={26} y={0}>
          <div
            style={{
              padding: "18px 30px",
              borderRadius: "16px 16px 4px 16px",
              background: `${C.panel}cc`,
              border: `1px solid ${C.gray}33`,
              fontFamily: F.mono,
              fontSize: 26,
              color: C.gray,
            }}
          >
            &ldquo;no, the tool is fine&rdquo;
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

const StageDetail: React.FC<{
  index: number;
  delay: number;
  items: { text: string; at: number }[];
}> = ({ index, delay, items }) => (
  <Reveal delay={delay} y={16}>
    <div
      style={{
        width: 470,
        padding: 30,
        borderRadius: 18,
        border: `1px solid ${C.neon}66`,
        background: `${C.neon}0D`,
        display: "flex",
        flexDirection: "column",
        gap: 16,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: "50%",
            background: C.neon,
            color: C.bg,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.mono,
            fontSize: 22,
          }}
        >
          {index}
        </div>
        <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>
          {STAGES[index - 1].label}
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((it) => (
          <Reveal key={it.text} delay={it.at} y={8}>
            <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 1 }}>
              {it.text}
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  </Reveal>
);

/** One, two, three — each card and each line landing on the word for it. */
export const StagesOneToThree: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 30, alignItems: "flex-start" }}>
        <StageDetail
          index={1}
          delay={r(209)}
          items={[
            { text: "which rows", at: r(211.82) },
            { text: "which schema", at: r(212.52) },
            { text: "which snapshot", at: r(213.24) },
          ]}
        />
        <StageDetail
          index={2}
          delay={r(214.1)}
          items={[
            { text: "every run", at: r(216.16) },
            { text: "its inputs", at: r(217.04) },
            { text: "its outputs", at: r(217.76) },
          ]}
        />
        <StageDetail
          index={3}
          delay={r(218.56)}
          items={[
            { text: "candidate", at: r(222.38) },
            { text: "staging", at: r(223.42) },
            { text: "live", at: r(224.52) },
            { text: "who approved it", at: r(225.88) },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

/** Four, five, six. Same geometry as the previous scene, so it reads as a continuation. */
export const StagesFourToSix: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <div style={{ display: "flex", gap: 30, alignItems: "flex-start" }}>
        <StageDetail
          index={4}
          delay={r(226.94)}
          items={[
            { text: "scheduled", at: r(229.36) },
            { text: "repeatable", at: r(229.86) },
            { text: "raw data → candidate", at: r(231.54) },
            { text: "nobody types anything", at: r(233.7) },
          ]}
        />
        <StageDetail
          index={5}
          delay={r(235.44)}
          items={[
            { text: "behind an interface", at: r(238.64) },
            { text: "answers requests", at: r(239.62) },
            { text: "under load", at: r(240.6) },
          ]}
        />
        <StageDetail
          index={6}
          delay={r(241.62)}
          items={[
            { text: "drift", at: r(245.86) },
            { text: "regressions", at: r(246.6) },
            { text: "latency", at: r(247.42) },
            { text: "cost anomalies", at: r(248.76) },
          ]}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The rail with nothing lit, because the useful question is which one hurts
 * and the film cannot answer that for anybody. The coverage strip underneath
 * is deliberately uneven and unlabelled — it says "no column is full", which
 * is the entire claim, and stops there.
 */
export const WhichStageHurtsMost: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <StageRail stages={STAGES} delay={r(250.26)} stagger={5} width={1560} />

      <div style={{ height: 74 }} />

      <div style={{ display: "flex", gap: 24 }}>
        {[0.75, 0.55, 0.62, 0.4, 0.7, 0.35].map((h, i) => (
          <Reveal key={i} delay={r(252.34 + i * 0.09)} y={12}>
            <div
              style={{
                width: 220,
                height: 90,
                borderRadius: 12,
                background: `${C.panel}88`,
                border: `1px solid ${C.gray}22`,
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: 0,
                  width: "100%",
                  height: `${h * 100}%`,
                  background: `linear-gradient(180deg, ${C.neon}44, ${C.neon}11)`,
                  borderTop: `2px solid ${C.neon}88`,
                }}
              />
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal delay={r(253.24)} y={10} style={{ marginTop: 18 }}>
        <Mono size={19} color={`${C.gray}99`}>
          one tool, six stages — schematic coverage, not a benchmark
        </Mono>
      </Reveal>

      <Reveal delay={r(259.26)} y={16} style={{ marginTop: 54 }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 46,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.8),
          }}
        >
          Which stage hurts most right now?
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Everyone starts where the work is visible. */
export const TeamsStartAtFive: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={centre}>
      <Kicker delay={r(262.18)} accent={C.danger}>
        The failure pattern
      </Kicker>

      <div style={{ height: 60 }} />

      <StageRail
        stages={STAGES}
        delay={r(263.4)}
        stagger={4}
        active={4}
        activeAt={r(264.14)}
        width={1560}
      />

      <div style={{ height: 70 }} />

      <div style={{ display: "flex", gap: 20 }}>
        <Chip delay={r(265.92)} accent={C.qwen} size={28}>
          the visible one
        </Chip>
        <Chip delay={r(268.02)} accent={C.qwen} size={28}>
          feels like engineering
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/**
 * A deployment path standing on two stages that were never built. The pillars
 * are drawn as outlines with nothing inside them, which is the difference
 * between "we skipped this" and "this is empty".
 */
export const NothingToRollBackTo: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const collapse = interpolate(frame, [r(276.26), r(277.2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={centre}>
      <Reveal delay={r(270.26)} y={20}>
        <div
          style={{
            width: 900,
            padding: "30px 0",
            borderRadius: 18,
            border: `1px solid ${collapse > 0.5 ? C.danger : C.neon}aa`,
            background: `${collapse > 0.5 ? C.danger : C.neon}12`,
            boxShadow: collapse > 0.5 ? glow(C.danger, 0.8) : glow(C.neon, 0.7),
            textAlign: "center",
            fontFamily: F.bold,
            fontSize: 44,
            color: collapse > 0.5 ? C.danger : C.white,
          }}
        >
          a beautiful deployment path
        </div>
      </Reveal>

      <div style={{ height: 34 }} />

      <div style={{ display: "flex", gap: 90 }}>
        {[
          { label: "experiments nobody logged", at: 271.98 },
          { label: "data nobody versioned", at: 273.9 },
        ].map((p) => (
          <Reveal key={p.label} delay={r(p.at)} y={16}>
            <div
              style={{
                width: 380,
                height: 210,
                borderRadius: 14,
                border: `1px dashed ${C.danger}66`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                padding: 24,
                fontFamily: F.regular,
                fontSize: 26,
                color: C.gray,
              }}
            >
              {p.label}
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ height: 46 }} />

      <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: collapse }}>
        <Icon name="alert" size={34} color={C.danger} />
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 30,
            letterSpacing: 3,
            color: C.danger,
          }}
        >
          no history to roll back into
        </div>
      </div>
    </AbsoluteFill>
  );
};
