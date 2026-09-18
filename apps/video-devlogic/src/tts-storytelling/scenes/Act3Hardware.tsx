import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ChipRow } from "../../shared/Chip";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

export const GuidesLazy: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
    <Kicker delay={off(0.2)}>Hardware</Kicker>
    <div style={{ height: 34 }} />
    <Title delay={off(0.9)} size={68} align="center">
      This is where most guides get <Highlight delay={off(3.2)} accent={C.danger}>lazy</Highlight>.
    </Title>
  </AbsoluteFill>
);

/** The LLM playbook does not transfer, because the weights are not the cost. */
export const NotAnLLM: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Sub size={46} color={C.white}>
      Advice you have read about local LLMs
    </Sub>
    <div style={{ height: 30 }} />
    <ChipRow
      items={["Q4_K_M", "Q8_0", "GGUF", "offloading", "KV cache"]}
      delay={off(1.2)}
      stagger={5}
      accent={C.gray}
      size={30}
      justify="flex-start"
    />
    <div style={{ height: 56 }} />
    <Reveal delay={off(5.4)}>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 54,
          color: C.white,
        }}
      >
        Mostly does not apply here.
      </div>
      <div style={{ height: 26 }} />
      <Sub size={42} color={C.white}>
        The weights are not your bottleneck.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** The real cost centre: cloning. Same weights, two and a half times the memory. */
export const CloningCost: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)} accent={C.danger}>
      What actually eats memory
    </Kicker>
    <div style={{ height: 40 }} />
    <Title delay={off(0.8)} size={50} align="left">
      Higgs Audio · same weights, two runs
    </Title>
    <div style={{ height: 44 }} />
    <BarCompare
      delay={off(5.8)}
      stagger={26}
      width={1180}
      barHeight={64}
      max={22}
      items={[
        { label: "loaded", value: 8, display: "8 GB", accent: C.neon },
        { label: "voice cloning on", value: 19, display: "18–20 GB", accent: C.danger },
      ]}
    />
    <div style={{ height: 48 }} />
    <Reveal delay={off(13.8)}>
      <Sub size={34} color={C.white}>
        Nobody publishes the number that matters.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** The receipts: every model card checked, none states a requirement. */
export const NobodyPublishes: SceneComponent = () => {
  const cards = ["Kokoro", "Chatterbox", "Qwen 3 TTS", "VibeVoice"];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <Title delay={off(0.2)} size={52} align="left">
        Stated memory requirement, per model card
      </Title>
      <div style={{ height: 50 }} />
      <div style={{ display: "flex", gap: 26 }}>
        {cards.map((name, i) => (
          <Reveal key={name} delay={off(3.2 + i * 0.7)} y={22}>
            <div
              style={{
                width: 270,
                padding: "30px 26px",
                borderRadius: 14,
                background: C.panelSoft,
                border: `1px solid ${C.panel}`,
              }}
            >
              <div style={{ fontFamily: F.regular, fontSize: 30, color: C.white }}>
                {name}
              </div>
              <div style={{ height: 16 }} />
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 54,
                  color: C.danger,
                  textShadow: textGlow(C.danger, 0.7),
                }}
              >
                —
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <div style={{ height: 52 }} />
      <Reveal delay={off(9.4)}>
        <Sub size={42} color={C.white}>
          Measured by users. Not published by the labs.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** RTF made concrete on a three-hour job. */
export const RealTimeFactor: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)}>Real-time factor · 3 hours of audio</Kicker>
    <div style={{ height: 48 }} />
    <div style={{ display: "flex", gap: 70, alignItems: "flex-start" }}>
      <StatCard value="6 min" label="RTF 0.03" accent={C.neon} delay={off(4.6)} />
      <StatCard value="1 hour" label="RTF 0.3" accent={C.qwen} delay={off(6.2)} />
    </div>
    <div style={{ height: 48 }} />
    <Reveal delay={off(7.4)}>
      <Sub size={40} color={C.white}>
        Compute time divided by audio length. Same output, ten times the wait.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);
