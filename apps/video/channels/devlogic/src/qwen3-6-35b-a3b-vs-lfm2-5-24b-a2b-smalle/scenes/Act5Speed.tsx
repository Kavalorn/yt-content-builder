import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ControlLoop } from "../../shared/ControlLoop";
import { CostSheet } from "../../shared/CostSheet";
import { Icon, type IconName } from "../../shared/Icons";
import { LaptopFrame } from "../../shared/LaptopFrame";
import { Logo } from "../../shared/Logo";
import { RaceLanes } from "../../shared/RaceLanes";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { DIR, LFM, LfmMark, NAME, QWEN, QwenMark } from "../components/models";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Device header: maker mark + chip name + what is being measured. */
const Device: React.FC<{ logo: React.ReactNode; name: string; sub: string; at: number }> = ({
  logo,
  name,
  sub,
  at,
}) => (
  <Reveal delay={at} y={16}>
    <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
      {logo}
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span style={{ fontFamily: F.bold, fontSize: 58, color: C.white, whiteSpace: "nowrap" }}>{name}</span>
        <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>{sub}</span>
      </div>
    </div>
  </Reveal>
);

/** Decode speed as a race to write the same 1,000-token answer. */
const TokenRace: React.FC<{ lfm: number; qwen: number; at: number; unitFrames: number }> = ({
  lfm,
  qwen,
  at,
  unitFrames,
}) => (
  <RaceLanes
    lanes={[
      { label: "LFM2.5", sub: "1,000 tokens", time: 1000 / lfm, display: `${lfm} tok/s`, accent: LFM, mark: <LfmMark size={56} /> },
      { label: "Qwen3.6", sub: "1,000 tokens", time: 1000 / qwen, display: `${qwen} tok/s`, accent: QWEN, mark: <QwenMark size={56} /> },
    ]}
    startAt={at}
    unitFrames={unitFrames}
    doneLabel="done"
    runningLabel="writing…"
    width={1600}
    laneHeight={110}
    labelWidth={400}
    delay={at - 10}
  />
);

// ── 297.06 · Speed, on an Apple M5 Max ──────────────────────────
export const AppleRace: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 70, width: 1600 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <Kicker delay={r(298.0)}>decode speed · on-device</Kicker>
          <div style={{ display: "flex", gap: 30 }}>
            <Reveal delay={r(299.0)} y={10}>
              <span style={{ fontFamily: F.mono, fontSize: 28, color: LFM }}>2B active</span>
            </Reveal>
            <Reveal delay={r(299.4)} y={10}>
              <span style={{ fontFamily: F.mono, fontSize: 28, color: QWEN }}>3B active</span>
            </Reveal>
          </div>
        </div>
        <Device
          logo={<Logo name="apple" dir={DIR} size={96} plate delay={r(303.0)} />}
          name="Apple M5 Max"
          sub="TOKENS PER SECOND · DECODE"
          at={r(303.0)}
        />
        <TokenRace lfm={184} qwen={118} at={r(303.7)} unitFrames={18} />
      </div>
    </AbsoluteFill>
  );
};

// ── 310.80 · AMD, then memory ───────────────────────────────────
export const AmdMemory: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(317.55)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 70, width: 1600 }}>
          <Device
            logo={<Logo name="amd" dir={DIR} size={96} plate delay={r(310.9)} />}
            name="AMD Ryzen AI Max+ 395"
            sub="TOKENS PER SECOND · DECODE"
            at={r(310.9)}
          />
          <TokenRace lfm={114} qwen={67} at={r(311.8)} unitFrames={10} />
        </div>
      </Phase>
      <Phase from={r(317.45)} to={r(322.64)}>
        <div style={{ display: "flex", flexDirection: "column", gap: 50, width: 1500 }}>
          <Kicker delay={r(317.5)}>memory to run it · M5 Max</Kicker>
          <BarCompare
            items={[
              { label: "LFM2.5", value: 15, display: "15 GB", accent: LFM },
              { label: "Qwen3.6", value: 22, display: "22 GB", accent: QWEN },
            ]}
            max={24}
            width={1500}
            barHeight={96}
            delay={r(317.6)}
            stagger={8}
          />
          <Reveal delay={r(319.6)} y={10}>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>
              RYZEN AI MAX+ 395 · 16 GB VS 23 GB
            </span>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * 1,024 requests as 1,024 dots. `count` is how many are in flight; the rest
 * fade out in a fixed random order, so going from a crowd to one request and
 * back is a visible emptying and refilling of the same grid.
 */
const Crowd: React.FC<{ count: number }> = ({ count }) => {
  const side = 32;
  return (
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${side}, 11px)`, gap: 4 }}>
      {Array.from({ length: side * side }, (_, i) => {
        const rank = i === 528 ? 0 : 1 + Math.floor(random(`crowd-${i}`) * 1023);
        const on = rank < count;
        return (
          <div
            key={i}
            style={{
              width: 11,
              height: 11,
              borderRadius: 3,
              background: on ? C.white : `${C.gray}22`,
              opacity: on ? 0.85 : 1,
              boxShadow: on && count < 4 ? glow(C.white, 1.2) : "none",
            }}
          />
        );
      })}
    </div>
  );
};

/** Output throughput pair on its own scale, numbers counting up. */
const Throughput: React.FC<{ lfm: number; qwen: number; max: number; at: number; note: string; noteColor: string }> = ({
  lfm,
  qwen,
  max,
  at,
  note,
  noteColor,
}) => {
  const frame = useCurrentFrame();
  const g = interpolate(frame, [at, at + 30], [0, 1], { ...clamp, easing: EASE });
  const noteP = interpolate(frame, [at + 30, at + 44], [0, 1], { ...clamp, easing: EASE });
  const track = 760;
  const bar = (mark: React.ReactNode, v: number, color: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
      {mark}
      <div style={{ position: "relative", width: track, height: 76, borderRadius: 12, background: `${C.panel}88` }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: (v / max) * track,
            borderRadius: 12,
            background: `linear-gradient(90deg, ${color}44, ${color})`,
            boxShadow: glow(color, 0.6),
            transformOrigin: "left center",
            scale: `${g} 1`,
          }}
        />
      </div>
      <span
        style={{
          width: 230,
          fontFamily: F.bold,
          fontSize: 54,
          color,
          fontVariantNumeric: "tabular-nums",
          textShadow: textGlow(color, 0.5),
        }}
      >
        {Math.round(v * g).toLocaleString("en-US")}
      </span>
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
      <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>OUTPUT TOKENS / SECOND</span>
      {bar(<LfmMark size={60} />, lfm, LFM)}
      {bar(<QwenMark size={60} />, qwen, QWEN)}
      <span
        style={{
          fontFamily: F.bold,
          fontSize: 46,
          color: noteColor,
          textShadow: textGlow(noteColor, 0.5),
          opacity: noteP,
          translate: `0 ${(1 - noteP) * 12}px`,
        }}
      >
        {note}
      </span>
    </div>
  );
};

// ── 322.64 · One B300: crowds against a single request ──────────
export const ServingCrowds: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const empty = interpolate(frame, [r(334.2), r(334.9)], [1024, 1], { ...clamp, easing: EASE });
  const refill = interpolate(frame, [r(340.1), r(341.0)], [1, 1024], { ...clamp, easing: EASE });
  const count = frame < r(340.1) ? Math.round(empty) : Math.round(refill);
  const crowdLabel = count > 1 ? "1,024 requests in flight" : "1 request in flight";
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 50, width: 1640 }}>
        <Device
          logo={<Logo name="nvidia" dir={DIR} size={110} delay={r(322.7)} />}
          name="NVIDIA B300"
          sub="SGLANG · BF16 · SUSTAINED LOAD"
          at={r(322.7)}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <Reveal delay={r(323.4)} y={18}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
              <Crowd count={count} />
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.white, letterSpacing: 2 }}>{crowdLabel}</span>
            </div>
          </Reveal>
          <div style={{ position: "relative", width: 1120, height: 420 }}>
            <Phase from={r(322.64)} to={r(334.3)} style={{ alignItems: "flex-start" }}>
              <Throughput lfm={21070} qwen={12630} max={22000} at={r(324.4)} note="1.7× under load" noteColor={LFM} />
            </Phase>
            <Phase from={r(334.2)} to={r(340.2)} style={{ alignItems: "flex-start" }}>
              <Throughput lfm={341.5} qwen={355.9} max={380} at={r(334.5)} note="Qwen +4% · one user" noteColor={QWEN} />
            </Phase>
            <Phase from={r(340.1)} to={r(343.18)} style={{ alignItems: "flex-start" }}>
              <Throughput lfm={21070} qwen={12630} max={22000} at={r(340.4)} note="the lead is in the crowd" noteColor={LFM} />
            </Phase>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const RUNTIMES: { name: string; logo?: string }[] = [{ name: "llama.cpp" }, { name: "MLX" }, { name: "vLLM", logo: "vllm" }];

// ── 343.18 · An agent loop on a MacBook Pro, no cloud ───────────
export const OnDevice: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cut = interpolate(frame, [r(347.6), r(348.2)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(352.8)}>
        <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
          <LaptopFrame width={1000} lit={0.6} delay={r(343.3)}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <LfmMark size={48} />
                <span style={{ fontFamily: F.mono, fontSize: 28, color: C.white }}>Hermes Agent · {NAME.lfm}</span>
              </div>
              <ControlLoop
                stages={[{ label: "ask" }, { label: "propose" }, { label: "confirm" }, { label: "run" }]}
                rateLabel="repeat"
                returnLabel="next step"
                active={3}
                runAt={r(345.4)}
                runEvery={34}
                width={860}
                height={250}
                accent={LFM}
                delay={r(344.2)}
                stagger={5}
              />
            </div>
          </LaptopFrame>
          <div style={{ display: "flex", flexDirection: "column", gap: 44, width: 520 }}>
            <Reveal delay={r(345.0)} y={14}>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <Icon name="cpu" size={54} color={LFM} />
                <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>MacBook Pro</span>
              </div>
            </Reveal>
            <Reveal delay={r(347.4)} y={14}>
              <div style={{ display: "flex", alignItems: "center", gap: 18, position: "relative" }}>
                <Icon name="cloud" size={54} color={C.gray} />
                <span style={{ fontFamily: F.bold, fontSize: 44, color: C.gray }}>cloud</span>
                <div
                  style={{
                    position: "absolute",
                    left: -8,
                    width: 200,
                    top: "50%",
                    height: 4,
                    background: C.danger,
                    transformOrigin: "left center",
                    scale: `${cut} 1`,
                  }}
                />
              </div>
            </Reveal>
            <Reveal delay={r(349.4)} y={14}>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <Icon name="clock" size={54} color={LFM} />
                <span style={{ fontFamily: F.bold, fontSize: 44, color: LFM, textShadow: textGlow(LFM, 0.5) }}>
                  {"< 1 s"}
                </span>
                <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>PER DISPATCH</span>
              </div>
            </Reveal>
          </div>
        </div>
      </Phase>
      <Phase from={r(352.7)} to={r(357.14)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <Kicker delay={r(352.8)}>runs today in</Kicker>
          <div style={{ display: "flex", gap: 40 }}>
            {RUNTIMES.map((rt, i) => (
              <Reveal key={rt.name} delay={r(353.0) + i * 16} y={22}>
                <div
                  style={{
                    width: 400,
                    height: 230,
                    borderRadius: 24,
                    background: `${C.panel}dd`,
                    border: `1.5px solid ${LFM}88`,
                    boxShadow: glow(LFM, 0.4),
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 20,
                  }}
                >
                  {rt.logo ? <Logo name={rt.logo} dir={DIR} size={80} /> : <Icon name="terminal" size={72} color={C.white} />}
                  <span style={{ fontFamily: F.mono, fontWeight: 700, fontSize: 48, color: C.white }}>{rt.name}</span>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal delay={r(355.0)} y={10}>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 3 }}>ALSO SGLANG · ONNX</span>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 357.14 · Open weights, and the price ────────────────────────
export const OpenAndCheap: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 100 }}>
        <Reveal delay={r(357.3)} y={20}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
            <Logo name="huggingface" dir={DIR} size={170} />
            <span style={{ fontFamily: F.bold, fontSize: 54, color: C.white }}>Open weights</span>
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>HUGGING FACE</span>
          </div>
        </Reveal>
        <CostSheet
          title="Hosted API · per 1M tokens"
          lines={[
            { label: "Input", unit: "1M tokens", price: "$0.10", weight: 0.1, at: r(359.6) },
            { label: "Cached input", unit: "1M tokens", price: "$0.05", weight: 0.05, at: r(360.4) },
            { label: "Output", unit: "1M tokens", price: "$1.00", weight: 1, at: r(362.2) },
          ]}
          width={980}
          accent={LFM}
          delay={r(359.0)}
        />
      </div>
    </AbsoluteFill>
  );
};

const Lane: React.FC<{
  mark: React.ReactNode;
  name: string;
  color: string;
  items: { icon: IconName; label: string }[];
  at: number;
  glowAt?: number;
  children?: React.ReactNode;
}> = ({ mark, name, color, items, at, glowAt, children }) => {
  const frame = useCurrentFrame();
  const g = glowAt === undefined ? 0 : interpolate(frame, [glowAt, glowAt + 18], [0, 1], clamp);
  return (
    <Reveal delay={at} y={26}>
      <div
        style={{
          width: 780,
          height: 760,
          padding: "46px 50px",
          borderRadius: 28,
          background: `${C.panel}c8`,
          border: `2px solid ${color}${g > 0 ? "" : "66"}`,
          boxShadow: glow(color, 0.3 + g * 1.1),
          display: "flex",
          flexDirection: "column",
          gap: 34,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          {mark}
          <span style={{ fontFamily: F.bold, fontSize: 48, color: C.white, whiteSpace: "nowrap" }}>{name}</span>
        </div>
        {items.map((it, i) => (
          <Reveal key={it.label} delay={at + 14 + i * 9} x={-14} y={0}>
            <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
              <Icon name={it.icon} size={52} color={color} />
              <span style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>{it.label}</span>
            </div>
          </Reveal>
        ))}
        <div style={{ marginTop: "auto", display: "flex", justifyContent: "center" }}>{children}</div>
      </div>
    </Reveal>
  );
};

// ── 364.66 · So who wins? ───────────────────────────────────────
export const WhoWins: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const home = interpolate(frame, [r(378.3), r(379.0)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 70 }}>
        <Lane
          mark={<LfmMark size={72} />}
          name={NAME.lfm}
          color={LFM}
          at={r(366.3)}
          glowAt={r(378.3)}
          items={[
            { icon: "cpu", label: "Agent on your laptop" },
            { icon: "terminal", label: "Tool calls all day" },
            { icon: "bolt", label: "Faster, lighter" },
          ]}
        >
          <LaptopFrame width={300} lit={home} delay={r(367.4)}>
            <LfmMark size={60} />
          </LaptopFrame>
        </Lane>
        <Lane
          mark={<QwenMark size={72} />}
          name={NAME.qwen}
          color={QWEN}
          at={r(371.0)}
          items={[
            { icon: "layers", label: "Knowledge" },
            { icon: "globe", label: "Browsing the web" },
            { icon: "code", label: "Serious code" },
          ]}
        >
          <span style={{ fontFamily: F.mono, fontSize: 28, color: QWEN, letterSpacing: 3 }}>35B TOTAL · 3B ACTIVE</span>
        </Lane>
      </div>
    </AbsoluteFill>
  );
};
