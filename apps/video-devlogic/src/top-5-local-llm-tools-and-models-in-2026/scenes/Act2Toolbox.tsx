import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Logo } from "../../shared/Logo";
import { Terminal } from "../../shared/Terminal";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { Kicker, Sub, Title } from "../../shared/Type";
import { off, rel, type SceneComponent } from "../timeline";

const DIR = "yt-video-14";

/** Shared left column: step count, mark, name, role tag. Kept local to this
 * file — the "tool card" shape only appears in this act, so it does not earn
 * a place in shared/. */
const ToolHeader: React.FC<{
  step: string;
  role: string;
  name: string;
  mark: React.ReactNode;
}> = ({ step, role, name, mark }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 480 }}>
    <Kicker delay={off(0)} accent={C.neon}>
      {step}
    </Kicker>
    {mark}
    <Title delay={off(0.3)} size={72} align="left" style={{ maxWidth: 460 }}>
      {name}
    </Title>
    <Chip delay={off(0.5)} accent={C.neon} size={22}>
      {role}
    </Chip>
  </div>
);

/**
 * "Ollama turns downloading a language model into one line in a terminal, no
 * GPU wizardry required." (5.74 – 12.5s)
 */
export const Ollama: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 100 }}>
        <ToolHeader
          step="Tool 1 of 4 · Speed"
          role="ONE LINE, NO GPU SETUP"
          name="Ollama"
          mark={<Logo name="ollama" dir={DIR} size={100} delay={off(0.1)} />}
        />
        <Terminal
          title="terminal"
          lines={["ollama run llama3"]}
          typeAt={r(9.0)}
          cps={22}
          width={640}
        />
      </div>
    </AbsoluteFill>
  );
};

/**
 * "LM Studio wraps that same power in a clean desktop app, so you can chat
 * with open models without touching a line of code." (12.5 – 20.08s)
 */
export const LmStudio: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const chatIn = interpolate(frame, [r(15.98), r(16.9)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const replyIn = interpolate(frame, [r(17.68), r(18.6)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 100 }}>
        <ToolHeader
          step="Tool 2 of 4 · Comfort"
          role="NO CODE, JUST CHAT"
          name="LM Studio"
          mark={<Logo name="lmstudio" dir={DIR} size={100} delay={off(0.1)} />}
        />
        <div
          style={{
            width: 620,
            padding: 36,
            borderRadius: 18,
            background: `linear-gradient(160deg, ${C.panel}dd, ${C.bg}cc)`,
            border: `1px solid ${C.neon}33`,
            boxShadow: `0 24px 70px rgba(0,0,0,0.5)`,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <div
            style={{
              alignSelf: "flex-end",
              maxWidth: "80%",
              padding: "16px 22px",
              borderRadius: "16px 16px 4px 16px",
              background: `${C.neon}22`,
              border: `1px solid ${C.neon}55`,
              color: C.white,
              fontFamily: F.regular,
              fontSize: 24,
              opacity: chatIn,
              translate: `${(1 - chatIn) * 20}px 0px`,
            }}
          >
            explain quantization
          </div>
          <div
            style={{
              alignSelf: "flex-start",
              maxWidth: "80%",
              padding: "16px 22px",
              borderRadius: "16px 16px 16px 4px",
              background: `${C.panel}dd`,
              border: `1px solid ${C.gray}33`,
              color: C.gray,
              fontFamily: F.regular,
              fontSize: 24,
              opacity: replyIn,
              translate: `${(1 - replyIn) * -20}px 0px`,
            }}
          >
            Sure — it shrinks each weight...
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * "Underneath almost everything sits llama.cpp, the engine that squeezes
 * huge models onto ordinary hardware through quantization." (20.08 – 28.6s)
 */
export const LlamaCpp: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
        <Kicker delay={off(0)} accent={C.neon}>
          Tool 3 of 4 · Control
        </Kicker>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 74,
            color: C.white,
            textShadow: textGlow(C.neon, 0.9),
            opacity: interpolate(frame, [off(0.1), off(0.7)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          llama.cpp
        </div>
        <Sub delay={off(1)}>the engine underneath almost everything</Sub>
      </div>

      <FlowChain
        delay={r(24.2)}
        stagger={16}
        nodes={[
          { label: "Huge model", accent: C.qwen },
          { label: "llama.cpp", sub: "quantization", accent: C.neon },
          { label: "Ordinary hardware", accent: C.neon },
        ]}
        nodeWidth={280}
      />
    </AbsoluteFill>
  );
};

/**
 * "For real workloads, vLLM adds the batching and speed that turn a hobby
 * setup into something that can actually serve requests." (28.6 – 36s)
 */
export const Vllm: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const hobbyIn = interpolate(frame, [off(0.2), off(0.9)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const batchAt = r(31.86);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 100 }}>
        <ToolHeader
          step="Tool 4 of 4 · Scale"
          role="BATCHED, PRODUCTION-READY"
          name="vLLM"
          mark={<Logo name="vllm" dir={DIR} size={100} delay={off(0.1)} />}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 30, width: 560 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: 10,
                background: `${C.gray}22`,
                border: `1px solid ${C.gray}55`,
                opacity: hobbyIn,
              }}
            />
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 20,
                color: C.gray,
                opacity: hobbyIn,
              }}
            >
              hobby setup — one request at a time
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {Array.from({ length: 8 }).map((_, i) => {
              const p = interpolate(frame, [batchAt, batchAt + 10], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              });
              return (
                <div
                  key={i}
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 10,
                    background: `${C.neon}dd`,
                    boxShadow: `0 0 16px ${C.neon}66`,
                    opacity: p,
                    scale: interpolate(p, [0, 1], [0.7, 1], {
                      output: "perceptual-scale",
                    }),
                  }}
                />
              );
            })}
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              color: C.neon,
              opacity: interpolate(frame, [batchAt, batchAt + 10], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            vLLM — one batch, served together
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
