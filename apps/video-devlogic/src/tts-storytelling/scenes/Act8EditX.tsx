import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Sub, Title } from "../../shared/Type";
import { Waveform } from "../../shared/Waveform";
import { C, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** Setup — including the licence claim we come back to in act 10. */
export const EditorSetup: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Title delay={off(0.3)} size={62} align="left">
      Step-Audio-EditX
    </Title>
    <div style={{ height: 26 }} />
    <Reveal delay={off(4.4)} y={18}>
      <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
        <span style={{ fontFamily: F.mono, fontSize: 32, color: C.gray }}>3B · StepFun</span>
        <Chip accent={C.qwen} size={28}>
          repository says Apache 2.0
        </Chip>
      </div>
    </Reveal>
    <div style={{ height: 50 }} />
    <Reveal delay={off(11.3)}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 34,
          color: C.qwen,
          textShadow: textGlow(C.qwen, 0.7),
        }}
      >
        remember that — it is not what it looks like
      </div>
    </Reveal>
  </AbsoluteFill>
);

/** Generator versus editor, as two different loops. */
export const ItIsEditing: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <div style={{ display: "flex", gap: 40 }}>
      <Reveal delay={off(1.4)} y={22}>
        <div
          style={{
            width: 560,
            padding: 38,
            borderRadius: 16,
            background: C.panelSoft,
            border: `1px solid ${C.panel}`,
          }}
        >
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>every other model</div>
          <div style={{ height: 20 }} />
          <span style={{ fontFamily: F.regular, fontSize: 32, color: C.white, lineHeight: 1.4 }}>
            line 40 is wrong → regenerate line 40 → pray it still matches
          </span>
        </div>
      </Reveal>
      <Reveal delay={off(9.0)} y={22}>
        <div
          style={{
            width: 560,
            padding: 38,
            borderRadius: 16,
            background: `${C.neon}12`,
            border: `1px solid ${C.neon}66`,
            boxShadow: glow(C.neon, 0.5),
          }}
        >
          <div style={{ fontFamily: F.mono, fontSize: 26, color: C.neon }}>this one</div>
          <div style={{ height: 20 }} />
          <span style={{ fontFamily: F.regular, fontSize: 32, color: C.white, lineHeight: 1.4 }}>
            same voice, same take, different emotion
          </span>
        </div>
      </Reveal>
    </div>
    <div style={{ height: 44 }} />
    <Reveal delay={off(11.8)}>
      <Sub size={42} color={C.white}>
        It takes existing audio and changes it.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** The parts of a performance that used to be unavailable at all. */
export const Paralinguistics: SceneComponent = () => {
  const items = [
    { label: "breathing", at: 2.8 },
    { label: "laughter", at: 3.3 },
    { label: "hesitation", at: 3.8 },
    { label: "a surprised intake", at: 4.8 },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Kicker delay={off(0.2)}>Paralinguistics, directly controlled</Kicker>
      <div style={{ height: 46 }} />
      <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
        {items.map((it) => (
          <Reveal key={it.label} delay={off(it.at)} y={18}>
            <div
              style={{
                padding: "22px 30px",
                borderRadius: 999,
                background: `${C.neon}14`,
                border: `1px solid ${C.neon}66`,
                fontFamily: F.mono,
                fontSize: 34,
                color: C.white,
              }}
            >
              {it.label}
            </div>
          </Reveal>
        ))}
      </div>
      <div style={{ height: 50 }} />
      <Reveal delay={off(7.1)}>
        <Sub size={40} color={C.white}>
          What separates a narrator from a reader.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The new loop: generate once, repair three lines. */
export const FixThreeLines: SceneComponent = () => {
  const lines = [0, 1, 2, 3, 4, 5, 6, 7];
  const bad = [2, 5, 6];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Title delay={off(0.3)} size={50} align="left">
        Generate the chapter once. Fix the three lines that missed.
      </Title>
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", gap: 12, alignItems: "flex-end" }}>
        {lines.map((i) => (
          <Reveal key={i} delay={off(2.4 + i * 0.25)} y={14} style={{ flex: 1 }}>
            <Waveform
              bars={10}
              width="100%"
              height={92}
              color={bad.includes(i) ? C.danger : C.neon}
              seed={`fix-${i}`}
              speed={0.7}
            />
          </Reveal>
        ))}
      </div>
      <div style={{ height: 46 }} />
      <Reveal delay={off(8.2)}>
        <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
          <BarCompare
            delay={0}
            stagger={22}
            width={900}
            barHeight={54}
            max={100}
            items={[
              { label: "before editing", value: 71.6, display: "71.6%", accent: C.gray },
              { label: "after three passes", value: 83.4, display: "83.4%", accent: C.neon },
            ]}
          />
        </div>
      </Reveal>
      <div style={{ height: 26 }} />
      <Reveal delay={off(17.8)}>
        <Sub size={30} color={C.qwen}>
          Their own numbers — a direction, not a score.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const MemoryCost: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)} accent={C.qwen}>
      The cost is memory
    </Kicker>
    <div style={{ height: 40 }} />
    <div style={{ display: "flex", gap: 46, alignItems: "center" }}>
      <Reveal delay={off(1.6)} y={18} style={{ textAlign: "center" }}>
        <div style={{ fontFamily: F.bold, fontSize: 84, color: C.neon }}>12 GB</div>
        <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>
          model card calls this optimal
        </div>
      </Reveal>
      <Icon name="cross" size={30} color={C.panel} />
      <Reveal delay={off(3.4)} y={18} style={{ textAlign: "center" }}>
        <div style={{ fontFamily: F.bold, fontSize: 84, color: C.qwen }}>16 GB</div>
        <div style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>safer</div>
      </Reveal>
    </div>
  </AbsoluteFill>
);
