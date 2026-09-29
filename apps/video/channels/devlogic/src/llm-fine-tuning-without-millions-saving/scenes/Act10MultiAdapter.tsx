import { AbsoluteFill } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { ChipRow } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { GroupMap } from "../../shared/GroupMap";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** Where the biggest efficiency gain hides: production serving. */
export const TitleB2bScenario: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>Multi-Adapter Serving</Kicker>
    <div style={{ height: 26 }} />
    <Title delay={off(0.8)} size={44} align="left">
      100 clients. Each with their own{" "}
      <Highlight delay={off(2.2)}>style</Highlight> and guidelines.
    </Title>
  </AbsoluteFill>
);

/** The naive way: one full model instance per client. */
export const NaiveCost: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>Naive deployment · 100 instances of an 8B model</Kicker>
    <div style={{ height: 40 }} />
    <div style={{ display: "flex", gap: 60 }}>
      <StatCard value="1,600 GB" label="VRAM required" accent={C.danger} delay={off(1.6)} />
      <StatCard value="20× H100" label="a full GPU cluster" accent={C.danger} delay={off(3.6)} />
    </div>
    <div style={{ height: 40 }} />
    <Reveal delay={off(11.2)}>
      <Sub size={30} color={C.gray}>
        Tens of thousands of dollars a month, before serving a single request.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** The fix: one base model, and a lightweight adapter per client. */
export const SolutionBaseAdapters: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
    <GroupMap
      delay={off(0.2)}
      sources={100}
      targets={1}
      sourceLabel="clients"
      targetLabel="base model · 16 GB, loaded once"
      note="each client's behavior: a 50–150 MB adapter"
      noteAt={off(8.1)}
    />
  </AbsoluteFill>
);

/** Adapters swap in and out fast enough to serve every client from one card. */
export const SwapAndHost: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
    <FlowChain
      delay={off(0.2)}
      stagger={10}
      accent={C.neon}
      nodeWidth={280}
      nodes={[
        { label: "vLLM / SGLang" },
        { label: "swap adapters", sub: "milliseconds" },
        { label: "one H100", sub: "dozens of clients" },
      ]}
    />
  </AbsoluteFill>
);

/** The two things this buys: lower overhead, and strict isolation. */
export const IsolationAndPrecision: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <BulletList
      delay={off(0.2)}
      stagger={10}
      size={36}
      items={[
        { text: "Drastically reduced operational overhead", icon: <Icon name="check" size={28} color={C.neon} /> },
        { text: "Strict cryptographic data isolation", icon: <Icon name="lock" size={28} color={C.neon} /> },
      ]}
    />
    <div style={{ height: 70 }} />
    <Reveal delay={off(6.5)}>
      <Title size={40} align="left">
        Not brute force — <Highlight delay={off(7.3)}>architectural precision</Highlight>.
      </Title>
    </Reveal>
  </AbsoluteFill>
);

/** The recap: every tool the film introduced, in one line. */
export const Recap: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
    <Kicker delay={off(0.2)}>Build specialized models on modest budgets</Kicker>
    <div style={{ height: 50 }} />
    <ChipRow
      delay={off(2.8)}
      stagger={5}
      accent={C.neon}
      items={["RAG vs. fine-tuning", "VRAM math", "QLoRA", "GRPO", "Unsloth"]}
    />
  </AbsoluteFill>
);
