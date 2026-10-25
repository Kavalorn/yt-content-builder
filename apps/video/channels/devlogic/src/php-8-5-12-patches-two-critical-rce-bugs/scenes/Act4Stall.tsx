import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FlowChain } from "../../shared/FlowChain";
import { Funnel } from "../../shared/Funnel";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Panel } from "../../shared/Panel";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The PHP Foundation's own verdict on the delay. */
export const StructuralFailure: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 120 }}>
      <QuoteBlock delay={r(211.0)} accent={C.danger} source="The PHP Foundation">
        The delay was a <Highlight delay={r(213.5)}>structural failure</Highlight> — caused by both
        the security team's decision process and its lack of resources.
      </QuoteBlock>
    </AbsoluteFill>
  );
};

/** The 2024 audit where the root cause first surfaced. */
export const TheAudit: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const note = interpolate(frame, [r(231.98), r(231.98) + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Kicker delay={r(216.1)} accent={C.neon}>
        2024 · first external audit in years
      </Kicker>
      <div style={{ height: 50 }} />
      <FlowChain
        nodeWidth={250}
        delays={[r(221.3), r(221.9), r(222.6), r(226.04)]}
        nodes={[
          { label: "Sovereign Tech Agency", sub: "funds it" },
          { label: "OSTIF", sub: "organises it" },
          { label: "Quarkslab", sub: "audits the code" },
          { label: "First signs spotted", sub: "by a core dev", accent: C.danger },
        ]}
      />
      <div style={{ height: 54 }} />
      <div style={{ opacity: note, translate: `0px ${interpolate(note, [0, 1], [14, 0])}px` }}>
        <Mono delay={0} size={25} color={C.gray}>
          Exploit theorized — no concrete way in. Lower priority.
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/** Three candidate fixes, each with a cost, and no consensus. */
export const ThreeFixes: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fixes = [
    { icon: "layers" as const, cost: "Break backward compatibility" },
    { icon: "alert" as const, cost: "New denial-of-service risk" },
    { icon: "box" as const, cost: "Churn across every extension" },
  ];
  const stamp = interpolate(frame, [r(251.08), r(251.08) + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <Title delay={r(238.6)} size={42}>
        Several fixes drafted — each with a <Highlight delay={r(241.1)}>price</Highlight>
      </Title>
      <div style={{ height: 46 }} />
      <div style={{ display: "flex", gap: 30 }}>
        {fixes.map((f, i) => (
          <Panel key={f.cost} delay={r(241.3) + i * 9} accent={C.danger} width={360}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, textAlign: "center" }}>
              <Icon name={f.icon} size={40} color={C.danger} />
              <div style={{ fontFamily: F.bold, fontSize: 26, color: C.white }}>{f.cost}</div>
            </div>
          </Panel>
        ))}
      </div>
      <div style={{ height: 44 }} />
      <div
        style={{
          opacity: stamp,
          scale: `${interpolate(stamp, [0, 1], [0.9, 1])}`,
          borderRadius: 999,
          border: `1px solid ${C.danger}aa`,
          boxShadow: glow(C.danger, 0.4),
          padding: "14px 34px",
          fontFamily: F.bold,
          fontSize: 28,
          color: C.white,
        }}
      >
        No consensus → stalled for months
      </div>
    </AbsoluteFill>
  );
};

const ReportCard: React.FC<{
  org: string;
  sub: string;
  value: string;
  at: number;
  logo?: string;
  plate?: boolean;
}> = ({ org, sub, value, at, logo, plate }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{
        width: 420,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [20, 0])}px`,
        borderRadius: 18,
        border: `1px solid ${C.neon}55`,
        background: C.panelSoft,
        padding: "26px 30px",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        {logo ? <Logo name={logo} dir="yt-video-67" size={52} plate={plate} delay={at} /> : null}
        <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{org}</div>
      </div>
      <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray }}>{sub}</div>
      <div style={{ fontFamily: F.bold, fontSize: 24, color: C.neon, marginTop: 4 }}>{value}</div>
    </div>
  );
};

/** Two independent reports of the same root cause, the same day. */
export const SameDay: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const vectors = interpolate(frame, [r(274.02), r(274.02) + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 80 }}>
      <Reveal delay={r(258.64)}>
        <Kicker delay={0} accent={C.neon}>
          Jul 30 Calif audit begins · Aug 11 it breaks open
        </Kicker>
      </Reveal>
      <div style={{ height: 40 }} />
      <div style={{ display: "flex", gap: 40 }}>
        <ReportCard org="Ryan A · Calif" sub="Aug 11, 2026" value="Unconditional RCE" at={r(263.48)} />
        <ReportCard
          org="OpenAI"
          sub="same day, independently"
          value="Same root cause"
          at={r(270.02)}
          logo="openai"
          plate
        />
      </div>
      <div style={{ height: 40 }} />
      <div
        style={{
          opacity: vectors,
          translate: `0px ${interpolate(vectors, [0, 1], [16, 0])}px`,
          display: "flex",
          alignItems: "center",
          gap: 20,
        }}
      >
        <Sub delay={0} size={24}>
          Then more attack vectors:
        </Sub>
        <div style={{ fontFamily: F.bold, fontSize: 26, color: C.white }}>Wiz</div>
        <Logo name="openai" dir="yt-video-67" size={46} plate delay={r(274.02)} />
      </div>
    </AbsoluteFill>
  );
};

/** AI finds and sorts, a person decides: the report funnel. */
export const AiTriage: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const human = interpolate(frame, [r(298.6), r(298.6) + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 70 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 36, marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Logo name="anthropic" dir="yt-video-67" size={48} plate delay={r(283.26)} />
          <Logo name="claude" dir="yt-video-67" size={48} delay={r(283.26)} />
          <Mono delay={r(283.26)} size={20} color={C.gray}>
            Claude Mythos · scans
          </Mono>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Logo name="openai" dir="yt-video-67" size={48} plate delay={r(283.26)} />
          <Mono delay={r(283.26)} size={20} color={C.gray}>
            Daybreak Red · checks
          </Mono>
        </div>
      </div>
      <Funnel
        width={820}
        height={360}
        delay={r(289.16)}
        flow
        flowAt={r(290.0)}
        survive={[0, 2]}
        bands={[
          { value: "100+", label: "Incoming reports", sub: "invalid · dup · not reproducible", accent: C.danger, at: r(289.16) },
          { value: "AI", label: "Triage", sub: "find & sort", accent: C.neon, at: r(290.5) },
          { value: "15", label: "Real CVEs", sub: "since Jul 1", accent: C.neon, at: r(292.5) },
        ]}
      />
      <div
        style={{
          marginTop: 18,
          opacity: human,
          translate: `0px ${interpolate(human, [0, 1], [14, 0])}px`,
          display: "flex",
          alignItems: "center",
          gap: 14,
        }}
      >
        <Icon name="user" size={30} color={C.neon} />
        <div style={{ fontFamily: F.bold, fontSize: 26, color: C.white }}>
          A person makes every call
        </div>
      </div>
    </AbsoluteFill>
  );
};
