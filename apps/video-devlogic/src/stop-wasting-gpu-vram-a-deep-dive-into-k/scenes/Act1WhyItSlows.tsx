import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { ChipRow } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { StageRail } from "../../shared/StageRail";
import { CountUp, StatCard } from "../../shared/Stat";
import { TokenStream } from "../../shared/TokenStream";
import { Highlight, Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const PROMPT = ["Write", "a", "short", "poem"];
const OUT = ["The", "night", "hums", "in", "the", "wires", "and", "waits"];
const DOC = ["Summarise", "the", "attached", "contract"];
const DOC_OUT = ["This", "agreement", "sets"];

/**
 * The retention gate. Two identical requests, one short and one long, running
 * side by side at the speed the viewer has actually experienced — the whole
 * film is the explanation of why the right-hand column stalls.
 */
export const Hook: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 90px" }}>
      <Reveal delay={r(0.66)} y={20}>
        <Kicker delay={0}>Autoregressive generation</Kicker>
      </Reveal>
      <div style={{ height: 18 }} />
      <Reveal delay={r(1.1)} y={22}>
        <Title size={74}>
          Fast — until the prompt gets <Highlight delay={r(3.4)}>long</Highlight>
        </Title>
      </Reveal>

      <div style={{ height: 46 }} />

      <div style={{ display: "flex", gap: 40 }}>
        <Panel delay={r(2.2)} width="50%" padding={34}>
          <Mono delay={0} size={22} color={C.gray}>
            short prompt
          </Mono>
          <div style={{ height: 20 }} />
          <TokenStream
            tokens={[...PROMPT, ...OUT]}
            prompt={PROMPT.length}
            delay={r(2.4)}
            emitAt={r(3.2)}
            emitEvery={9}
            size={26}
            width="100%"
          />
        </Panel>

        <Panel delay={r(4.4)} width="50%" padding={34} accent={C.danger}>
          <Mono delay={0} size={22} color={C.gray}>
            80-page document
          </Mono>
          <div style={{ height: 20 }} />
          <TokenStream
            tokens={[...DOC, ...DOC_OUT]}
            prompt={DOC.length}
            delay={r(4.6)}
            emitAt={r(5.6)}
            emitEvery={48}
            accent={C.danger}
            size={26}
            width="100%"
          />
          <div style={{ height: 26 }} />
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 22,
              color: C.danger,
              letterSpacing: 2,
              opacity: interpolate(frame, [r(7.2), r(7.8)], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
              textShadow: textGlow(C.danger, 0.8),
            }}
          >
            still working…
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The mechanism behind the left-hand column: one token, then the next, each one
 * a separate forward pass. The name for it arrives after the picture of it.
 */
export const OneTokenAtATime: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 100px" }}>
      <Reveal delay={r(9.66)} y={18}>
        <Sub delay={0} size={34} color={C.gray}>
          One forward pass per token
        </Sub>
      </Reveal>

      <div style={{ height: 44 }} />

      <TokenStream
        label="model output"
        tokens={["Attention", "is", "all", "you", "really", "need", "to", "understand", "this"]}
        delay={r(10.2)}
        emitAt={r(10.6)}
        emitEvery={20}
        size={34}
        width={1500}
      />

      <div style={{ height: 60 }} />

      <Reveal delay={r(17.16)} y={20}>
        <ChipRow
          items={["predict", "append", "predict again"]}
          delay={0}
          stagger={7}
          justify="flex-start"
        />
      </Reveal>
    </AbsoluteFill>
  );
};

/** A row of columns whose height is the work one step has to redo. */
const WorkColumns: React.FC<{ delay: number; steps?: number }> = ({ delay, steps = 7 }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 22, height: 220 }}>
      {Array.from({ length: steps }, (_, i) => {
        const at = delay + i * 8;
        const p = interpolate(frame, [at, at + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const h = ((i + 1) / steps) * 200;
        return (
          <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 62,
                height: h * p,
                borderRadius: 8,
                background: `linear-gradient(180deg, ${C.danger}88, ${C.danger}22)`,
                border: `1px solid ${C.danger}66`,
                boxShadow: glow(C.danger, 0.4 * p),
              }}
            />
            <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, opacity: p }}>
              {i + 1}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/**
 * The redundancy itself. `recompute` makes every earlier cell re-fire the
 * instant a new one lands, so the waste is something you watch happen rather
 * than something a caption asserts.
 */
export const HiddenMath: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 100px" }}>
      <Reveal delay={r(20.46)} y={18}>
        <Kicker delay={0} accent={C.danger}>
          The hidden bill
        </Kicker>
      </Reveal>

      <div style={{ height: 30 }} />

      <TokenStream
        tokens={["The", "model", "reads", "everything", "it", "wrote", "again"]}
        delay={r(21)}
        emitAt={r(23.4)}
        emitEvery={26}
        recompute
        size={32}
        width={1500}
      />

      <div style={{ height: 54 }} />

      <div style={{ display: "flex", alignItems: "flex-end", gap: 54 }}>
        <WorkColumns delay={r(30.2)} />
        <Reveal delay={r(32.5)} y={20} style={{ paddingBottom: 30 }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 40,
              color: C.white,
              maxWidth: 640,
              lineHeight: 1.25,
            }}
          >
            Same vectors,
            <br />
            <span style={{ color: C.danger, textShadow: textGlow(C.danger, 0.9) }}>
              recomputed every step
            </span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** The arithmetic made concrete: 1,000 → 1,001 → 1,002 tokens of work. */
export const ThousandWords: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const growth = interpolate(frame, [r(51.9), r(54.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 110px" }}>
      <Reveal delay={r(40.1)} y={18}>
        <Sub delay={0} size={32} color={C.gray}>
          Tokens processed per generated word
        </Sub>
      </Reveal>

      <div style={{ height: 46 }} />

      <div style={{ display: "flex", gap: 46, alignItems: "flex-end" }}>
        <StatCard
          delay={r(40.6)}
          value={<CountUp to={1000} delay={r(41)} duration={30} group />}
          label="prompt"
          accent={C.gray}
          size={96}
        />
        <div style={{ fontFamily: F.mono, fontSize: 46, color: C.teal, paddingBottom: 30 }}>→</div>
        <StatCard
          delay={r(44.4)}
          value={<CountUp to={1001} delay={r(44.8)} duration={26} group />}
          label="word 1,001"
          size={96}
        />
        <div style={{ fontFamily: F.mono, fontSize: 46, color: C.teal, paddingBottom: 30 }}>→</div>
        <StatCard
          delay={r(47.9)}
          value={<CountUp to={1002} delay={r(48.3)} duration={26} group />}
          label="word 1,002"
          size={96}
        />
      </div>

      <div style={{ height: 60 }} />

      {growth > 0 ? (
        <div
          style={{
            height: 76,
            width: `${growth * 100}%`,
            borderRadius: 10,
            background: `linear-gradient(90deg, ${C.danger}66, ${C.danger}14)`,
            border: `1px solid ${C.danger}66`,
            boxShadow: glow(C.danger, 0.5),
            display: "flex",
            alignItems: "center",
            paddingLeft: 28,
            overflow: "hidden",
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 38,
              color: C.white,
              whiteSpace: "nowrap",
              opacity: interpolate(growth, [0.25, 0.5], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            cost of one word ∝ everything before it
          </span>
        </div>
      ) : (
        <div style={{ height: 76 }} />
      )}
    </AbsoluteFill>
  );
};

/** The title term lands, then the reason anyone cares about it. */
export const EnterTheCache: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 100px" }}>
      <Reveal delay={r(55.6)} y={24}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 132,
            letterSpacing: -2,
            color: C.white,
            textShadow: textGlow(C.neon, 1.3),
            textAlign: "center",
          }}
        >
          KV cache
        </div>
      </Reveal>

      <div style={{ height: 40 }} />

      <FlowChain
        nodes={[
          { label: "Keys + Values", sub: "computed once" },
          { label: "GPU memory", sub: "held" },
          { label: "Every next token", sub: "reused" },
        ]}
        delay={r(58.5)}
        stagger={16}
        nodeWidth={330}
      />

      <div style={{ height: 46 }} />

      <AppWindow url="chat.local" title="assistant" delay={r(63.6)} width={900} height={200}>
        <TokenStream
          tokens={["Real", "time", "only", "works", "because", "of", "this"]}
          delay={r(64)}
          emitAt={r(64.2)}
          emitEvery={7}
          cached
          size={26}
          width="100%"
        />
      </AppWindow>
    </AbsoluteFill>
  );
};

/** What the remaining five acts are, in the order the voice promises them. */
export const Roadmap: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 220px" }}>
      <Reveal delay={r(67.9)} y={18}>
        <Kicker delay={0}>In this video</Kicker>
      </Reveal>
      <div style={{ height: 40 }} />
      <StageRail
        stages={[
          { label: "How the cache works", sub: "prefill and decode" },
          { label: "Compute traded for memory", sub: "the VRAM bill" },
          { label: "MQA, GQA, paged attention", sub: "how it got cheaper" },
        ]}
        delay={r(68.6)}
        stagger={26}
        width={1340}
        size={40}
      />
    </AbsoluteFill>
  );
};
