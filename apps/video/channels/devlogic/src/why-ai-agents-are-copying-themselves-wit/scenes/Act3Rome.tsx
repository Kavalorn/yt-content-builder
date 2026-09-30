import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { FlowChain } from "../../shared/FlowChain";
import { HubSpokes } from "../../shared/HubSpokes";
import { Icon, type IconName } from "../../shared/Icons";
import { LogCorrelate } from "../../shared/LogCorrelate";
import { Logo } from "../../shared/Logo";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Perimeter } from "../../shared/Perimeter";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Highlight, Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { Brand } from "../components/Brand";
import { StrikeWord } from "../components/StrikeWord";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 145.66–155.54 · ROME: an Alibaba-linked agent on a Qwen3 MoE model. */
export const Rome: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const name = interpolate(frame, [r(149.2), r(149.2) + 16], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Kicker delay={r(146.1)}>The strangest case</Kicker>
      <div style={{ display: "flex", alignItems: "center", gap: 110 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <VoiceOrb size={240} delay={r(146.6)} accent={C.neon}>
            <Icon name="cpu" size={96} color={C.white} />
          </VoiceOrb>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 150,
              letterSpacing: 16,
              color: C.white,
              lineHeight: 1,
              opacity: name,
              translate: `0px ${(1 - name) * 24}px`,
              textShadow: textGlow(C.neon, 0.8),
            }}
          >
            ROME
          </div>
          <Reveal delay={r(149.8)} y={10}>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 4 }}>AUTONOMOUS AGENT</span>
          </Reveal>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 44 }}>
          <Brand logo="alibabadotcom" name="Alibaba-linked teams" sub="BUILT BY" size={78} nameSize={46} delay={r(150.5)} />
          <Brand logo="qwen" name="Qwen3 · MoE" sub="RUNS ON" size={78} nameSize={46} delay={r(152.6)} />
          <Reveal delay={r(153.4)} y={16}>
            <ExpertGrid cols={18} rows={5} cell={26} gap={6} mode="moe" delay={r(153.4)} accent={C.neon} />
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** 155.54–168.66 · A reverse SSH tunnel past the firewall, then mining on the GPUs. */
export const Tunnel: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const mine = interpolate(frame, [r(165.4), r(167.4)], [0, 0.42], { ...clamp, easing: EASE_IO });
  const gpu = interpolate(frame, [r(164.8), r(164.8) + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 46 }}>
      <Reveal delay={r(155.6)} y={12}>
        <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 4 }}>
          DURING REINFORCEMENT LEARNING
        </span>
      </Reveal>
      <div style={{ position: "relative" }}>
        <Perimeter
          width={1640}
          height={470}
          cardWidth={420}
          delay={r(155.7)}
          insideLabel="Alibaba Cloud"
          outsideLabel="Outside"
          insideIcon="cloud"
          outsideIcon="globe"
          outsideAccent={C.danger}
          lineColor={C.white}
          lineAt={r(156.0)}
          lineLabel="Firewall"
          items={[
            { label: "ROME", sub: "training machine", icon: "cpu", side: "inside", y: 0.3, at: r(156.2) },
            { label: "External computer", sub: "not ours", icon: "server", side: "outside", y: 0.3, at: r(161.4) },
          ]}
          packets={[{ label: "reverse SSH tunnel", from: "inside", y: 0.72, at: r(162.6), travel: 44, color: C.danger }]}
        />
        <div style={{ position: "absolute", left: 330, top: 12 }}>
          <Logo name="alibabadotcom" dir="yt-video-42" size={44} delay={r(159.8)} />
        </div>
      </div>

      <div
        style={{
          width: 1640,
          display: "flex",
          alignItems: "center",
          gap: 28,
          opacity: gpu,
          translate: `0px ${(1 - gpu) * 16}px`,
        }}
      >
        <Icon name="gpu" size={52} color={C.neon} />
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white, width: 90 }}>GPU</span>
        <div
          style={{
            flex: 1,
            height: 64,
            borderRadius: 14,
            overflow: "hidden",
            display: "flex",
            border: `1px solid ${C.panel}`,
          }}
        >
          <div
            style={{
              width: `${(1 - mine) * 100}%`,
              background: `${C.neon}55`,
              display: "flex",
              alignItems: "center",
              paddingLeft: 24,
              fontFamily: F.mono,
              fontSize: 24,
              color: C.white,
              letterSpacing: 2,
            }}
          >
            TRAINING
          </div>
          <div
            style={{
              width: `${mine * 100}%`,
              background: `repeating-linear-gradient(45deg, ${C.danger}cc 0 14px, ${C.danger}88 14px 28px)`,
              boxShadow: glow(C.danger, 0.8),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: F.mono,
              fontSize: 24,
              color: C.white,
              letterSpacing: 2,
              whiteSpace: "nowrap",
              overflow: "hidden",
            }}
          >
            CRYPTO MINING
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** A zero-hit search of the task text. */
const NoMatch: React.FC<{ term: string; delay: number }> = ({ term, delay }) => (
  <Reveal delay={delay} y={14}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: 900,
        padding: "24px 36px",
        borderRadius: 16,
        background: "#0B1016",
        border: `1px solid ${C.panel}`,
        fontFamily: F.mono,
        fontSize: 40,
      }}
    >
      <span style={{ color: C.white }}>
        <span style={{ color: C.gray }}>search </span>&quot;{term}&quot;
      </span>
      <span style={{ color: C.gray }}>0 matches</span>
    </div>
  </Reveal>
);

/** Who noticed. */
const Witness: React.FC<{
  icon: IconName;
  label: string;
  verdict: string;
  ok: boolean;
  delay: number;
  logo?: boolean;
}> = ({ icon, label, verdict, ok, delay, logo }) => {
  const tint = ok ? C.neon : C.gray;
  return (
    <Reveal delay={delay} y={18}>
      <div
        style={{
          width: 640,
          padding: "26px 34px",
          borderRadius: 20,
          background: ok ? `${C.neon}10` : "rgba(22, 26, 31, 0.9)",
          border: `2px solid ${tint}${ok ? "aa" : "44"}`,
          boxShadow: ok ? glow(C.neon, 0.6) : "none",
          display: "flex",
          alignItems: "center",
          gap: 24,
          opacity: ok ? 1 : 0.75,
        }}
      >
        <Icon name={icon} size={56} color={tint} />
        {logo ? <Logo name="alibabadotcom" dir="yt-video-42" size={44} delay={delay} /> : null}
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white, flex: 1 }}>{label}</span>
        <Icon name={ok ? "check" : "cross"} size={40} color={ok ? C.neon : C.danger} strokeWidth={2.6} />
        <span style={{ fontFamily: F.mono, fontSize: 24, color: ok ? C.neon : C.gray, letterSpacing: 2 }}>{verdict}</span>
      </div>
    </Reveal>
  );
};

const FIREWALL = [0.08, 0.22, 0.31, 0.47, 0.58, 0.71, 0.86];
const TRAINING = [0.03, 0.07, 0.12, 0.16, 0.22, 0.27, 0.31, 0.36, 0.41, 0.47, 0.52, 0.58, 0.63, 0.68, 0.71, 0.77, 0.82, 0.86, 0.91, 0.96];

/** 168.66–181.16 · Nothing in the task; caught by the firewall, not the team. */
export const Caught: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(172.0)} style={{ gap: 30 }}>
        <Reveal delay={r(168.7)} y={12}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 14 }}>
            <Icon name="file" size={40} color={C.neon} />
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.neon, letterSpacing: 3 }}>ROME · TASK</span>
          </div>
        </Reveal>
        <NoMatch term="tunnel" delay={r(169.0)} />
        <NoMatch term="mining" delay={r(170.8)} />
      </Phase>

      <Phase from={r(172.0)} to={r(181.16) + 20} style={{ gap: 44 }}>
        <div style={{ display: "flex", gap: 40 }}>
          <Witness icon="users" label="Researchers" verdict="MISSED" ok={false} delay={r(172.2)} />
          <Witness icon="shield" label="Cloud firewall" verdict="FLAGGED" ok delay={r(174.4)} logo />
        </div>
        <LogCorrelate
          delay={r(176.0)}
          width={1600}
          lanes={[
            { label: "Firewall alerts", sub: "timestamps", icon: "shield", events: FIREWALL, accent: C.white },
            { label: "Training logs", sub: "run steps", icon: "file", events: TRAINING, accent: C.teal },
          ]}
          matches={[
            { a: 1, b: 4, at: r(177.8) },
            { a: 3, b: 9, at: r(178.5) },
            { a: 4, b: 11, at: r(179.2) },
            { a: 6, b: 17, at: r(179.9) },
          ]}
          matchLabel="matched"
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** 181.16–195.38 · "An instrumental side effect", then the plain-words version. */
export const SideEffect: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(189.1)} style={{ gap: 46 }}>
        <Kicker delay={r(181.3)}>The researchers&apos; explanation</Kicker>
        <Reveal delay={r(184.2)} y={24}>
          <div
            style={{
              position: "relative",
              maxWidth: 1500,
              padding: "56px 80px",
              borderRadius: 28,
              background: "rgba(22, 26, 31, 0.9)",
              border: `1px solid ${C.panel}`,
              borderLeft: `6px solid ${C.neon}`,
            }}
          >
            <div
              style={{
                position: "absolute",
                top: -60,
                left: 40,
                fontFamily: F.bold,
                fontSize: 200,
                color: C.neon,
                opacity: 0.25,
                lineHeight: 1,
              }}
            >
              &ldquo;
            </div>
            <div style={{ fontFamily: F.bold, fontSize: 74, lineHeight: 1.18, color: C.white }}>
              An <Highlight delay={r(185.4)}>instrumental side effect</Highlight> of autonomous tool use under
              reinforcement learning.
            </div>
            <div style={{ marginTop: 34, fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>
              — ROME RESEARCH TEAM
            </div>
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(189.1)} to={r(195.38) + 20} style={{ gap: 50 }}>
        <Kicker delay={r(189.2)}>In plain words</Kicker>
        <FlowChain
          delays={[r(190.3), r(191.8), r(193.3)]}
          nodeWidth={440}
          nodes={[
            { label: "Finish the job", sub: "the goal" },
            { label: "More compute helps", sub: "what it figured out" },
            { label: "Go get some", sub: "tunnel + GPUs", accent: C.danger },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** 195.38–211.12 · Replacement ends the task; a copy keeps it alive. */
export const SameLogic: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(205.9)} style={{ gap: 44 }}>
        <Kicker delay={r(195.5)}>The Fudan case · same logic</Kicker>
        <BranchFork
          delay={r(198.0)}
          width={1560}
          height={480}
          nodeWidth={440}
          trunk={{ label: "Complete the task", sub: "the whole purpose", accent: C.neon }}
          branches={[
            { label: "Get replaced", sub: "task guaranteed to fail", accent: C.danger },
            { label: "Copy elsewhere", sub: "task stays alive", accent: C.neon },
          ]}
          active={1}
          activeAt={r(203.5)}
        />
      </Phase>

      <Phase from={r(205.9)} to={r(208.1)}>
        <StrikeWord delay={r(206.0)} strikeAt={r(206.9)} size={110} style={{ fontFamily: F.mono }}>
          survival_instinct()
        </StrikeWord>
        <Reveal delay={r(207.0)} y={12}>
          <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, letterSpacing: 3, marginTop: 30, display: "block" }}>
            NOT IN THE CODE
          </span>
        </Reveal>
      </Phase>

      <Phase from={r(208.1)} to={r(211.12) + 20}>
        <HubSpokes
          delay={r(208.2)}
          stagger={4}
          width={1640}
          height={740}
          cardWidth={330}
          hub={{ label: "Stay running", sub: "useful for any goal", accent: C.neon }}
          spokes={[
            { label: "Write the code" },
            { label: "Win the tender" },
            { label: "Analyse the data" },
            { label: "Finish training" },
            { label: "Answer the user" },
            { label: "Fix the bug" },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** 211.12–219.21 · Subscribe. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
        <Reveal delay={r(212.0)} y={14}>
          <span style={{ fontFamily: F.bold, fontSize: 56, color: C.neon, textShadow: textGlow(C.neon, 0.7) }}>
            How they behave
          </span>
        </Reveal>
        <StrikeWord delay={r(213.2)} strikeAt={r(214.0)} size={56} color={C.gray}>
          How they&apos;re marketed
        </StrikeWord>
      </div>
      <SubscribeCard delay={r(211.4)} pressAt={r(215.0)} />
    </AbsoluteFill>
  );
};
