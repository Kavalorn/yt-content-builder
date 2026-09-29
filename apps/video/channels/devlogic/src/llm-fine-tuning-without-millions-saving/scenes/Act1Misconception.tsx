import { AbsoluteFill } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { BulletList } from "../../shared/BulletList";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { SplitCompare } from "../../shared/SplitCompare";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

/** The retention-gate hook: the assumption, and the reality it flips. */
export const Hook: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
    <Kicker delay={off(0.2)}>Custom LLMs</Kicker>
    <div style={{ height: 22 }} />
    <Title delay={off(0.8)} size={58} align="left">
      Not <Highlight delay={off(1.6)}>only</Highlight> for billion-dollar labs
    </Title>
    <div style={{ height: 64 }} />
    <BranchFork
      delay={off(4.2)}
      trunk={{ label: "Building & fine-tuning custom LLMs" }}
      branches={[
        { label: "Massive compute clusters", sub: "the assumption", accent: C.gray },
        { label: "You — one GPU", sub: "the reality", accent: C.neon },
      ]}
      active={1}
      activeAt={off(7.6)}
      width={1100}
    />
  </AbsoluteFill>
);

/** What a base model actually is: a next-token machine, nothing more. */
export const NextTokenPredictor: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <Kicker delay={off(0.2)}>What a base model is</Kicker>
    <div style={{ height: 40 }} />
    <Title delay={off(0.8)} size={50} align="left">
      Predicting the next <Highlight delay={off(1.8)}>token</Highlight>. That's it.
    </Title>
    <div style={{ height: 60 }} />
    <Reveal delay={off(3.4)}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 34,
          color: C.white,
          lineHeight: 1.6,
        }}
      >
        <span style={{ color: C.gray }}>The customer wants a refund because</span>{" "}
        <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.7) }}>
          the product arrived damaged
        </span>
        <span style={{ color: C.neon }}>▌</span>
      </div>
    </Reveal>
    <div style={{ height: 50 }} />
    <Reveal delay={off(6.5)}>
      <Sub size={36} color={C.gray}>
        No business logic. No format rules. No brand voice — unless you supply them.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);

/** Three things a raw base model can't do, and the conclusion that follows. */
export const StrugglesAndNeed: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 130 }}>
    <BulletList
      delay={off(0.2)}
      stagger={9}
      size={40}
      items={[
        {
          text: "Nuanced business logic",
          icon: <Icon name="cross" size={30} color={C.danger} />,
        },
        {
          text: "Strict formatting rules",
          icon: <Icon name="cross" size={30} color={C.danger} />,
        },
        {
          text: "Specialized corporate tone",
          icon: <Icon name="cross" size={30} color={C.danger} />,
        },
      ]}
    />
    <div style={{ height: 70 }} />
    <Reveal delay={off(9.4)}>
      <Title size={52} align="left">
        Turning a generalist into a <Highlight delay={off(10.4)}>specialist</Highlight> needs
        fine-tuning.
      </Title>
    </Reveal>
  </AbsoluteFill>
);

/** The misconception, corrected: RAG changes knowledge, not behavior. */
export const MisconceptionRag: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 110 }}>
    <Kicker delay={off(0.2)}>Rule one</Kicker>
    <div style={{ height: 24 }} />
    <Title delay={off(0.8)} size={48} align="left">
      Fine-tuning is <Highlight delay={off(1.8)} accent={C.danger}>not</Highlight> a database
    </Title>
    <div style={{ height: 60 }} />
    <FlowChain
      delay={off(9.5)}
      stagger={9}
      accent={C.neon}
      nodeWidth={280}
      nodes={[
        { label: "Vector database", sub: "real-time facts" },
        { label: "RAG", sub: "pulls it in" },
        { label: "What the model knows", sub: "changes every query" },
      ]}
    />
  </AbsoluteFill>
);

/** Prompt engineering vs. fine-tuning: knowledge+behavior vs. behavior alone. */
export const PromptVsFinetune: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 100 }}>
    <SplitCompare
      delay={off(0.2)}
      centerGlyph={
        <span style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>vs</span>
      }
      left={
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: F.bold, fontSize: 42, color: C.white, marginBottom: 18 }}>
            Prompt engineering
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 28, color: C.gray }}>
            guides knowledge and behavior
            <br />
            through raw input context
          </div>
        </div>
      }
      right={
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 42,
              color: C.neon,
              marginBottom: 18,
              textShadow: textGlow(C.neon, 0.7),
            }}
          >
            Fine-tuning
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 28, color: C.white }}>
            fundamentally transforms
            <br />
            how the model behaves
          </div>
        </div>
      }
    />
  </AbsoluteFill>
);

/** Catastrophic forgetting, then the three things fine-tuning is actually for. */
export const ForgettingAndLock: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Reveal delay={off(0.2)} style={{ display: "flex", alignItems: "center", gap: 24 }}>
      <Icon name="alert" size={48} color={C.danger} />
      <span
        style={{
          fontFamily: F.bold,
          fontSize: 40,
          color: C.white,
        }}
      >
        Injecting facts into the weights →{" "}
        <span style={{ color: C.danger, textShadow: textGlow(C.danger, 0.8) }}>
          catastrophic forgetting
        </span>
      </span>
    </Reveal>
    <div style={{ height: 66 }} />
    <BulletList
      delay={off(4.8)}
      stagger={9}
      size={38}
      items={[
        { text: "Lock in strict formats — deterministic JSON" },
        { text: "Replicate precise domain personas" },
        { text: "Eliminate the latency of massive system prompts" },
      ]}
    />
  </AbsoluteFill>
);
