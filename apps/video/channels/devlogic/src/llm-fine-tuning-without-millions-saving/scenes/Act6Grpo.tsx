import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BranchFork } from "../../shared/BranchFork";
import { BulletList } from "../../shared/BulletList";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** Reasoning distillation, framed against the old way: imitation vs. search. */
export const TitleAndSftRl: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
    <Kicker delay={off(0.2)}>Reasoning distillation</Kicker>
    <div style={{ height: 20 }} />
    <Title delay={off(0.8)} size={40} align="left">
      Inspired by DeepSeek R1
    </Title>
    <div style={{ height: 40 }} />
    <SplitCompare
      delay={off(9.4)}
      centerGlyph={<span style={{ fontFamily: F.bold, fontSize: 36, color: C.gray }}>vs</span>}
      left={
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: F.bold, fontSize: 38, color: C.gray, marginBottom: 16 }}>
            Supervised
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>
            imitates fixed reference text
          </div>
        </div>
      }
      right={
        <div style={{ textAlign: "center" }}>
          <div
            style={{ fontFamily: F.bold, fontSize: 38, color: C.neon, marginBottom: 16, textShadow: textGlow(C.neon, 0.7) }}
          >
            Reinforcement
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 26, color: C.white }}>
            searches for reasoning paths via rewards
          </div>
        </div>
      }
    />
  </AbsoluteFill>
);

/** PPO's critic doubles the bill; GRPO removes it entirely. */
export const PpoToGrpo: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
    <BranchFork
      delay={off(0.2)}
      trunk={{ label: "Reinforcement learning training" }}
      branches={[
        { label: "PPO", sub: "+ critic model, 2× VRAM", accent: C.danger },
        { label: "GRPO", sub: "no critic model", accent: C.neon },
      ]}
      active={1}
      activeAt={off(8.7)}
      width={1000}
    />
  </AbsoluteFill>
);

/** One prompt, several sampled responses, scored against each other. */
export const GroupSampling: SceneComponent = () => {
  const frame = useCurrentFrame();
  const promptIn = interpolate(frame, [off(0.2), off(0.2) + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const scores = [72, 40, 88, 55, 20, 65];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 26,
          color: C.white,
          opacity: promptIn,
          marginBottom: 40,
          padding: "16px 30px",
          borderRadius: 10,
          border: `1px solid ${C.neon}66`,
          background: C.panelSoft,
        }}
      >
        one prompt
      </div>
      <div style={{ display: "flex", gap: 22 }}>
        {scores.map((s, i) => {
          const d = off(2.6) + i * 5;
          const e = interpolate(frame, [d, d + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          return (
            <div
              key={i}
              style={{
                width: 130,
                height: 130,
                borderRadius: 12,
                background: `${C.neon}${Math.round((s / 100) * 60 + 15)
                  .toString(16)
                  .padStart(2, "0")}`,
                border: `1px solid ${C.neon}88`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: e,
                transform: `translateY(${(1 - e) * 20}px)`,
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 26, color: C.white }}>{s}</span>
            </div>
          );
        })}
      </div>
      <div style={{ height: 34 }} />
      <Reveal delay={off(7.4)}>
        <Sub size={30} color={C.gray}>
          Four to eight responses, scored relative to one another.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The reward rules themselves: what earns points, what loses them. */
export const RewardRules: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>Deterministic, programmatic rewards</Kicker>
    <div style={{ height: 40 }} />
    <BulletList
      delay={off(1.6)}
      stagger={12}
      size={36}
      items={[
        {
          text: "Reasoning inside structured thought tags",
          icon: <Icon name="check" size={28} color={C.neon} />,
        },
        {
          text: "Final answer matches the exact ground truth",
          icon: <Icon name="check" size={28} color={C.neon} />,
        },
        {
          text: "Violates formatting rules",
          icon: <Icon name="cross" size={28} color={C.danger} />,
          muted: true,
        },
      ]}
    />
  </AbsoluteFill>
);

/** The bottom line: what GRPO plus QLoRA does to reinforcement learning cost. */
export const MemorySavings: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>8B model · 20,000-token context</Kicker>
    <div style={{ height: 40 }} />
    <BarCompare
      delay={off(1.2)}
      stagger={14}
      max={520}
      items={[
        { label: "Classical RL (PPO)", value: 520, display: "500+ GB", accent: C.danger },
        { label: "GRPO + QLoRA", value: 54, display: "54 GB", accent: C.neon },
      ]}
    />
    <div style={{ height: 50 }} />
    <Reveal delay={off(11.5)} style={{ boxShadow: glow(C.neon, 0.3) }}>
      <Sub size={30} color={C.white}>
        A 90% reduction in reinforcement learning memory demand.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);
