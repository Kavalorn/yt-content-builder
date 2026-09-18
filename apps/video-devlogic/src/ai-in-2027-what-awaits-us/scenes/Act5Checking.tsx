import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Mono, Sub } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { DotGrid } from "../components/DotGrid";
import { ScenarioTag } from "../components/ScenarioTag";
import { Struck } from "../components/Struck";
import { rel, type SceneComponent } from "../timeline";

const centre: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

const stroke = (color: string) => ({
  fill: "none" as const,
  stroke: color,
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

/** Two copies of one model, arguing. */
const DebateGlyph: React.FC<{ color: string }> = ({ color }) => (
  <svg width={150} height={80} viewBox="0 0 60 32" {...stroke(color)}>
    <circle cx="9" cy="16" r="7" />
    <circle cx="51" cy="16" r="7" />
    <path d="M18 12h24M42 12l-4-3M42 12l-4 3" />
    <path d="M42 21H18M18 21l4-3M18 21l4 3" />
  </svg>
);

/** A small model watching a large one. */
const SupervisionGlyph: React.FC<{ color: string }> = ({ color }) => (
  <svg width={150} height={80} viewBox="0 0 60 32" {...stroke(color)}>
    <circle cx="30" cy="7" r="4.5" />
    <rect x="17" y="19" width="26" height="11" rx="3" />
    <path d="M30 12v6M27 15l3 3 3-3" />
  </svg>
);

/** A reading taken from inside, not from the answer. */
const ProbeGlyph: React.FC<{ color: string }> = ({ color }) => (
  <svg width={150} height={80} viewBox="0 0 60 32" {...stroke(color)}>
    <rect x="12" y="6" width="26" height="20" rx="3" />
    <path d="M25 6v20M19 11v10M31 11v10" opacity={0.5} />
    <path d="M38 16h14" strokeDasharray="3 3" opacity={0.45} />
    <path d="M25 16h20M45 16l-4-3M45 16l-4 3" />
  </svg>
);

/** A room that looks unwatched. */
const HoneypotGlyph: React.FC<{ color: string }> = ({ color }) => (
  <svg width={150} height={80} viewBox="0 0 60 32" {...stroke(color)}>
    <rect x="8" y="6" width="30" height="20" rx="3" />
    <path d="M44 10c4 3 6 5 6 6s-2 3-6 6c-4-3-6-5-6-6s2-3 6-6Z" />
    <circle cx="44" cy="16" r="2" />
    <path d="M12 26 34 6" opacity={0.35} strokeDasharray="3 3" />
  </svg>
);

/** The four empty slots, before anything is in them. */
export const HowYouCheck: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 50 }}>
      <ScenarioTag when="2027" delay={0} accent={C.qwen} />
      <Kicker delay={r(296.7)}>how the lab checks it</Kicker>

      <div style={{ display: "flex", gap: 26 }}>
        {["01", "02", "03", "04"].map((n, i) => (
          <Reveal key={n} delay={r(297.6) + i * 8} y={18}>
            <div
              style={{
                width: 300,
                height: 210,
                borderRadius: 18,
                border: `1px dashed ${C.neon}55`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.mono,
                fontSize: 40,
                letterSpacing: 4,
                color: `${C.neon}66`,
              }}
            >
              {n}
            </div>
          </Reveal>
        ))}
      </div>

      <Sub delay={r(300.6)} size={28} color={C.gray}>
        every one of these is a technique that exists today
      </Sub>
    </AbsoluteFill>
  );
};

const TestCard: React.FC<{
  index: string;
  title: string;
  glyph: React.ReactNode;
  delay: number;
}> = ({ index, title, glyph, delay }) => (
  <Panel
    delay={delay}
    accent={C.neon}
    active
    padding={30}
    width={620}
    style={{ gap: 14, minHeight: 230 }}
  >
    <Mono size={20} color={`${C.neon}aa`}>
      {index}
    </Mono>
    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
      {glyph}
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 34,
          lineHeight: 1.15,
          color: C.white,
        }}
      >
        {title}
      </div>
    </div>
  </Panel>
);

/** The four checks, each landing on the sentence that describes it. */
export const FourTests: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ ...centre, gap: 26 }}>
      <ScenarioTag when="2027" delay={0} accent={C.qwen} />

      <div style={{ display: "flex", gap: 26 }}>
        <TestCard
          index="01"
          title="two copies, made to argue"
          glyph={<DebateGlyph color={C.neon} />}
          delay={r(303.7)}
        />
        <TestCard
          index="02"
          title="a weaker model supervising a stronger one"
          glyph={<SupervisionGlyph color={C.neon} />}
          delay={r(306.9)}
        />
      </div>
      <div style={{ display: "flex", gap: 26 }}>
        <TestCard
          index="03"
          title="probes that read the internals, not the answer"
          glyph={<ProbeGlyph color={C.neon} />}
          delay={r(310.2)}
        />
        <TestCard
          index="04"
          title="rooms built to look unobserved"
          glyph={<HoneypotGlyph color={C.neon} />}
          delay={r(315.2)}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The finding, and why it is worse than the obvious one: two different causes
 * produce the same mark on the same test, so the test cannot separate them.
 */
export const TheVerdict: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const both = frame >= r(327.5);

  return (
    <AbsoluteFill style={{ ...centre, gap: 56 }}>
      <ScenarioTag when="2027" delay={0} accent={C.qwen} />

      <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
        <Struck at={r(322.6)} color={C.gray} to={0.24}>
          <Panel delay={r(321.6)} accent={C.gray} padding={34} width={430}>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 40,
                letterSpacing: 2,
                color: C.gray,
                textAlign: "center",
              }}
            >
              THE MODEL LIES
            </div>
          </Panel>
        </Struck>

        <Panel delay={r(324.5)} accent={C.qwen} active padding={34} width={620}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 40,
              lineHeight: 1.15,
              color: C.qwen,
              textAlign: "center",
              textShadow: textGlow(C.qwen, 0.7),
            }}
          >
            THE MODEL AIMS AT WHAT LOOKS GOOD
          </div>
        </Panel>
      </div>

      {both ? (
        <Reveal delay={r(327.7)} y={18}>
          <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {["cause A", "cause B"].map((c) => (
                <div
                  key={c}
                  style={{
                    padding: "12px 26px",
                    borderRadius: 8,
                    border: `1px solid ${C.gray}66`,
                    fontFamily: F.mono,
                    fontSize: 22,
                    color: C.gray,
                  }}
                >
                  {c}
                </div>
              ))}
            </div>
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>
              →
            </span>
            <div
              style={{
                padding: "26px 40px",
                borderRadius: 10,
                border: `1px solid ${C.neon}66`,
                fontFamily: F.regular,
                fontSize: 28,
                color: C.white,
              }}
            >
              the same test
            </div>
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>
              →
            </span>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "26px 40px",
                borderRadius: 10,
                background: `${C.neon}12`,
                border: `1px solid ${C.neon}`,
              }}
            >
              <Icon name="check" size={34} color={C.neon} />
              <span
                style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}
              >
                PASS
              </span>
            </div>
          </div>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * The building tightens. Three people leave for three different reasons, drawn
 * as icons rather than captions — and the one who stays is the violet from
 * act 3, which is the entire punchline of the sentence.
 */
export const Clearance: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const cleared = frame >= r(335.5);
  const removals = [
    { index: 2, icon: "globe" as const, at: r(339.7) },
    { index: 5, icon: "users" as const, at: r(340.7) },
    { index: 9, icon: "shield" as const, at: r(341.9) },
  ];
  const spy = frame >= r(345.5);

  return (
    <AbsoluteFill style={{ ...centre, gap: 54 }}>
      <ScenarioTag when="May 2027" delay={r(335.4)} accent={C.qwen} />
      <Kicker delay={r(331.7)} accent={C.gray}>
        everyone who touches the model
      </Kicker>

      <div style={{ display: "flex", gap: 18 }}>
        {Array.from({ length: 12 }).map((_, i) => {
          const removal = removals.find((x) => x.index === i);
          const out = removal ? frame >= removal.at : false;
          const isSpy = spy && i === 7;
          const color = isSpy ? C.minimax : out ? C.danger : C.neon;
          return (
            <Reveal key={i} delay={r(331.9) + i * 3} y={16}>
              <div
                style={{
                  width: 116,
                  height: 168,
                  borderRadius: 12,
                  padding: 14,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: isSpy ? `${C.minimax}18` : "rgba(42,50,58,0.55)",
                  border: `1px solid ${out ? `${C.danger}88` : `${color}77`}`,
                  boxShadow: isSpy ? glow(C.minimax, 0.8) : "none",
                  opacity: out ? 0.35 : 1,
                  translate: `0px ${out ? 34 : 0}px`,
                }}
              >
                <Icon name="users" size={44} color={out ? C.gray : color} />
                {out && removal ? (
                  <Icon name={removal.icon} size={26} color={C.danger} />
                ) : (
                  <Icon
                    name={cleared ? "lock" : "unlock"}
                    size={26}
                    color={cleared ? color : `${C.gray}88`}
                  />
                )}
              </div>
            </Reveal>
          );
        })}
      </div>

      <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
        {cleared ? (
          <Chip delay={r(335.6)} accent={C.neon} size={26}>
            security clearance required
          </Chip>
        ) : null}
        {spy ? (
          <Chip delay={r(345.6)} accent={C.minimax} size={26} solid>
            one of them is still theirs
          </Chip>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

/** Two strands and three rungs — a fine-tune target, drawn, not photographed. */
const HelixGlyph: React.FC<{ color: string }> = ({ color }) => (
  <svg width={70} height={70} viewBox="0 0 24 24" {...stroke(color)}>
    <path d="M7 2c10 5-10 15 0 20" />
    <path d="M17 2C7 7 27 17 17 22" />
    <path d="M8.6 6h6.8M8 12h8M8.6 18h6.8" opacity={0.6} />
  </svg>
);

/** The product ships, and someone outside points it at biology. */
export const AgiShips: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const cheap = interpolate(frame, [r(354.9), r(356)], [1, 0.1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...centre, gap: 44 }}>
      <ScenarioTag when="July 2027" delay={r(349.4)} accent={C.qwen} />

      <Reveal delay={r(352.2)} y={16}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            padding: "20px 44px",
            borderRadius: 14,
            background: `${C.qwen}14`,
            border: `1px solid ${C.qwen}`,
            boxShadow: glow(C.qwen, 0.7),
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 56,
              letterSpacing: 6,
              color: C.qwen,
              textShadow: textGlow(C.qwen, 1),
            }}
          >
            AGI
          </span>
          <Mono size={22} color={C.gray}>
            DECLARED BY THE COMPANY, IN ITS OWN WORDS
          </Mono>
        </div>
      </Reveal>

      <div style={{ display: "flex", gap: 60, alignItems: "flex-end" }}>
        <div style={{ width: 620 }}>
          <Mono size={21} color={C.gray} style={{ marginBottom: 12 }}>
            PRICE OF THE VERSION EVERYONE GETS
          </Mono>
          <div
            style={{
              height: 44,
              borderRadius: 6,
              background: `${C.gray}22`,
              border: `1px solid ${C.gray}55`,
              marginBottom: 12,
            }}
          />
          <div
            style={{
              height: 44,
              width: `${cheap * 100}%`,
              borderRadius: 6,
              background: `linear-gradient(90deg, ${C.qwen}77, ${C.qwen}33)`,
              border: `1px solid ${C.qwen}`,
            }}
          />
          <Mono size={22} color={C.qwen} style={{ marginTop: 12 }}>
            TEN TIMES CHEAPER
          </Mono>
        </div>

        <Sub delay={r(356.8)} size={27} align="left" color={C.gray} style={{ width: 480 }}>
          still ahead of the average person on the company's own payroll
        </Sub>
      </div>

      {frame >= r(360.3) ? (
        <Reveal delay={r(360.4)} y={18}>
          <Panel delay={0} accent={C.danger} active padding={30} width={1180}>
            <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
              <HelixGlyph color={C.danger} />
              <div>
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 40,
                    color: C.white,
                    lineHeight: 1.2,
                  }}
                >
                  “scarily effective”
                </div>
                <Mono size={22} color={C.gray} style={{ marginTop: 8 }}>
                  — OUTSIDE EVALUATORS, AFTER FINE-TUNING THE CHEAP MODEL ON
                  BIOLOGY
                </Mono>
              </div>
            </div>
          </Panel>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};

/**
 * The two public numbers of that month, deliberately kept on one line: they
 * are not a contradiction, they are the same population.
 */
export const DistrustAndUse: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const bar = interpolate(frame, [r(368.6), r(369.9)], [0, 0.35], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const joined = frame >= r(374.7);

  return (
    <AbsoluteFill style={{ ...centre, gap: 50 }}>
      <ScenarioTag when="July 2027" delay={0} accent={C.qwen} />

      <div style={{ display: "flex", gap: 90, alignItems: "center" }}>
        <div style={{ width: 700 }}>
          <Mono size={21} color={C.gray} style={{ marginBottom: 16 }}>
            PUBLIC APPROVAL OF THE COMPANY
          </Mono>
          <div style={{ position: "relative", height: 90 }}>
            <div
              style={{
                position: "absolute",
                left: "50%",
                top: 0,
                bottom: 0,
                width: 2,
                background: `${C.gray}88`,
              }}
            />
            <div
              style={{
                position: "absolute",
                right: "50%",
                top: 18,
                height: 54,
                width: `${bar * 100}%`,
                background: `linear-gradient(270deg, ${C.gray}66, ${C.gray}22)`,
                borderLeft: `3px solid ${C.white}`,
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 24,
                fontFamily: F.bold,
                fontSize: 46,
                color: C.white,
                opacity: bar > 0.3 ? 1 : 0,
              }}
            >
              −35%
            </div>
          </div>
        </div>

        <div>
          <DotGrid
            cols={10}
            rows={1}
            lit={1}
            litFirst
            litAt={r(371.6)}
            glyph="person"
            litColor={C.qwen}
            dimColor={C.gray}
            size={54}
            gap={14}
            delay={r(370.6)}
            stagger={2}
            label="AMERICANS · ONE OF THEM CALLS AN AI A CLOSE FRIEND"
          />
        </div>
      </div>

      {joined ? (
        <Reveal delay={r(374.8)} y={14}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "16px 36px",
              borderRadius: 999,
              border: `1px solid ${C.gray}77`,
            }}
          >
            <Icon name="users" size={30} color={C.gray} />
            <span
              style={{
                fontFamily: F.regular,
                fontSize: 30,
                letterSpacing: 1,
                color: C.white,
              }}
            >
              the same people, in the same month
            </span>
          </div>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};
