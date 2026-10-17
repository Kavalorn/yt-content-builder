import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { MemoryStack } from "../../shared/MemoryStack";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { Mark } from "../components/Mark";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Part = { label: string; icon: IconName; share: number; at: number };

/**
 * One agent session as the parts it is made of, laid into a window.
 * `edge` (0…1) is where the window ends; parts past it are cut — drawn
 * hatched and grey, still in place, so the loss is visible.
 */
const SessionStrip: React.FC<{
  parts: Part[];
  width: number;
  edge?: number;
  cutAt?: number;
  label: string;
  accent?: string;
  delay: number;
}> = ({ parts, width, edge = 1, cutAt = 0, label, accent = C.neon, delay }) => {
  const frame = useCurrentFrame();
  const frameP = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const cut = interpolate(frame, [cutAt, cutAt + 14], [0, 1], { ...clamp, easing: EASE });
  const H = 120;
  let x = 0;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, opacity: frameP }}>
      <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: edge < 1 ? C.gray : accent }}>{label}</div>
      <div style={{ position: "relative", width, height: H }}>
        {parts.map((p) => {
          const left = x;
          x += p.share;
          const inP = interpolate(frame, [p.at, p.at + 14], [0, 1], { ...clamp, easing: EASE });
          const lost = left + p.share > edge;
          const lostP = lost ? cut : 0;
          return (
            <div
              key={p.label}
              style={{
                position: "absolute",
                left: left * width + 4,
                width: p.share * width - 8,
                top: 10,
                height: H - 20,
                borderRadius: 12,
                opacity: inP * (1 - lostP * 0.55),
                translate: `0px ${(1 - inP) * -30}px`,
                background: lostP > 0.5 ? `repeating-linear-gradient(135deg, ${C.gray}33 0 8px, transparent 8px 16px)` : `${accent}26`,
                border: `1.5px solid ${lostP > 0.5 ? `${C.gray}66` : accent}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 14,
                fontFamily: F.bold,
                fontSize: 32,
                color: lostP > 0.5 ? C.gray : C.white,
                overflow: "hidden",
                whiteSpace: "nowrap",
              }}
            >
              <Icon name={p.icon} size={34} color={lostP > 0.5 ? C.gray : accent} />
              {p.label}
            </div>
          );
        })}
        {/* the window itself */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            height: H,
            width: edge * width,
            borderRadius: 16,
            border: `3px ${edge < 1 ? "dashed" : "solid"} ${edge < 1 ? C.gray : accent}`,
            boxShadow: edge < 1 ? "none" : glow(accent, 0.6),
          }}
        />
        {edge < 1 ? (
          <div
            style={{
              position: "absolute",
              left: edge * width + 20,
              top: H + 10,
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 3,
              color: C.danger,
              opacity: cut,
            }}
          >
            CUT OR COMPRESSED →
          </div>
        ) : null}
      </div>
    </div>
  );
};

const partsAt = (t: (s: number) => number): Part[] => [
  { label: "repo", icon: "folder", share: 0.36, at: t(217.85) },
  { label: "docs", icon: "file", share: 0.18, at: t(219.5) },
  { label: "error logs", icon: "alert", share: 0.2, at: t(220.3) },
  { label: "steps tried", icon: "repeat", share: 0.22, at: t(221.3) },
];

/** "1M" as a figure, then as a window, then filled with a whole session. */
export const MillionTokens: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <Reveal delay={t(207.9)}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 26 }}>
          <span style={{ fontFamily: F.display, fontSize: 190, lineHeight: 1, color: C.neon, textShadow: textGlow(C.neon, 1) }}>1M</span>
          <span style={{ fontFamily: F.mono, fontSize: 34, letterSpacing: 5, color: C.gray }}>TOKENS OF CONTEXT</span>
        </div>
      </Reveal>
      <SessionStrip parts={partsAt(t)} width={1640} label="ONE AGENT SESSION · ONE WINDOW" delay={t(211.87)} />
    </AbsoluteFill>
  );
};

/**
 * What the size buys, then what it costs. The same session in a window that
 * ends early loses its tail; on a 1 TB machine the context has to share the
 * pool with the weights.
 */
export const StaysInView: SceneComponent = ({ start }) => {
  const t = rel(start);
  const parts = partsAt(t).map((p) => ({ ...p, at: t(222.9) }));
  const split = t(228.59);
  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 6}>
        <div style={{ display: "flex", flexDirection: "column", gap: 70 }}>
          <SessionStrip parts={parts} width={1640} label="1M WINDOW" delay={t(222.9)} />
          <SessionStrip parts={parts} width={1640} edge={0.42} cutAt={t(225.2)} label="SMALLER WINDOW" delay={t(223.4)} />
        </div>
      </Phase>
      <Phase from={split} to={t(234.85) + 10}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
          <Reveal delay={split + 2}>
            <Kicker>context costs memory too</Kicker>
          </Reveal>
          <MemoryStack
            segments={[
              { label: "Weights · ≈1 byte", gb: 816, accent: C.teal },
              { label: "Context", gb: 150, accent: C.neon, display: "grows with every token" },
            ]}
            capacity={1024}
            capacityLabel="2 × Mac Studio · ≈1 TB"
            width={1560}
            height={96}
            delay={split + 8}
            stagger={14}
            schematic="context share drawn to shape, not measured"
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A picture drawn in code, for the image input. */
const Picture: React.FC<{ w: number; h: number }> = ({ w, h }) => (
  <svg width={w} height={h} style={{ display: "block", borderRadius: 12 }}>
    <defs>
      <linearGradient id="eyes-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.teal} />
        <stop offset="1" stopColor={C.bgDeep} />
      </linearGradient>
    </defs>
    <rect width={w} height={h} fill="url(#eyes-sky)" />
    <circle cx={w * 0.72} cy={h * 0.3} r={h * 0.11} fill={C.qwen} opacity={0.9} />
    <path d={`M 0 ${h * 0.75} L ${w * 0.28} ${h * 0.42} L ${w * 0.5} ${h * 0.66} L ${w * 0.7} ${h * 0.5} L ${w} ${h * 0.8} L ${w} ${h} L 0 ${h} Z`} fill={C.bgDeep} />
  </svg>
);

/**
 * The third headline figure is a capability, not a number: the slot that
 * held "816B" and "1M" holds an eye. Then images and text going into one
 * model, and the footage from the Resolve demo as the image input.
 */
export const Eyes: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const split = t(237.0);
  const flow = interpolate(frame, [t(238.2), t(239.2)], [0, 1], { ...clamp, easing: EASE });
  const footage = useEnter(t(242.11), 14);

  const slot = (child: React.ReactNode, at: number, hot = false) => (
    <Reveal delay={at}>
      <div
        style={{
          width: 400,
          height: 260,
          borderRadius: 22,
          border: `2px solid ${hot ? C.neon : `${C.gray}44`}`,
          background: hot ? `${C.neon}12` : `${C.panel}aa`,
          boxShadow: hot ? glow(C.neon, 0.8) : "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.display,
          fontSize: 100,
          color: C.gray,
        }}
      >
        {child}
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 6}>
        <div style={{ display: "flex", gap: 40 }}>
          {slot("816B", t(234.9))}
          {slot("1M", t(235.1))}
          {slot(<Icon name="eye" size={140} color={C.neon} />, t(235.6), true)}
        </div>
      </Phase>

      <Phase from={split} to={t(245.13) + 10}>
        <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 40, width: 520 }}>
            <Reveal delay={split + 4}>
              <div style={{ position: "relative", width: 480, height: 270 }}>
                <div style={{ position: "absolute", inset: 0, opacity: 1 - footage }}>
                  <Picture w={480} h={270} />
                </div>
                <div style={{ position: "absolute", inset: 0, opacity: footage, display: "flex", gap: 8 }}>
                  {[0, 1, 2].map((i) => (
                    <div key={i} style={{ flex: 1, borderRadius: 8, overflow: "hidden", border: `2px solid ${i === 1 ? C.neon : `${C.gray}44`}` }}>
                      <svg width="100%" height={270} preserveAspectRatio="none" viewBox="0 0 100 270">
                        <rect width={100} height={270} fill={i === 1 ? C.teal : "#3A4A63"} />
                        <circle cx={50} cy={110} r={18} fill={C.gray} />
                        <rect x={38} y={130} width={24} height={60} rx={8} fill={C.gray} />
                        <rect y={200} width={100} height={70} fill={C.bgDeep} />
                      </svg>
                    </div>
                  ))}
                </div>
                <div style={{ position: "absolute", left: 0, bottom: -36, fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray }}>
                  {footage > 0.5 ? "FOOTAGE · RESOLVE DEMO" : "IMAGE"}
                </div>
              </div>
            </Reveal>
            <Reveal delay={split + 10}>
              <div style={{ width: 480, padding: 26, borderRadius: 14, background: `${C.panel}cc`, display: "flex", flexDirection: "column", gap: 12, marginTop: 30 }}>
                {[0.9, 0.75, 0.82].map((w, i) => (
                  <div key={i} style={{ width: `${w * 100}%`, height: 10, borderRadius: 5, background: C.gray, opacity: 0.6 }} />
                ))}
                <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray }}>TEXT</div>
              </div>
            </Reveal>
          </div>

          <svg width={300} height={420} style={{ overflow: "visible" }}>
            {[110, 330].map((y) => (
              <line key={y} x1={0} y1={y} x2={300 * flow} y2={y + (210 - y) * flow} stroke={C.neon} strokeWidth={3} strokeDasharray="10 8" strokeDashoffset={-frame * 1.4} opacity={flow} />
            ))}
          </svg>

          <Reveal delay={t(237.3)}>
            <div
              style={{
                width: 460,
                height: 320,
                borderRadius: 26,
                border: `2.5px solid ${C.neon}`,
                background: `${C.bgDeep}ee`,
                boxShadow: glow(C.neon, 1),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 22,
              }}
            >
              <Icon name="eye" size={96} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>Muse Spark Open</span>
              <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.neon }}>NATIVELY MULTIMODAL</span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

type Rival = { name: string; state: "yes" | "no" | "unreported"; mark?: React.ReactNode; self?: boolean };

const RivalCard: React.FC<{ r: Rival; at: number; flipAt: number }> = ({ r, at, flipAt }) => {
  const frame = useCurrentFrame();
  const flip = interpolate(frame, [flipAt, flipAt + 12], [0, 1], { ...clamp, easing: EASE });
  const off = r.state === "no" ? flip : 0;
  const tone = r.self ? C.neon : r.state === "yes" ? C.white : C.gray;
  const status = r.state === "yes" ? "image tests ✓" : r.state === "no" ? "not supported" : "not reported";
  return (
    <Reveal delay={at}>
      <div
        style={{
          position: "relative",
          width: 400,
          height: 160,
          padding: "22px 26px",
          borderRadius: 18,
          background: `${C.panel}${r.self ? "ee" : "aa"}`,
          border: r.state === "unreported" ? `1.5px dashed ${C.gray}66` : `1.5px solid ${r.self ? C.neon : `${C.gray}44`}`,
          boxShadow: r.self ? glow(C.neon, 0.7) : "none",
          opacity: 1 - off * 0.55,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {r.mark}
          <span style={{ fontFamily: F.bold, fontSize: r.name.length > 14 ? 26 : 32, color: tone }}>{r.name}</span>
        </div>
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: r.state === "no" ? (off > 0.5 ? C.danger : `${C.gray}00`) : r.self ? C.neon : C.gray,
            opacity: r.state === "no" ? flip : interpolate(frame, [flipAt, flipAt + 12], [0, 1], clamp),
          }}
        >
          {status}
        </span>
        {r.state === "no" ? (
          <div
            style={{
              position: "absolute",
              left: 22,
              right: 22,
              top: "42%",
              height: 3,
              background: C.danger,
              opacity: 0.8,
              transformOrigin: "left center",
              scale: `${off} 1`,
            }}
          />
        ) : null}
      </div>
    </Reveal>
  );
};

/**
 * Meta's own comparison table, image rows only: of the seven rival open
 * models, four are marked "not supported". Mistral Large 4 is left in place,
 * dashed, because it simply has no entry.
 */
export const NotSupported: SceneComponent = ({ start }) => {
  const t = rel(start);
  const rivals: Rival[] = [
    { name: "Muse Spark Open", state: "yes", self: true, mark: <Mark name="meta" size={40} /> },
    { name: "Kimi K3", state: "yes" },
    { name: "Inkling", state: "yes" },
    { name: "Mistral Large 4", state: "unreported" },
    { name: "Nemotron 3 Ultra", state: "no", mark: <Mark name="nvidia" size={40} /> },
    { name: "Beam", state: "no" },
    { name: "Qwen3.8-2.4T-A95B", state: "no" },
    { name: "GLM 5.3", state: "no" },
  ];
  const flipAt = (i: number) => (i < 4 ? t(248.4) : t(249.6) + (i - 4) * 9);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Reveal delay={t(245.4)}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Mark name="meta" size={36} delay={t(245.4)} />
          <Kicker>meta&apos;s table · image tests</Kicker>
        </div>
      </Reveal>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 400px)", gap: 26 }}>
        {rivals.map((r, i) => (
          <RivalCard key={r.name} r={r} at={t(245.6) + i * 4} flipAt={flipAt(i)} />
        ))}
      </div>
      <Reveal delay={t(251.6)}>
        <div style={{ fontFamily: F.display, fontSize: 72, color: C.white, display: "flex", alignItems: "baseline", gap: 20 }}>
          <span style={{ color: C.danger }}>4</span>
          <span style={{ color: C.gray, fontSize: 48 }}>of 7 rivals · no images</span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

const meta = <Mark name="meta" size={36} />;

/**
 * The image benchmarks, each on its own 0–100 scale: Muse leads ZeroBench
 * and SimpleVQA, then BabyVision on its own, where Kimi K3 is ahead.
 */
export const VisionScores: SceneComponent = ({ start }) => {
  const t = rel(start);
  const split = t(266.23);
  return (
    <AbsoluteFill>
      <Phase from={0} to={split + 6}>
        <div style={{ display: "flex", flexDirection: "column", gap: 70 }}>
          <ScoreDuel
            title="ZeroBench"
            sub="visual reasoning · with tools"
            entries={[
              { label: "Muse Spark Open", value: 50.0, display: "50.0", at: t(256.6), mark: meta },
              { label: "Kimi K3", value: 41.0, display: "41.0", at: t(259.39), accent: C.qwen },
              { label: "Inkling", value: 14.0, display: "14.0", at: t(260.3), accent: C.gray },
            ]}
            lead={0}
            leadAt={t(261.0)}
            gap={{ a: 0, b: 1, label: "+9", at: t(261.2), color: C.neon }}
            width={1560}
            barHeight={44}
            delay={t(255.0)}
          />
          <ScoreDuel
            title="SimpleVQA"
            sub="with tools"
            entries={[
              { label: "Muse Spark Open", value: 73.6, display: "73.6", at: t(263.6), mark: meta },
              { label: "Kimi K3", value: 71.9, display: "71.9", at: t(264.0), accent: C.qwen },
              { label: "Inkling", value: 52.3, display: "52.3", at: t(264.4), accent: C.gray },
            ]}
            lead={0}
            leadAt={t(265.2)}
            width={1560}
            barHeight={44}
            delay={t(262.53)}
          />
        </div>
      </Phase>
      <Phase from={split} to={t(273.23) + 10}>
        <ScoreDuel
          title="BabyVision"
          sub="with tools"
          entries={[
            { label: "Muse Spark Open", value: 80.2, display: "80.2", at: t(268.4), mark: meta },
            { label: "Kimi K3", value: 85.7, display: "85.7", at: t(267.9), accent: C.qwen },
            { label: "Inkling", value: 34.2, display: "34.2", at: t(268.8), accent: C.gray },
          ]}
          lead={1}
          leadAt={t(269.6)}
          gap={{ a: 0, b: 1, label: "−5.5", at: t(270.4), color: C.danger }}
          width={1560}
          barHeight={70}
          delay={split + 4}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The four properties in one row, then they step back for the claim. */
export const OnPaper: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const dim = interpolate(frame, [t(279.31), t(279.9)], [1, 0.3], clamp);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", gap: 30, opacity: dim }}>
        <FeatureCard icon={<Icon name="layers" size={44} color={C.teal} />} title="Knowledge" value="816B" accent={C.teal} delay={t(273.9)} width={390} />
        <FeatureCard icon={<Icon name="bolt" size={44} color={C.neon} />} title="Per token" value="42B" delay={t(275.0)} width={390} />
        <FeatureCard icon={<Icon name="file" size={44} color={C.neon} />} title="Memory" value="1M" sub="tokens" delay={t(276.3)} width={390} />
        <FeatureCard icon={<Icon name="eye" size={44} color={C.neon} />} title="Eyes" value="Native" sub="images" delay={t(277.4)} width={390} />
      </div>
      <div style={{ height: 40 }}>
        <Reveal delay={t(279.4)}>
          <Kicker>the claim</Kicker>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};
