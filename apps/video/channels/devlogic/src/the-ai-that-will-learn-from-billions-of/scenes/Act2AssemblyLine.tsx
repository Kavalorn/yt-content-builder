import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { SpecialistMerge } from "../../shared/SpecialistMerge";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { LPM, PARTICLES, RAW, STAGES } from "../components/chain";

const Top: React.FC<{ children: React.ReactNode; at: number; accent?: string }> = ({ children, at, accent = C.neon }) => (
  <div style={{ position: "absolute", top: 170, left: 140 }}>
    <Kicker delay={at} accent={accent}>
      {children}
    </Kicker>
  </div>
);

/** Signals enter on the left, a line of specialist boxes builds one by one,
 * and on "hands its result to the next" each stage lights in turn. */
export const AssemblyLine: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Top at={r(68.3)}>Reconstruction · today</Top>
      <SpecialistMerge
        stages={STAGES.map((s, i) => ({ ...s, at: r(73.4) + i * 14 }))}
        input={RAW}
        output={PARTICLES}
        delay={r(68.4)}
        flowAt={r(70.2)}
        flowEvery={16}
        scanAt={r(82.8)}
        scanEvery={20}
      />
    </AbsoluteFill>
  );
};

/** Machine learning lands *inside* each box — a chip per stage — then one
 * expert is lit alone, and finally every handoff thins relative to the last. */
export const InsideTheBox: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Top at={r(87.3)}>Machine learning · per stage</Top>
      <SpecialistMerge
        stages={STAGES}
        input={RAW}
        output={PARTICLES}
        delay={-40}
        flowAt={-60}
        flowEvery={16}
        badge="ML"
        badgeAt={r(89.6)}
        focus={2}
        focusAt={r(97.9)}
        focusEnd={r(101.7)}
        narrowAt={r(102.1)}
      />
    </AbsoluteFill>
  );
};

const Verdict: React.FC<{ icon: IconName; text: string; color: string; at: number }> = ({ icon, text, color, at }) => {
  const e = useEnter(at, 12);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "12px 26px",
        borderRadius: 999,
        border: `2px solid ${color}`,
        background: `${C.bgDeep}ee`,
        boxShadow: glow(color, 0.6),
        opacity: e,
        translate: `0px ${(1 - e) * 12}px`,
      }}
    >
      <Icon name={icon} size={28} color={color} strokeWidth={2.4} />
      <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{text}</span>
    </div>
  );
};

/** The whole event as one strip above the line; on "keyhole" each stage's
 * view narrows to its own slit of it and the rest of the strip goes dark. */
export const Keyholes: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 240, width: "100%", display: "flex", justifyContent: "center" }}>
        <SpecialistMerge
          stages={STAGES}
          input={RAW}
          output={PARTICLES}
          delay={-40}
          badge="ML"
          badgeAt={-40}
          narrowAt={-60}
          panoramaAt={r(106.8)}
          panoramaLabel="one collision · every signal"
          sliceAt={r(111.9)}
        />
      </div>
      <div style={{ position: "absolute", bottom: 150, width: "100%", display: "flex", justifyContent: "center", gap: 30 }}>
        <Verdict icon="check" text="good tools" color={C.neon} at={r(109.2)} />
        <Verdict icon="cross" text="separate" color={C.danger} at={r(110.2)} />
      </div>
    </AbsoluteFill>
  );
};

const JOBS = ["reconstruct", "identify", "flag", "design"];

/** The boxes close up into one model across the line; its view is the whole
 * strip; then the same model fans out to several jobs underneath. */
export const OneShape: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fan = interpolate(frame, [r(124.2), r(125.2)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  const width = 1640;
  const spanL = 210 + 54;
  const spanW = width - spanL * 2;
  const top = 86 + 110 + 150 + 6;

  return (
    <AbsoluteFill>
      <Top at={r(115.1)}>Foundation model</Top>
      <div style={{ position: "absolute", top: 240, left: 140, width }}>
        <SpecialistMerge
          stages={STAGES}
          input={RAW}
          output={PARTICLES}
          merged={LPM}
          delay={-40}
          badge="ML"
          badgeAt={-40}
          narrowAt={-60}
          panoramaAt={-40}
          panoramaLabel="one collision · every signal"
          sliceAt={-30}
          mergeAt={r(119.3)}
          flowAt={r(121)}
          flowEvery={14}
          width={width}
        />
        <svg width={width} height={170} style={{ position: "absolute", left: 0, top, overflow: "visible" }}>
          {JOBS.map((j, i) => {
            const x = spanL + ((i + 0.5) / JOBS.length) * spanW;
            return (
              <path
                key={j}
                d={`M${width / 2},0 C${width / 2},70 ${x},50 ${x},120`}
                fill="none"
                stroke={`${C.neon}88`}
                strokeWidth={2.5}
                strokeDasharray={260}
                strokeDashoffset={260 * (1 - fan)}
              />
            );
          })}
        </svg>
        {JOBS.map((j, i) => {
          const x = spanL + ((i + 0.5) / JOBS.length) * spanW;
          return (
            <Reveal key={j} delay={r(124.6) + i * 5} style={{ position: "absolute", left: x, top: top + 130, translate: "-50% 0px" }}>
              <div
                style={{
                  padding: "10px 24px",
                  borderRadius: 999,
                  border: `1px solid ${C.neon}88`,
                  background: `${C.neon}14`,
                  fontFamily: F.bold,
                  fontSize: 28,
                  color: C.white,
                  whiteSpace: "nowrap",
                }}
              >
                {j}
              </div>
            </Reveal>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const RowLabel: React.FC<{ text: string; at: number; accent: string }> = ({ text, at, accent }) => (
  <div style={{ width: 210 }}>
    <Kicker delay={at} accent={accent}>
      {text}
    </Kicker>
  </div>
);

/** The same move twice, stacked: language first (three task systems fold
 * into one pretrained model), then the physics row arrives already folded. */
export const LikeLanguage: SceneComponent = ({ start }) => {
  const r = rel(start);
  const physics = useEnter(r(140.0), 16);
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 90 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <RowLabel text="Language" at={r(128.0)} accent={C.white} />
        <SpecialistMerge
          stages={[
            { label: "translation", icon: "globe", at: r(132.3) },
            { label: "summaries", icon: "file", at: r(133.4) },
            { label: "spam filter", icon: "mail", at: r(134.4) },
          ]}
          input={{ label: "text", icon: "chat" }}
          output={{ label: "answers", icon: "check" }}
          merged={{ label: "one pretrained model", sub: "language", icon: "sparkle" }}
          mergeAt={r(136.0)}
          delay={r(128.6)}
          width={1400}
          boxHeight={140}
        />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 20, opacity: physics, translate: `0px ${(1 - physics) * 20}px` }}>
        <RowLabel text="Physics" at={r(140.1)} accent={C.neon} />
        <SpecialistMerge
          stages={STAGES}
          input={RAW}
          output={PARTICLES}
          merged={{ ...LPM, sub: "particle detector" }}
          mergeAt={r(139.0)}
          delay={r(140.0)}
          stagger={0}
          width={1400}
          boxHeight={140}
        />
      </div>
    </AbsoluteFill>
  );
};
