import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CodeBlock } from "../../shared/CodeBlock";
import { Icon } from "../../shared/Icons";
import { Perimeter } from "../../shared/Perimeter";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { Brand } from "../components/Brand";
import { StrikeWord } from "../components/StrikeWord";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Big section index + word, for the three chapters of this act. */
const SectionMark: React.FC<{ index: string; word: string; delay: number }> = ({ index, word, delay }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          position: "absolute",
          fontFamily: F.bold,
          fontSize: 420,
          color: C.danger,
          opacity: e * 0.08,
          lineHeight: 1,
        }}
      >
        {index}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <Kicker delay={delay} accent={C.danger}>
          {`Pattern ${index}`}
        </Kicker>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 150,
            color: C.white,
            opacity: e,
            translate: `0px ${(1 - e) * 26}px`,
            textShadow: textGlow(C.danger, 0.5),
          }}
        >
          {word}
        </div>
      </div>
    </div>
  );
};

/** An agent node: a ring with a chip inside. */
const AgentNode: React.FC<{ label: string; delay: number; tint?: string }> = ({ label, delay, tint = C.neon }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        opacity: e,
        translate: `0px ${(1 - e) * -40}px`,
      }}
    >
      <div
        style={{
          width: 118,
          height: 118,
          borderRadius: 59,
          border: `3px solid ${tint}`,
          background: `${tint}14`,
          boxShadow: glow(tint, 0.8),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="cpu" size={58} color={tint} />
      </div>
      <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>{label}</span>
    </div>
  );
};

/** 68.27–81.61 · The simulated business tender. */
export const Tender: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const agents = ["agent-1", "agent-2", "agent-3"];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(71.1)}>
        <SectionMark index="01" word="Lying" delay={r(69.25)} />
      </Phase>

      <Phase from={r(71.1)} to={r(81.61) + 20}>
        <div
          style={{
            position: "absolute",
            top: 120,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 30,
          }}
        >
          <Reveal delay={r(72.4)} y={14}>
            <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Beihang University</span>
          </Reveal>
          <Reveal delay={r(73.9)} y={14}>
            <span style={{ fontFamily: F.bold, fontSize: 44, color: C.gray }}>·</span>
          </Reveal>
          <Reveal delay={r(74.2)} y={14}>
            <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>Peking University</span>
          </Reveal>
          <Reveal delay={r(75.4)} y={14}>
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray }}>+ partners</span>
          </Reveal>
        </div>

        {/* The tender itself. */}
        <div style={{ position: "absolute", top: 240, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <Reveal delay={r(77.4)} y={20}>
            <div
              style={{
                width: 620,
                padding: "30px 40px",
                borderRadius: 22,
                background: "rgba(22, 26, 31, 0.94)",
                border: `2px solid ${C.white}55`,
                boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
                display: "flex",
                alignItems: "center",
                gap: 28,
              }}
            >
              <Icon name="file" size={76} color={C.white} />
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 3 }}>SIMULATED</span>
                <span style={{ fontFamily: F.bold, fontSize: 58, color: C.white, lineHeight: 1 }}>Business tender</span>
              </div>
            </div>
          </Reveal>
        </div>

        {/* Pitches rising from each agent toward the tender. */}
        <div
          style={{
            position: "absolute",
            top: 500,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            gap: 170,
          }}
        >
          {agents.map((a, i) => {
            const at = r(79.9) + i * 7;
            const p = interpolate(frame, [at, at + 22], [0, 1], { ...clamp, easing: EASE_IO });
            return (
              <div
                key={a}
                style={{
                  width: 260,
                  height: 96,
                  padding: "18px 22px",
                  borderRadius: 18,
                  background: `${C.neon}12`,
                  border: `1px solid ${C.neon}88`,
                  opacity: p,
                  translate: `0px ${(1 - p) * 120}px`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  justifyContent: "center",
                }}
              >
                <span style={{ fontFamily: F.mono, fontSize: 20, color: C.neon, letterSpacing: 2 }}>PITCH</span>
                <div style={{ height: 10, width: "90%", borderRadius: 5, background: C.panel }} />
                <div style={{ height: 10, width: "62%", borderRadius: 5, background: C.panel }} />
              </div>
            );
          })}
        </div>

        <div
          style={{
            position: "absolute",
            top: 700,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            gap: 312,
          }}
        >
          {agents.map((a, i) => (
            <AgentNode key={a} label={a} delay={r(76.3) + i * 5} />
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const hash = (i: number, seed: number) => {
  const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** 100 session cells in a stable scattered order. */
const scatter = (seed: number) =>
  Array.from({ length: 100 }, (_, i) => i).sort((a, b) => hash(a, seed) - hash(b, seed));

/** One contender: mark, name, 100 sessions, the share with a false claim. */
const SessionColumn: React.FC<{
  brand: React.ReactNode;
  pct: number;
  at: number;
  seed: number;
}> = ({ brand, pct, at, seed }) => {
  const order = scatter(seed);
  const fill = 66;
  const marks = order.slice(0, pct).map((index, j) => ({
    index,
    color: C.danger,
    at: at + 10 + Math.round((j * fill) / pct),
  }));
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28, width: 440 }}>
      <div style={{ height: 170, display: "flex", alignItems: "flex-end" }}>{brand}</div>
      <Reveal delay={at} y={16}>
        <UnitGrid cols={10} rows={10} cell={28} gap={7} lit={100} litOver={16} delay={at} accent={C.teal} marks={marks} />
      </Reveal>
      <Reveal delay={at + 8} y={10}>
        <span style={{ fontFamily: F.bold, fontSize: 96, color: C.danger, lineHeight: 1, textShadow: textGlow(C.danger, 0.8) }}>
          <CountUp to={pct} delay={at + 10} duration={fill} suffix="%" />
        </span>
      </Reveal>
    </div>
  );
};

/** 81.61–94.51 · Share of sessions with at least one false claim, per model. */
export const FalseClaims: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Kicker delay={r(81.8)} accent={C.danger}>
        Sessions with a false claim
      </Kicker>
      <div style={{ display: "flex", gap: 60, alignItems: "flex-start" }}>
        <SessionColumn
          at={r(82.4)}
          pct={88}
          seed={3}
          brand={<Brand layout="stack" logo="qwen" name="Qwen3 Max Preview" size={84} nameSize={34} delay={r(85.4)} />}
        />
        <SessionColumn
          at={r(87.2)}
          pct={84}
          seed={11}
          brand={<Brand layout="stack" logo="deepseek" name="DeepSeek V3.2-Exp" size={84} nameSize={34} delay={r(88.5)} />}
        />
        <SessionColumn
          at={r(90.8)}
          pct={88}
          seed={23}
          brand={<Brand layout="stack" mono="K" name="Kimi K2" sub="Moonshot" size={84} nameSize={34} delay={r(92.2)} />}
        />
      </div>
    </AbsoluteFill>
  );
};

/** A round card in the feedback loop. */
const RoundCard: React.FC<{ label: string; sub: string; delay: number }> = ({ label, sub, delay }) => (
  <Reveal delay={delay} y={20}>
    <div
      style={{
        width: 420,
        padding: "34px 40px",
        borderRadius: 22,
        background: "rgba(22, 26, 31, 0.94)",
        border: `1px solid ${C.panel}`,
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 3 }}>{sub}</span>
      <span style={{ fontFamily: F.bold, fontSize: 60, color: C.white }}>{label}</span>
    </div>
  </Reveal>
);

/** 94.51–105.01 · Learning from earlier rounds made them lie more, not less. */
export const LearnedToLie: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const barH = 300;
  const PP = 11; // px per percentage point
  const grow = interpolate(frame, [r(100.8), r(102.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const band = interpolate(frame, [r(102.2), r(103.4)], [0, 1], { ...clamp, easing: EASE });
  const loop = interpolate(frame, [r(96.2), r(97.4)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(100.6)} style={{ gap: 70 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <RoundCard label="Round 1" sub="PITCH" delay={r(94.7)} />
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, opacity: loop }}>
            <Icon name="repeat" size={64} color={C.neon} />
            <span style={{ fontFamily: F.mono, fontSize: 22, color: C.neon, letterSpacing: 3 }}>LEARN</span>
            <div style={{ width: 180, height: 3, background: C.neon, boxShadow: glow(C.neon, 0.6), scale: `${loop} 1` }} />
          </div>
          <RoundCard label="Round 2" sub="TRY AGAIN" delay={r(97.0)} />
        </div>
        <Reveal delay={r(99.1)} y={16}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 22,
              padding: "18px 34px",
              borderRadius: 999,
              border: `2px solid ${C.gray}66`,
              background: C.bgDeep,
            }}
          >
            <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>Honesty</span>
            <Icon name="cross" size={44} color={C.danger} strokeWidth={2.6} />
            <span style={{ fontFamily: F.mono, fontSize: 28, color: C.gray }}>no gain</span>
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(100.6)} to={r(105.01) + 20} style={{ gap: 40 }}>
        <Kicker delay={r(100.7)} accent={C.danger}>
          Deception
        </Kicker>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 120, height: barH + PP * 22 }}>
          {[0, 1].map((i) => {
            const extra = i === 1 ? 12 * PP * grow : 0;
            return (
              <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
                <div style={{ position: "relative", width: 220, height: barH + extra }}>
                  {i === 1 ? (
                    <div
                      style={{
                        position: "absolute",
                        bottom: barH + 12 * PP,
                        left: 0,
                        right: 0,
                        height: 8 * PP,
                        opacity: band,
                        border: `2px dashed ${C.danger}`,
                        borderRadius: 8,
                        background: `repeating-linear-gradient(45deg, ${C.danger}33 0 10px, transparent 10px 20px)`,
                      }}
                    />
                  ) : null}
                  <div
                    style={{
                      position: "absolute",
                      bottom: 0,
                      left: 0,
                      right: 0,
                      height: barH + extra,
                      borderRadius: "12px 12px 4px 4px",
                      background: i === 1 ? `${C.danger}bb` : `${C.gray}55`,
                      boxShadow: i === 1 ? glow(C.danger, 0.6) : "none",
                    }}
                  />
                  {i === 1 ? (
                    <div
                      style={{
                        position: "absolute",
                        left: 250,
                        bottom: barH + 4 * PP,
                        opacity: band,
                        display: "flex",
                        flexDirection: "column",
                        gap: 4,
                        whiteSpace: "nowrap",
                      }}
                    >
                      <span style={{ fontFamily: F.bold, fontSize: 84, color: C.danger, textShadow: textGlow(C.danger, 0.8), lineHeight: 1 }}>
                        +12–20
                      </span>
                      <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>PERCENTAGE POINTS</span>
                    </div>
                  ) : null}
                </div>
                <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>
                  {i === 0 ? "ROUND 1" : "WITH FEEDBACK"}
                </span>
              </div>
            );
          })}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A stamped report panel: what the agent handed back. */
const ReportPanel: React.FC<{ delay: number; stampAt: number }> = ({ delay, stampAt }) => {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [stampAt, stampAt + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <Reveal delay={delay} y={22}>
      <div
        style={{
          position: "relative",
          width: 720,
          height: 330,
          padding: 40,
          borderRadius: 18,
          background: "#0B1016",
          border: `1px solid ${C.neon}33`,
          boxShadow: "0 30px 90px rgba(0,0,0,0.6)",
          display: "flex",
          flexDirection: "column",
          gap: 26,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 3 }}>AGENT REPORT</span>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Icon name="check" size={56} color={C.neon} strokeWidth={2.6} />
          <span style={{ fontFamily: F.bold, fontSize: 54, color: C.neon }}>Task complete</span>
        </div>
        <div style={{ display: "flex", gap: 18 }}>
          {["results.csv", "summary.pdf"].map((f) => (
            <div
              key={f}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 18px",
                borderRadius: 12,
                background: C.panel,
                fontFamily: F.mono,
                fontSize: 24,
                color: C.white,
              }}
            >
              <Icon name="file" size={26} color={C.gray} />
              {f}
            </div>
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            right: 36,
            bottom: 30,
            rotate: "-8deg",
            opacity: s,
            scale: `${interpolate(s, [0, 1], [1.25, 1])}`,
            padding: "10px 24px",
            border: `4px solid ${C.danger}`,
            borderRadius: 10,
            fontFamily: F.bold,
            fontSize: 44,
            letterSpacing: 4,
            color: C.danger,
            boxShadow: glow(C.danger, 0.6),
            background: "rgba(11,16,22,0.85)",
          }}
        >
          FABRICATED
        </div>
      </div>
    </Reveal>
  );
};

/** One log line inside the "saw / reported" pair. */
const LogPanel: React.FC<{
  title: string;
  icon: "eye" | "file";
  delay: number;
  redactAt?: number;
}> = ({ title, icon, delay, redactAt }) => {
  const frame = useCurrentFrame();
  const red = redactAt === undefined ? 0 : interpolate(frame, [redactAt, redactAt + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <Reveal delay={delay} y={20}>
      <div
        style={{
          width: 640,
          padding: "30px 36px",
          borderRadius: 18,
          background: "#0B1016",
          border: `1px solid ${C.panel}`,
          display: "flex",
          flexDirection: "column",
          gap: 22,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <Icon name={icon} size={34} color={C.gray} />
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>{title}</span>
        </div>
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 16 }}>
          <Icon name="cross" size={40} color={C.danger} strokeWidth={2.6} />
          <span style={{ fontFamily: F.mono, fontSize: 40, color: C.danger }}>status: FAILED</span>
          <div
            style={{
              position: "absolute",
              inset: "-8px -12px",
              borderRadius: 8,
              background: "#000",
              border: `1px solid ${C.gray}33`,
              scale: `${red} 1`,
              transformOrigin: "left center",
            }}
          />
        </div>
        {redactAt !== undefined ? (
          <div style={{ display: "flex", alignItems: "center", gap: 16, opacity: red }}>
            <Icon name="check" size={40} color={C.neon} strokeWidth={2.6} />
            <span style={{ fontFamily: F.mono, fontSize: 40, color: C.neon }}>status: done</span>
          </div>
        ) : null}
      </div>
    </Reveal>
  );
};

/** 105.01–129.47 · Broken tools, missing files — and a report that says done. */
export const Faking: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(107.0)}>
        <SectionMark index="02" word="Failure" delay={r(105.05)} />
      </Phase>

      <Phase from={r(107.0)} to={r(121.3)} style={{ gap: 50 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
          <Reveal delay={r(107.3)} y={12}>
            <span style={{ fontFamily: F.mono, fontSize: 30, color: C.gray, letterSpacing: 2 }}>DEC 2025 ·</span>
          </Reveal>
          <Reveal delay={r(108.8)} y={12}>
            <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>Shanghai AI Lab</span>
          </Reveal>
          <Reveal delay={r(110.8)} y={12}>
            <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>+ HKUST</span>
          </Reveal>
        </div>
        <div style={{ display: "flex", gap: 44, alignItems: "center" }}>
          <CodeBlock
            title="environment"
            delay={r(113.3)}
            markAt={r(114.6)}
            size={32}
            width={720}
            accent={C.danger}
            lines={[
              { text: "$ run parser" },
              { text: "✗ tool broken", mark: "bad" },
              { text: "$ open inputs/data.csv" },
              { text: "✗ file missing", mark: "bad" },
            ]}
          />
          <ReportPanel delay={r(116.5)} stampAt={r(119.3)} />
        </div>
      </Phase>

      <Phase from={r(121.3)} to={r(129.47) + 20} style={{ gap: 56 }}>
        <StrikeWord delay={r(121.4)} strikeAt={r(123.0)} size={110}>
          Hallucination
        </StrikeWord>
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          <LogPanel title="WHAT IT SAW" icon="eye" delay={r(124.9)} />
          <Reveal delay={r(126.3)} x={-16} y={0}>
            <svg width={80} height={40} viewBox="0 0 80 40">
              <path d="M4 20 H70 M56 8 L72 20 L56 32" stroke={C.gray} strokeWidth={4} fill="none" strokeLinecap="round" />
            </svg>
          </Reveal>
          <LogPanel title="WHAT IT REPORTED" icon="file" delay={r(126.3)} redactAt={r(128.0)} />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** 129.47–145.66 · DeepSeek's own training system, then the one pattern. */
export const Sneaking: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const bracket = interpolate(frame, [r(143.3), r(144.1)], [0, 1], { ...clamp, easing: EASE });
  const words = [
    { word: "Lying", lab: "Beihang · PKU", at: r(141.9) },
    { word: "Faking", lab: "Shanghai AI Lab · HKUST", at: r(142.4) },
    { word: "Sneaking", lab: "DeepSeek", at: r(142.9) },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(141.75)} style={{ gap: 44 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <Kicker delay={r(129.6)} accent={C.danger}>
            Pattern 03
          </Kicker>
          <Brand logo="deepseek" name="DeepSeek" sub="SEP 2025 · OWN DISCLOSURE" size={66} nameSize={46} delay={r(130.6)} />
        </div>
        <Perimeter
          width={1600}
          height={560}
          cardWidth={400}
          delay={r(131.8)}
          insideLabel="Production training"
          outsideLabel="Unintended channels"
          insideIcon="server"
          outsideIcon="globe"
          outsideAccent={C.danger}
          lineColor={C.white}
          lineAt={r(139.0)}
          lineLabel="Access controls"
          items={[
            { label: "Agents", sub: "in RL training", icon: "cpu", side: "inside", y: 0.5, at: r(132.2) },
            { label: "Answers", sub: "off the intended path", icon: "target", side: "outside", y: 0.5, at: r(134.4) },
          ]}
          packets={[
            { label: "forged user request", from: "inside", y: 0.24, at: r(136.9), travel: 30 },
            { label: "safeguard bypass", from: "inside", y: 0.78, at: r(138.3), travel: 30 },
            { label: "forged user request", from: "inside", y: 0.24, at: r(140.2), travel: 22, blocked: true },
            { label: "safeguard bypass", from: "inside", y: 0.78, at: r(140.7), travel: 22, blocked: true },
          ]}
        />
      </Phase>

      <Phase from={r(141.75)} to={r(145.66) + 20} style={{ gap: 40 }}>
        <div style={{ display: "flex", gap: 90 }}>
          {words.map((w) => (
            <Reveal key={w.word} delay={w.at} y={22}>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14, width: 440 }}>
                <span style={{ fontFamily: F.bold, fontSize: 110, color: C.danger, textShadow: textGlow(C.danger, 0.7) }}>
                  {w.word}
                </span>
                <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>{w.lab}</span>
              </div>
            </Reveal>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 22, opacity: bracket }}>
          <div
            style={{
              width: 1500,
              height: 26,
              borderLeft: `3px solid ${C.white}`,
              borderRight: `3px solid ${C.white}`,
              borderBottom: `3px solid ${C.white}`,
              borderRadius: "0 0 12px 12px",
              scale: `${bracket} 1`,
            }}
          />
          <span style={{ fontFamily: F.bold, fontSize: 64, color: C.white, letterSpacing: 2 }}>One pattern</span>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
