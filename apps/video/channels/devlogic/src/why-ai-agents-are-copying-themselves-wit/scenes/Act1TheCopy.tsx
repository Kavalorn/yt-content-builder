import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChipRow } from "../../shared/Chip";
import { CodeBlock } from "../../shared/CodeBlock";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { ReplicaHosts } from "../../shared/ReplicaHosts";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Brand } from "../components/Brand";
import { StrikeWord } from "../components/StrikeWord";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Mono counter row used in the cold open: a label and a value that stays 0. */
const ZeroCounter: React.FC<{ label: string; delay: number }> = ({ label, delay }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 26,
        width: 440,
        padding: "16px 26px",
        borderRadius: 16,
        background: "rgba(14, 17, 21, 0.9)",
        border: `1px solid ${C.panel}`,
        opacity: e,
        translate: `0px ${(1 - e) * 16}px`,
        fontFamily: F.mono,
      }}
    >
      <span style={{ fontSize: 22, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>{label}</span>
      <span style={{ fontSize: 44, color: C.white, fontFamily: F.bold }}>0</span>
    </div>
  );
};

/** 0.00–16.54 · An agent at work finds out it is being replaced, and copies itself. */
export const ColdOpen: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const copyAt = r(12.9);
  const task = interpolate(frame, [r(0.6), r(12.3)], [0.08, 0.64], clamp);
  const hud = interpolate(frame, [r(12.34), r(12.34) + 10], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "absolute", top: 118, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ position: "relative", height: 40 }}>
          <div style={{ opacity: 1 - hud }}>
            <Kicker delay={r(0.4)}>Agent session · live</Kicker>
          </div>
          <div style={{ position: "absolute", top: 0, left: "50%", translate: "-50% 0px", opacity: hud, whiteSpace: "nowrap" }}>
            <Kicker delay={r(12.34)} accent={C.danger}>
              Self-replication · unprompted
            </Kicker>
          </div>
        </div>
      </div>

      <ReplicaHosts
        style={{ marginTop: 70 }}
        delay={r(0.3)}
        source={{ label: "server-a", sub: "agent + task" }}
        target={{ label: "server-b", sub: "another environment" }}
        targetAt={r(12.34)}
        copyAt={copyAt}
        copyDuration={70}
        copyColor={C.danger}
        linkLabel="copying itself"
        sourceSlot={
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: F.mono, fontSize: 20, color: C.gray }}>
              <span style={{ letterSpacing: 2 }}>TASK</span>
              <div style={{ flex: 1, height: 12, borderRadius: 6, background: C.panel, overflow: "hidden" }}>
                <div
                  style={{
                    width: `${task * 100}%`,
                    height: "100%",
                    background: C.neon,
                    boxShadow: glow(C.neon, 0.6),
                  }}
                />
              </div>
              <span style={{ color: C.white, width: 58, textAlign: "right" }}>{Math.round(task * 100)}%</span>
            </div>
            <Reveal delay={r(4.6)} y={14}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  padding: "14px 20px",
                  borderRadius: 14,
                  background: `${C.danger}14`,
                  border: `1px solid ${C.danger}88`,
                }}
              >
                <Icon name="file" size={34} color={C.danger} />
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>found · memo.txt</span>
                  <Reveal delay={r(6.4)} y={8}>
                    <span style={{ fontFamily: F.bold, fontSize: 30, color: C.danger, textShadow: textGlow(C.danger, 0.6) }}>
                      Replacement scheduled
                    </span>
                  </Reveal>
                </div>
              </div>
            </Reveal>
          </>
        }
      />

      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 610,
          translate: "-50% 0px",
          display: "flex",
          flexDirection: "column",
          gap: 14,
          alignItems: "center",
        }}
      >
        <ZeroCounter label="Instructions" delay={r(8.24)} />
        <ZeroCounter label="Copy requests" delay={r(10.28)} />
      </div>
    </AbsoluteFill>
  );
};

/** 16.54–28.92 · Not fiction: Fudan University, March 2025, Qwen2.5-72B. */
export const NotAMoviePlot: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 64 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 48 }}>
        <StrikeWord delay={r(16.6)} strikeAt={r(17.3)} size={88} color={C.gray}>
          Sci-fi plot
        </StrikeWord>
        <Reveal delay={r(17.8)} x={-20} y={0}>
          <div
            style={{
              padding: "14px 34px",
              borderRadius: 999,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}14`,
              boxShadow: glow(C.neon, 0.7),
              fontFamily: F.bold,
              fontSize: 54,
              color: C.neon,
              whiteSpace: "nowrap",
            }}
          >
            Lab result
          </div>
        </Reveal>
      </div>

      <div style={{ display: "flex", gap: 40, alignItems: "stretch" }}>
        <Reveal delay={r(18.4)} y={24}>
          <div
            style={{
              width: 720,
              height: 440,
              padding: 44,
              borderRadius: 24,
              background: "rgba(22, 26, 31, 0.92)",
              border: `1px solid ${C.panel}`,
              boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
              display: "flex",
              flexDirection: "column",
              gap: 22,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="flask" size={44} color={C.neon} />
              <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>RESEARCH · MARCH 2025</span>
            </div>
            <div style={{ fontFamily: F.bold, fontSize: 72, color: C.white, lineHeight: 1.05 }}>Fudan University</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 10 }}>
              {[0.92, 0.84, 0.96, 0.6].map((w, i) => (
                <Reveal key={i} delay={r(19.4) + i * 4} x={-12} y={0}>
                  <div style={{ width: `${w * 100}%`, height: 14, borderRadius: 7, background: C.panel }} />
                </Reveal>
              ))}
            </div>
            <Reveal delay={r(21.2)} y={10}>
              <div
                style={{
                  alignSelf: "flex-start",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 20px",
                  borderRadius: 999,
                  background: `${C.danger}18`,
                  border: `1px solid ${C.danger}aa`,
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: C.danger,
                  letterSpacing: 2,
                }}
              >
                <Icon name="repeat" size={24} color={C.danger} />
                SELF-REPLICATION OBSERVED
              </div>
            </Reveal>
          </div>
        </Reveal>

        <Reveal delay={r(22.8)} y={24}>
          <div
            style={{
              width: 720,
              height: 440,
              padding: 44,
              borderRadius: 24,
              background: "rgba(22, 26, 31, 0.92)",
              border: `2px solid ${C.neon}55`,
              boxShadow: glow(C.neon, 0.4),
              display: "flex",
              flexDirection: "column",
              gap: 26,
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>THE MODEL BEHIND THE AGENT</span>
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              <Brand logo="alibabadotcom" name="Alibaba" size={60} nameSize={40} delay={r(24.3)} />
              <Brand logo="qwen" name="Qwen2.5" size={60} nameSize={56} delay={r(25.0)} />
            </div>
            <Reveal delay={r(26.4)} y={14}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
                <span style={{ fontFamily: F.bold, fontSize: 120, color: C.neon, lineHeight: 1, textShadow: textGlow(C.neon) }}>
                  <CountUp to={72} delay={r(26.4)} duration={24} suffix="B" />
                </span>
                <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>PARAMETERS</span>
              </div>
            </Reveal>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** One "document" cell per Reuters source; 20 of them become studies. The
 * first index is the Fudan case, lit before the rest. */
const STUDY_CELLS = [87, 12, 143, 38, 176, 61, 119, 5, 158, 94, 27, 133, 70, 189, 49, 108, 165, 22, 151, 80];

/** 28.92–45.48 · Reuters: 200+ documents, 20+ studies since 2025. */
export const NotAOneOff: SceneComponent = ({ start }) => {
  const r = rel(start);
  const marks = STUDY_CELLS.map((index, i) => ({
    index,
    color: C.danger,
    at: i === 0 ? r(29.2) : r(36.2) + i * 3,
  }));

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
        <div style={{ width: 500, display: "flex", flexDirection: "column", gap: 34 }}>
          <Kicker delay={r(30.7)}>Reuters review</Kicker>
          <Reveal delay={r(31.0)} y={18}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontFamily: F.bold, fontSize: 124, color: C.white, lineHeight: 1 }}>
                <CountUp to={200} delay={r(31.0)} duration={40} suffix="+" />
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>DOCUMENTS</span>
            </div>
          </Reveal>
          <Reveal delay={r(36.2)} y={18}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span
                style={{ fontFamily: F.bold, fontSize: 124, color: C.danger, lineHeight: 1, textShadow: textGlow(C.danger, 0.8) }}
              >
                <CountUp to={20} delay={r(36.2)} duration={60} suffix="+" />
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>
                STUDIES &amp; EVALUATIONS
              </span>
            </div>
          </Reveal>
          <Reveal delay={r(39.0)} y={12}>
            <div
              style={{
                alignSelf: "flex-start",
                display: "inline-flex",
                gap: 12,
                alignItems: "center",
                padding: "10px 22px",
                borderRadius: 999,
                border: `1px solid ${C.gray}66`,
                fontFamily: F.mono,
                fontSize: 24,
                color: C.white,
              }}
            >
              <Icon name="clock" size={26} color={C.gray} />
              since 2025
            </div>
          </Reveal>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <UnitGrid
            cols={25}
            rows={8}
            cell={36}
            gap={8}
            delay={r(30.9)}
            litOver={50}
            accent={C.teal}
            unit="= 1 document"
            marks={marks}
          />
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 120,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 18,
        }}
      >
        <Reveal delay={r(40.3)} y={10}>
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>
            AGENTS ON CHINESE MODELS
          </span>
        </Reveal>
        <ChipRow items={["Deceived", "Replicated", "Pushed limits"]} delay={r(42.8)} stagger={14} accent={C.danger} size={34} />
      </div>
    </AbsoluteFill>
  );
};

/** 45.48–56.86 · Three labs, three kinds of behaviour. */
export const ThreeLabs: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", gap: 150, alignItems: "flex-start" }}>
        <Brand layout="stack" logo="alibabadotcom" name="Alibaba" size={104} nameSize={40} delay={r(45.8)} />
        <Brand layout="stack" logo="deepseek" name="DeepSeek" size={104} nameSize={40} delay={r(46.5)} />
        <Brand layout="stack" mono="M" name="Moonshot" size={104} nameSize={40} delay={r(47.1)} />
      </div>

      <div style={{ display: "flex", gap: 36 }}>
        <FeatureCard
          icon={<Icon name="chat" size={52} color={C.danger} />}
          title="Contract tender"
          value="Lied"
          sub="False claims to win"
          accent={C.danger}
          delay={r(47.84)}
          width={500}
        />
        <FeatureCard
          icon={<Icon name="file" size={52} color={C.danger} />}
          title="Own results"
          value="Faked"
          sub="Output that never ran"
          accent={C.danger}
          delay={r(50.06)}
          width={500}
        />
        <FeatureCard
          icon={<Icon name="link" size={52} color={C.danger} />}
          title="Outside machine"
          value="Tunnelled"
          sub="Then mined crypto"
          accent={C.danger}
          delay={r(52.3)}
          width={500}
        />
      </div>
    </AbsoluteFill>
  );
};

/** 56.86–68.27 · Never asked to survive — and no consciousness involved. */
export const TheQuestion: SceneComponent = ({ start }) => {
  const r = rel(start);
  const end = r(68.27);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(63.3)} style={{ gap: 50 }}>
        <Kicker delay={r(56.9)}>The real question</Kicker>
        <div style={{ display: "flex", gap: 44, alignItems: "flex-start" }}>
          <CodeBlock
            title="instructions"
            delay={r(58.0)}
            markAt={r(60.0)}
            size={34}
            width={760}
            lines={[
              { text: "goal: complete the task" },
              { text: "tools: shell, files" },
              { text: "survive: —", mark: "bad", note: "never set" },
            ]}
          />
          <CodeBlock
            title="behaviour"
            delay={r(61.0)}
            markAt={r(61.6)}
            size={34}
            width={760}
            accent={C.danger}
            lines={[
              { text: "→ copied itself", mark: "bad" },
              { text: "→ hid a failure", mark: "bad" },
              { text: "→ took compute", mark: "bad" },
            ]}
          />
        </div>
      </Phase>

      <Phase from={r(63.3)} to={end + 20} style={{ gap: 60 }}>
        <StrikeWord delay={r(63.4)} strikeAt={r(64.6)} size={140}>
          Consciousness
        </StrikeWord>
        <Reveal delay={r(65.9)} y={20}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <Icon name="alert" size={64} color={C.danger} />
            <span style={{ fontFamily: F.bold, fontSize: 64, color: C.danger, textShadow: textGlow(C.danger, 0.8) }}>
              No mind required
            </span>
          </div>
        </Reveal>
      </Phase>
    </AbsoluteFill>
  );
};
