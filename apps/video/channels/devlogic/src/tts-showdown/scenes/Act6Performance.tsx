import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip, ChipRow } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Beat } from "../../shared/Scene";
import { StatCard } from "../../shared/Stat";
import { Terminal } from "../../shared/Terminal";
import { C, EASE, F } from "../../shared/theme";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { rel, type SceneComponent } from "../timeline";

/** 9:39 — performance chapter and the divergence. */
export const PerfChapter: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(588.8)}>
        <ChapterCard
          index="05"
          title="PERFORMANCE & HARDWARE"
          subtitle="A great model you cannot run is useless"
        />
      </Beat>

      <Beat from={at(588.8)} duration={at(596.11) - at(588.8)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 }}>
          <Title delay={4} size={66}>
            A MASSIVE <Highlight delay={18}>DIVERGENCE</Highlight>
          </Title>
          <div style={{ display: "flex", gap: 90, alignItems: "stretch" }}>
            <FeatureCard
              title="Qwen 3 TTS"
              value="HEAVY HITTER"
              sub="Demands serious hardware"
              accent={C.qwen}
              delay={at(590.4) - at(588.8)}
              width={460}
              height={260}
              icon={<Icon name="gpu" size={42} />}
            />
            <FeatureCard
              title="Chatterbox"
              value="FEATHERWEIGHT"
              sub="Runs almost anywhere"
              delay={at(591.8) - at(588.8)}
              width={460}
              height={260}
              icon={<Icon name="cpu" size={42} />}
            />
          </div>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 9:56 — what Qwen demands. */
export const QwenHardware: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(618.4)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 }}>
          <Kicker delay={at(596.4)} accent={C.qwen}>
            Qwen 3 TTS · 1.7B requirements
          </Kicker>

          <div style={{ display: "flex", gap: 36 }}>
            <FeatureCard
              title="GPU"
              value="NVIDIA + CUDA"
              sub="Dedicated card strongly preferred"
              accent={C.qwen}
              delay={at(598.6)}
              width={400}
              height={300}
              icon={<Icon name="gpu" size={42} />}
            />
            <FeatureCard
              title="VRAM"
              value="8 GB min"
              sub="To run the flagship comfortably"
              accent={C.qwen}
              delay={at(603.0)}
              width={400}
              height={300}
              icon={<Icon name="layers" size={42} />}
            />
            <FeatureCard
              title="System RAM"
              value="16 GB+"
              sub="Preferred for a smooth ride"
              accent={C.qwen}
              delay={at(607.2)}
              width={400}
              height={300}
              icon={<Icon name="server" size={42} />}
            />
          </div>

          <div style={{ display: "flex", gap: 28, alignItems: "center", marginTop: 10 }}>
            <Chip delay={at(611.4)} accent={C.gray} size={24}>
              ONE-CLICK WINDOWS PORTABLES EXIST
            </Chip>
            <Chip delay={at(615.4)} accent={C.qwen} size={26} solid>
              BUT IT DEMANDS SERIOUS HARDWARE
            </Chip>
          </div>
        </div>
      </Beat>

      <Beat from={at(618.4)} duration={at(630.43) - at(618.4)}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <Panel delay={4} accent={C.gray} width={620} style={{ gap: 26 }}>
            <Mono delay={8} size={21}>
              CPU FALLBACK
            </Mono>
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>
              Significantly slower
            </div>
            <div
              style={{
                height: 16,
                borderRadius: 8,
                background: `${C.panel}`,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${interpolate(
                    frame,
                    [at(619.4) - at(618.4), at(629.0) - at(618.4)],
                    [0, 46],
                    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                  )}%`,
                  background: `linear-gradient(90deg, ${C.gray}44, ${C.gray}cc)`,
                }}
              />
            </div>
          </Panel>

          <Terminal
            title="setup · qwen"
            lines={["pip install qwen-tts", "# heavy dependency tree"]}
            delay={at(623.6) - at(618.4)}
            typeAt={at(624.2) - at(618.4)}
            cps={20}
            accent={C.qwen}
            width={620}
            fontSize={26}
          />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 10:30 — Chatterbox runs anywhere. */
export const CbHardware: SceneComponent = ({ start }) => {
  const at = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={at(649.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 }}>
          <Title delay={at(630.8)} size={68}>
            KING OF <Highlight delay={at(632.2)}>ACCESSIBILITY</Highlight>
          </Title>

          <div style={{ display: "flex", gap: 40, alignItems: "stretch" }}>
            <FeatureCard
              title="Main model"
              value="0.5B"
              sub="Remarkably small hardware footprint"
              delay={at(634.6)}
              width={440}
              height={300}
              icon={<Icon name="layers" size={42} />}
            />
            <FeatureCard
              title="Chatterbox Nano"
              value="110M"
              sub="Purpose-built for CPU inference"
              delay={at(641.0)}
              width={440}
              height={300}
              icon={<Icon name="cpu" size={42} />}
            />
          </div>

          <Sub delay={at(645.0)} size={32} color={C.white}>
            The real star of the show
          </Sub>
        </div>
      </Beat>

      <Beat from={at(649.6)} duration={at(664.69) - at(649.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 48 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            <div style={{ position: "relative", opacity: 0.4 }}>
              <Icon name="gpu" size={70} color={C.gray} strokeWidth={1.2} />
              <div style={{ position: "absolute", inset: 0, color: C.danger }}>
                <Icon name="cross" size={70} strokeWidth={1.2} />
              </div>
            </div>
            <Mono delay={at(650.4) - at(649.6)} size={26}>
              NO FANCY GRAPHICS CARD NEEDED
            </Mono>
          </div>

          <div style={{ display: "flex", gap: 90, alignItems: "center" }}>
            <StatCard
              value={
                <>
                  {interpolate(
                    frame,
                    [at(653.4) - at(649.6), at(656.0) - at(649.6)],
                    [1, 3],
                    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
                  ).toFixed(1)}
                  ×
                </>
              }
              label="Faster than real time · CPU"
              delay={at(653.0) - at(649.6)}
              size={120}
            />
            <div
              style={{
                display: "flex",
                gap: 90,
                alignItems: "center",
                width: interpolate(
                  frame,
                  [at(658.2) - at(649.6), at(659.6) - at(649.6)],
                  [0, 590],
                  {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EASE,
                  },
                ),
                overflow: "hidden",
              }}
            >
              <div style={{ width: 1, height: 150, background: `${C.neon}33`, flexShrink: 0 }} />
              <StatCard
                value="< 200 ms"
                label="Turbo latency · GPU"
                delay={at(659.0) - at(649.6)}
                size={100}
              />
            </div>
          </div>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** 11:04 — deployment is a one-liner. */
export const CbInstall: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 46 }}>
      <Kicker delay={at(665.0)}>Deployment</Kicker>

      <BulletList
        items={[
          { text: "Standard web servers", icon: <Icon name="server" size={20} /> },
          { text: "Lightweight local applications", icon: <Icon name="cpu" size={20} /> },
        ]}
        delays={[at(665.6), at(668.0)]}
        size={32}
        gap={18}
      />

      <Terminal
        title="install · chatterbox"
        lines={["pip install chatterbox-tts"]}
        delay={at(672.0)}
        typeAt={at(672.6)}
        cps={16}
        width={780}
        fontSize={32}
      />

      <ChipRow
        items={["OPENAI-COMPATIBLE API", "FASTAPI SERVER", "WEB UI"]}
        delay={at(677.0)}
        stagger={26}
        size={26}
        style={{ marginTop: 6 }}
      />
    </div>
  );
};
