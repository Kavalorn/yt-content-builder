import { AbsoluteFill } from "remotion";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { GroupMap } from "../../shared/GroupMap";
import { SplitCompare } from "../../shared/SplitCompare";
import { BulletList } from "../../shared/BulletList";
import { FlowChain } from "../../shared/FlowChain";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** Design vs. industrialization — the distinction the act rests on. */
export const NotBackyard: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={at(0)} size={48} align="center">
        OpenAI didn't build a foundry in the backyard.
      </Title>
      <div style={{ height: 30 }} />
      <Reveal delay={at(6.6)}>
        <Sub size={32} color={C.white} align="center">
          Designing a chip is one thing. Building it at{" "}
          <Highlight delay={at(8)} accent={C.qwen}>industrial scale</Highlight> is another.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The hyperscaler pattern: nobody does this entirely alone. */
export const BroadcomPartner: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Title delay={at(0)} size={44} align="left">
        To build Jalapeño, OpenAI partnered heavily with{" "}
        <Highlight delay={at(2.4)}>Broadcom</Highlight>.
      </Title>
      <div style={{ height: 50 }} />
      <GroupMap
        delay={at(5)}
        sources={4}
        targets={1}
        sourceLabel="Amazon · Google · Meta · OpenAI"
        targetLabel="Broadcom / Marvell"
        note="Almost no hyperscaler builds a custom ASIC entirely alone."
        noteAt={at(9)}
        width={1300}
        height={300}
      />
    </AbsoluteFill>
  );
};

/** Who shaped the chip, who built it. */
export const DivisionOfLabor: SceneComponent = ({ start }) => {
  const at = rel(start);
  const box = (title: string, sub: string, accent: string) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, width: 460 }}>
      <div style={{ fontFamily: F.bold, fontSize: 36, color: accent }}>{title}</div>
      <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, textAlign: "center" }}>{sub}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <SplitCompare
        delay={at(0)}
        centerGlyph="→"
        left={box("OpenAI", "shaped the accelerator's needs from software workloads", C.neon)}
        right={box("Broadcom", "industrialized it — turned the design into silicon", C.qwen)}
      />
    </AbsoluteFill>
  );
};

/** What Broadcom actually contributed, made concrete. */
export const WhatBroadcomProvided: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
      <BulletList
        delay={at(0)}
        stagger={16}
        size={34}
        items={[
          { text: "Foundational IP", icon: <Icon name="cpu" size={20} color={C.neon} /> },
          { text: "High-speed networking components", icon: <Icon name="globe" size={20} color={C.neon} /> },
          { text: "Packaging tech for the HBM4 stacks", icon: <Icon name="layers" size={20} color={C.neon} /> },
        ]}
      />
      <div style={{ height: 50 }} />
      <Reveal delay={at(11.53)}>
        <Sub size={28} color={C.white} align="left">
          Without Broadcom, the nine-month timeline would have been impossible.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The dream-team close. */
export const StrategicLeverage: SceneComponent = ({ start }) => {
  const at = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
      <Reveal delay={at(0)}>
        <Kicker delay={0}>Strategic, not reinventing the wheel</Kicker>
      </Reveal>
      <div style={{ height: 64 }} />
      <FlowChain
        delay={at(2.34)}
        stagger={20}
        nodeWidth={340}
        nodes={[
          { label: "AI workload insight", sub: "OpenAI", accent: C.neon },
          { label: "Manufacturing expertise", sub: "Broadcom", accent: C.qwen },
          { label: "Dream team", accent: C.white },
        ]}
      />
    </AbsoluteFill>
  );
};
