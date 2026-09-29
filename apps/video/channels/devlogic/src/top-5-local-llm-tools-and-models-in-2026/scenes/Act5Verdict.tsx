import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { Logo } from "../../shared/Logo";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { Highlight, Sub, Title } from "../../shared/Type";
import { off, rel, type SceneComponent } from "../timeline";

const DIR = "yt-video-14";

const ROW = (
  frame: number,
  at: number,
  mark: React.ReactNode,
  name: string,
  role: string,
) => {
  const p = interpolate(frame, [at, at + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      key={name}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 26,
        opacity: p,
        translate: `${(1 - p) * -24}px 0px`,
      }}
    >
      <div style={{ width: 64, display: "flex", justifyContent: "center" }}>{mark}</div>
      <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, width: 210 }}>
        {name}
      </div>
      <Chip accent={C.neon} size={20}>
        {role}
      </Chip>
    </div>
  );
};

/**
 * "Pick the tool for your goal: Ollama for speed, LM Studio for comfort,
 * llama.cpp for control, vLLM for scale." (53.4 – 61.24s) — the recap: same
 * four tools, same four role tags from Act 2, now read as one list.
 */
export const PickYourTool: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 56 }}>
      <Title delay={off(0)} size={58}>
        Pick the tool for your goal
      </Title>

      <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
        {ROW(
          frame,
          r(54.84),
          <Logo name="ollama" dir={DIR} size={48} delay={0} />,
          "Ollama",
          "SPEED",
        )}
        {ROW(
          frame,
          r(55.94),
          <Logo name="lmstudio" dir={DIR} size={48} delay={0} />,
          "LM Studio",
          "COMFORT",
        )}
        {ROW(
          frame,
          r(57.38),
          <div style={{ fontFamily: F.mono, fontSize: 24, color: C.white }}>{"{ }"}</div>,
          "llama.cpp",
          "CONTROL",
        )}
        {ROW(
          frame,
          r(59.24),
          <Logo name="vllm" dir={DIR} size={48} delay={0} />,
          "vLLM",
          "SCALE",
        )}
      </div>
    </AbsoluteFill>
  );
};

/**
 * "Local is not a downgrade anymore, it is a choice — one weekend of setup,
 * and the meter stops running." (61.24 – 66.79s) — the closing line, paying
 * off Act 1's own-vs-rent split: `not a downgrade` fades in muted, `a
 * choice` lands in neon, same as `own` did in the opening scene.
 */
export const MeterStopsRunning: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Title delay={off(0)} size={62} accent={C.gray} style={{ maxWidth: 1200 }}>
        Local is not a downgrade anymore.
      </Title>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 62,
          color: C.white,
          textAlign: "center",
        }}
      >
        It is <Highlight delay={r(63.66)}>a choice</Highlight>.
      </div>

      <div style={{ height: 20 }} />

      <Sub delay={r(64.24)} size={30} color={C.neon} style={{ textShadow: textGlow(C.neon, 0.7) }}>
        One weekend of setup — and the meter stops running.
      </Sub>
    </AbsoluteFill>
  );
};
