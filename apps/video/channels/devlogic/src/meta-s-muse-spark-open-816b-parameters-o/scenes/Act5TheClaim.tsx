import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Icon, type IconName } from "../../shared/Icons";
import { MacStudio } from "../../shared/MacStudio";
import { ParamField } from "../../shared/ParamField";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { Kicker } from "../../shared/Type";
import { WinBoard } from "../../shared/WinBoard";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { ClaimHeadline } from "../components/ClaimHeadline";
import { Desk } from "../components/Desk";
import { Mark } from "../components/Mark";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const meta = <Mark name="meta" size={36} />;
const nvidia = <Mark name="nvidia" size={36} />;

/** A contender as it stands in the head-to-head: mark, name, country tag. */
const Contender: React.FC<{ mark: React.ReactNode; name: string; accent: string; at: number }> = ({ mark, name, accent, at }) => (
  <Reveal delay={at}>
    <div
      style={{
        width: 560,
        padding: "34px 30px",
        borderRadius: 22,
        border: `2px solid ${accent}`,
        background: `${C.panel}cc`,
        boxShadow: glow(accent, 0.5),
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 18,
      }}
    >
      {mark}
      <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{name}</span>
      <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 4, color: C.gray }}>US · OPEN WEIGHTS</span>
    </div>
  </Reveal>
);

/**
 * The claim as a question, then the one other American model in Meta's
 * table, then the two rows where the distance between them is largest.
 */
export const VsNemotron: SceneComponent = ({ start }) => {
  const t = rel(start);
  const split = t(291.3);
  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <ClaimHeadline size={54} delay={t(281.3)} question />
          <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
            <Contender mark={<Mark name="meta" size={80} delay={t(284.8)} />} name="Muse Spark Open" accent={C.neon} at={t(284.8)} />
            <Reveal delay={t(285.4)}>
              <span style={{ fontFamily: F.display, fontSize: 56, color: C.gray }}>VS</span>
            </Reveal>
            <Contender mark={<Mark name="nvidia" size={80} delay={t(285.8)} />} name="Nemotron 3 Ultra" accent={C.gray} at={t(285.8)} />
          </div>
        </div>
      </Phase>

      <Phase from={split} to={t(304.25) + 10}>
        <div style={{ display: "flex", flexDirection: "column", gap: 70 }}>
          <ScoreDuel
            title="MCP-Atlas"
            sub="agentic tool use"
            entries={[
              { label: "Muse Spark Open", value: 89.2, display: "89.2", at: t(294.2), mark: meta },
              { label: "Nemotron 3 Ultra", value: 63.1, display: "63.1", at: t(296.0), accent: C.gray, mark: nvidia },
            ]}
            lead={0}
            leadAt={t(296.6)}
            gap={{ a: 0, b: 1, label: "+26.1", at: t(296.8), color: C.neon }}
            width={1560}
            barHeight={60}
            delay={split + 4}
          />
          <ScoreDuel
            title="HLE-Diamond"
            sub="reasoning · no tools"
            entries={[
              { label: "Muse Spark Open", value: 26.1, display: "26.1", at: t(300.6), mark: meta },
              { label: "Nemotron 3 Ultra", value: 8.9, display: "8.9", at: t(302.0), accent: C.gray, mark: nvidia },
            ]}
            lead={0}
            leadAt={t(302.5)}
            gap={{ a: 0, b: 1, label: "+17.2", at: t(302.7), color: C.neon }}
            width={1560}
            barHeight={60}
            delay={t(298.65)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The rest of the table as wins rather than figures: who holds each row.
 * The coding rows are held back, undecided, for the next beat — and the
 * claim Meta makes about coding is quoted over them.
 */
export const TopRows: SceneComponent = ({ start }) => {
  const t = rel(start);
  const split = t(309.27);
  const rows: { label: string; sub: string; winner: 0 | 1 }[] = [
    { label: "MCP-Atlas", sub: "tool use", winner: 0 },
    { label: "JobBench", sub: "agentic", winner: 0 },
    { label: "HLE-Diamond", sub: "knowledge", winner: 0 },
    { label: "AA-Omniscience", sub: "knowledge", winner: 0 },
    { label: "ZeroBench", sub: "vision", winner: 0 },
    { label: "SimpleVQA", sub: "vision", winner: 0 },
    { label: "GDPval-AA v2", sub: "agentic", winner: 1 },
    { label: "SciCode", sub: "science code", winner: 1 },
    { label: "BabyVision", sub: "vision", winner: 1 },
  ];
  const sides: [{ label: string; accent: string }, { label: string; accent: string }] = [
    { label: "Muse Spark Open", accent: C.neon },
    { label: "a rival", accent: C.qwen },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 6}>
        <WinBoard
          sides={sides}
          contests={rows.map((r, i) => ({ ...r, at: t(304.8) + i * 9 }))}
          cols={3}
          tileWidth={460}
          tileHeight={128}
          delay={t(304.4)}
        />
      </Phase>
      <Phase from={split} to={t(315.37) + 10}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <Reveal delay={split + 2}>
            <Kicker>the coding rows</Kicker>
          </Reveal>
          <WinBoard
            sides={sides}
            contests={[
              { label: "Terminal-Bench 2.1", sub: "agentic coding", winner: null },
              { label: "DeepSWE 1.1", sub: "software engineering", winner: null },
            ]}
            cols={2}
            tally={false}
            tileWidth={560}
            tileHeight={150}
            delay={split + 6}
          />
          <Reveal delay={t(311.43)}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: F.bold, fontSize: 60, color: C.white }}>
                <span style={{ color: C.teal }}>“</span>Built for <span style={{ color: C.neon }}>coding</span> and agentic work
                <span style={{ color: C.teal }}>”</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 14, marginTop: 18 }}>
                <Mark name="meta" size={40} delay={t(311.6)} />
                <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray }}>META · LAUNCH POST</span>
              </div>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The two coding benchmarks, every open contender Meta lists on them, with
 * where each lab is from. Kimi, GLM and Qwen share the amber; Muse is the
 * one row that stays neon.
 */
export const CodingRows: SceneComponent = ({ start }) => {
  const t = rel(start);
  const split = t(320.2);
  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 6}>
        <ScoreDuel
          title="Terminal-Bench 2.1"
          sub="Meta's table"
          entries={[
            { label: "Kimi K3", value: 85.0, display: "85.0", tag: "China", accent: C.qwen, at: t(315.7) },
            { label: "GLM 5.3", value: 83.9, display: "83.9", tag: "China", accent: C.qwen, at: t(316.2) },
            { label: "Qwen3.8", value: 82.0, display: "82.0", tag: "China", accent: C.qwen, at: t(316.6) },
            { label: "Beam", value: 80.1, display: "80.1", accent: C.gray, at: t(317.0) },
            { label: "Muse Spark Open", value: 76.4, display: "76.4", tag: "US", mark: meta, at: t(318.01) },
          ]}
          gap={{ a: 0, b: 4, label: "−8.6", at: t(318.9), color: C.danger }}
          width={1560}
          barHeight={60}
          delay={t(315.4)}
        />
      </Phase>
      <Phase from={split} to={t(328.39) + 10}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
          <ScoreDuel
            title="DeepSWE 1.1"
            sub="Meta's table"
            entries={[
              { label: "Kimi K3", value: 68, display: "68", tag: "China", accent: C.qwen, at: t(321.0) },
              { label: "GLM 5.3", value: 67, display: "67", tag: "China", accent: C.qwen, at: t(321.4) },
              { label: "Mistral Large 4", value: 62, display: "62", tag: "France", accent: C.gray, at: t(321.8) },
              { label: "Muse Spark Open", value: 60, display: "60", tag: "US", mark: meta, at: t(322.4) },
            ]}
            lead={0}
            leadAt={t(324.8)}
            gap={{ a: 0, b: 3, label: "−8", at: t(323.2), color: C.danger }}
            width={1560}
            barHeight={60}
            delay={split + 4}
          />
          <Reveal delay={t(324.7)}>
            <div
              style={{
                padding: "16px 34px",
                borderRadius: 999,
                border: `2px solid ${C.qwen}`,
                background: `${C.qwen}18`,
                fontFamily: F.bold,
                fontSize: 36,
                color: C.white,
              }}
            >
              top coding scores · <span style={{ color: C.qwen }}>Chinese labs</span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The headline again, and this time the word that does the work is lit. */
export const American: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ClaimHeadline size={78} delay={t(328.45)} litAt={t(329.2)} />
    </AbsoluteFill>
  );
};

/** One asterisk card: a big index, a title, and its conditions. */
const Asterisk: React.FC<{
  n: number;
  title: string;
  icon: IconName;
  /** Frame the card fills. Omit to leave it an empty, dashed slot. */
  at?: number;
  slotAt: number;
  mark?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ n, title, icon, at, slotAt, mark, children }) => {
  const frame = useCurrentFrame();
  const slot = useEnter(slotAt, 14);
  const on = at === undefined ? 0 : interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 520,
        height: 560,
        borderRadius: 24,
        padding: 42,
        border: `2px ${on > 0.5 ? "solid" : "dashed"} ${on > 0.5 ? C.neon : `${C.gray}55`}`,
        background: on > 0.5 ? `${C.panel}dd` : "transparent",
        boxShadow: on > 0.5 ? glow(C.neon, 0.5 * on) : "none",
        opacity: slot,
        translate: `0px ${(1 - slot) * 20}px`,
        display: "flex",
        flexDirection: "column",
        gap: 26,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: F.display, fontSize: 90, lineHeight: 1, color: on > 0.5 ? C.neon : `${C.gray}66`, textShadow: on > 0.5 ? textGlow(C.neon, 0.6) : "none" }}>
          *{n}
        </span>
        <div style={{ opacity: on }}>{mark ?? <Icon name={icon} size={56} color={C.neon} />}</div>
      </div>
      <div style={{ opacity: on, translate: `0px ${(1 - on) * 14}px`, display: "flex", flexDirection: "column", gap: 24 }}>
        <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white, lineHeight: 1.1 }}>{title}</span>
        {children}
      </div>
    </div>
  );
};

const Term: React.FC<{ ok: boolean | null; label: string; at: number }> = ({ ok, label, at }) => (
  <Reveal delay={at} y={12}>
    <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.regular, fontSize: 30, color: C.white }}>
      <Icon name={ok === null ? "alert" : ok ? "check" : "cross"} size={32} color={ok === null ? C.qwen : ok ? C.neon : C.danger} />
      {label}
    </div>
  </Reveal>
);

/**
 * Three slots open at once; the first two fill as they are named. The third
 * stays a dashed outline — it is the next scene.
 */
export const Asterisks: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Asterisk n={1} title="Self-reported" icon="chart" at={t(333.09)} slotAt={t(331.7)} mark={<Mark name="meta" size={60} delay={t(333.09)} />}>
        <Term ok={null} label="measured by Meta" at={t(334.0)} />
      </Asterisk>
      <Asterisk n={2} title="Muse Model License" icon="file" at={t(335.65)} slotAt={t(331.9)}>
        <Term ok={null} label="limited commercial terms" at={t(337.6)} />
        <Term ok label="free for many devs" at={t(340.43)} />
        <Term ok={false} label="not classic open source" at={t(341.9)} />
      </Asterisk>
      <Asterisk n={3} title="Kernels" icon="gpu" slotAt={t(332.1)} />
    </AbsoluteFill>
  );
};

/** The third asterisk on its own: the kernel speed-up against the end-to-end one. */
export const Kernels: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 80 }}>
      <Reveal delay={t(344.3)}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <span style={{ fontFamily: F.display, fontSize: 90, color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>*3</span>
          <Mark name="meta" size={64} delay={t(344.4)} />
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>Helion GPU kernels</span>
            <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray }}>IN SGLANG</span>
          </div>
        </div>
      </Reveal>
      <BarCompare
        items={[
          { label: "Kernel level", value: 3.95, display: "up to 3.95×", accent: C.neon },
          { label: "End to end", value: 1.03, display: "1.03× · +3%", accent: C.qwen },
        ]}
        max={4}
        delays={[t(349.2), t(352.4)]}
        width={1400}
        barHeight={80}
      />
      <Reveal delay={t(353.2)}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "14px 28px", borderRadius: 14, background: `${C.panel}cc`, border: `1px solid ${C.gray}44` }}>
          <Mark name="amd" size={60} delay={t(353.2)} />
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>MI350</span>
          <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray }}>END TO END</span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** One runtime the weights load into. */
const Runtime: React.FC<{ name: string; mark?: React.ReactNode; at: number }> = ({ name, mark, at }) => (
  <Reveal delay={at}>
    <div
      style={{
        width: 330,
        height: 200,
        borderRadius: 20,
        background: `${C.panel}dd`,
        border: `1.5px solid ${C.neon}88`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 18,
      }}
    >
      {mark ?? <Icon name="terminal" size={60} color={C.neon} />}
      <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{name}</span>
    </div>
  </Reveal>
);

/** Where the weights are, and every runtime that loads them, wired as they are named. */
export const WhereToGet: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const ats = [t(359.9), t(360.9), t(361.9), t(363.4)];
  const xs = [-555, -185, 185, 555];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ position: "relative", width: 1500, height: 760 }}>
        <svg width={1500} height={760} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          {xs.map((x, i) => {
            const p = interpolate(frame, [ats[i] - 8, ats[i] + 6], [0, 1], { ...clamp, easing: EASE });
            const x2 = 750 + x;
            return (
              <path
                key={i}
                d={`M 750 290 C 750 400, ${x2} 400, ${x2} 520`}
                stroke={C.neon}
                strokeWidth={3}
                fill="none"
                pathLength={1}
                strokeDasharray={`${p} 1`}
                opacity={0.8}
              />
            );
          })}
        </svg>
        <div style={{ position: "absolute", left: 0, right: 0, top: 30, display: "flex", justifyContent: "center" }}>
          <Reveal delay={t(356.5)}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 26,
                padding: "30px 46px",
                borderRadius: 24,
                border: `2px solid ${C.neon}`,
                background: `${C.bgDeep}ee`,
                boxShadow: glow(C.neon, 0.8),
              }}
            >
              <Mark name="huggingface" size={120} delay={t(356.5)} />
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>Hugging Face</span>
                <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.neon }}>WEIGHTS · OUT NOW</span>
              </div>
            </div>
          </Reveal>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 520, display: "flex", justifyContent: "center", gap: 40 }}>
          <Runtime name="vLLM" mark={<Mark name="vllm" size={80} delay={ats[0]} />} at={ats[0]} />
          <Runtime name="SGLang" at={ats[1]} />
          <Runtime name="llama.cpp" at={ats[2]} />
          <Runtime name="Apple MLX" mark={<Mark name="apple" size={80} delay={ats[3]} />} at={ats[3]} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Stat: React.FC<{ value: string; label: string; at: number; accent: string }> = ({ value, label, at, accent }) => (
  <Reveal delay={at} x={30} y={0}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
      <span style={{ fontFamily: F.display, fontSize: 96, color: accent, textShadow: textGlow(accent, 0.7), width: 260, textAlign: "right" }}>
        {value}
      </span>
      <span style={{ fontFamily: F.mono, fontSize: 28, letterSpacing: 4, color: C.gray, textTransform: "uppercase" }}>{label}</span>
    </div>
  </Reveal>
);

/**
 * The opening image again, now that each part of it has been explained: the
 * whole mass, the sliver one token wakes, and the two boxes on the desk.
 */
export const Shape: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 120 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
        <ParamField cells={816} cols={51} cell={12} gap={4} active={42} routeAt={t(366.0)} rerouteEvery={16} revealOver={20} delay={t(365.3)} seed="shape" />
        <div style={{ display: "flex", gap: 50, alignItems: "flex-end", marginTop: 30 }}>
          <MacStudio width={270} lit={1} delay={t(365.6)} />
          <MacStudio width={270} lit={1} delay={t(365.8)} />
        </div>
        <Desk width={720} delay={t(365.5)} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
        <Stat value="816B" label="knowledge" at={t(368.0)} accent={C.teal} />
        <Stat value="42B" label="per token" at={t(370.3)} accent={C.neon} />
        <Stat value="1 TB" label="on a desk" at={t(372.4)} accent={C.white} />
      </div>
    </AbsoluteFill>
  );
};
