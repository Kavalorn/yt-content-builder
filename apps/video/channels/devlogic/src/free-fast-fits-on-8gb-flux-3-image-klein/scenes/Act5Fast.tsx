import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { DenoiseField } from "../../shared/DenoiseField";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { RaceLanes } from "../../shared/RaceLanes";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { TimingScope } from "../../shared/TimingScope";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const DIR = "yt-video-59";
const PALETTE: [string, string, string] = [C.bgDeep, C.teal, C.neon];

const pill: React.CSSProperties = {
  padding: "10px 22px",
  borderRadius: 999,
  border: `1px solid ${C.teal}`,
  background: `${C.panel}cc`,
  fontFamily: F.mono,
  fontSize: 24,
  color: C.white,
  whiteSpace: "nowrap",
};

const StepRow: React.FC<{ label: string; sub: string; steps: number; at: number; accent: string }> = ({
  label,
  sub,
  steps,
  at,
  accent,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
      <div style={{ width: 280, display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ fontFamily: F.bold, fontSize: 36, color: accent }}>{label}</span>
        <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>{sub}</span>
      </div>
      <div style={{ display: "flex", gap: 14 }}>
        {Array.from({ length: steps }).map((_, i) => {
          const k = interpolate(frame, [at + i * 4, at + i * 4 + 8], [0, 1], { ...clamp, easing: EASE });
          return (
            <div
              key={i}
              style={{
                borderRadius: 8,
                overflow: "hidden",
                border: `1px solid ${i === steps - 1 ? accent : `${C.teal}88`}`,
                opacity: k,
                translate: `0px ${(1 - k) * 12}px`,
              }}
            >
              <DenoiseField cols={14} rows={10} cell={8} progress={(i + 1) / steps} palette={PALETTE} seed={i + steps * 7} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Chapter opener, then denoising as rows of frames: many for base, few distilled. */
export const FewerSteps: SceneComponent = ({ start }) => {
  const r = rel(start);
  const cut = r(341.74);
  return (
    <AbsoluteFill>
      <Phase from={0} to={cut + 6}>
        <ChapterCard index="03" kicker="Claim three" title="Fast" />
      </Phase>
      <Phase from={cut - 6} to={r(352.32)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 60 }}>
          <Reveal delay={cut}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "14px 30px",
                borderRadius: 999,
                background: C.neon,
                boxShadow: glow(C.neon, 1),
              }}
            >
              <Icon name="flag" size={34} color={C.bg} strokeWidth={2.2} />
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.bg }}>Step distilled checkpoint</span>
            </div>
          </Reveal>
          <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
            <StepRow label="Base" sub="many denoising steps" steps={10} at={r(345.0)} accent={C.gray} />
            <StepRow label="Distilled" sub="fewer steps" steps={3} at={r(349.4)} accent={C.neon} />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The two consumer cards race a 1 MP image in real time. */
export const ConsumerRace: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <div style={{ display: "flex", gap: 18 }}>
        {[
          { t: "distilled + INT8", at: r(352.5) },
          { t: "1 MP image", at: r(357.0) },
          { t: "ComfyUI", at: r(364.4) },
        ].map((p) => (
          <Reveal key={p.t} delay={p.at} y={12}>
            <div style={pill}>{p.t}</div>
          </Reveal>
        ))}
      </div>
      <RaceLanes
        delay={r(355.6)}
        startAt={r(357.2)}
        unitFrames={30}
        width={1640}
        laneHeight={120}
        labelWidth={360}
        lanes={[
          {
            label: "RTX 5090",
            sub: "GeForce",
            time: 4,
            display: "≈ 4 s",
            mark: <Icon name="gpu" size={46} color={C.neon} />,
          },
          {
            label: "RTX 4070",
            sub: "GeForce",
            time: 9,
            display: "< 9 s",
            mark: <Icon name="gpu" size={46} color={C.neon} />,
          },
        ]}
      />
    </AbsoluteFill>
  );
};

/** The same race with a GB300 lane added — it finishes before the others leave the line. */
export const DataCenter: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Kicker delay={r(366.4)}>Data center silicon</Kicker>
      <RaceLanes
        delay={r(369.18)}
        startAt={r(372.6)}
        unitFrames={30}
        stagger={8}
        width={1640}
        laneHeight={110}
        labelWidth={380}
        lanes={[
          {
            label: "GB300",
            sub: "NVFP4 · distilled",
            time: 0.6,
            display: "< 0.6 s",
            mark: <Logo dir={DIR} name="nvidia" size={52} delay={r(369.18)} />,
          },
          { label: "RTX 5090", sub: "INT8 · distilled", time: 4, display: "≈ 4 s", accent: C.teal },
          { label: "RTX 4070", sub: "INT8 · distilled", time: 9, display: "< 9 s", accent: C.teal },
        ]}
      />
    </AbsoluteFill>
  );
};

type Pt = { label: string; x: number; y: number; at: number };

/**
 * Hosted latency: the four rivals Klein beats, named with their marks, then
 * the quality-vs-latency plane with the old frontier and the one Klein pushes
 * out. Positions are schematic — the claim is the shape, not coordinates.
 */
export const SpeedFrontier: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const cut = r(392.28);
  const faster = interpolate(frame, [r(386.2), r(386.2) + 14], [0, 1], { ...clamp, easing: EASE });
  const crown = interpolate(frame, [r(388.4), r(388.4) + 14], [0, 1], { ...clamp, easing: EASE });

  const rivals = [
    { name: "Qwen-Image 2.1", at: r(380.2), mark: <Logo dir={DIR} name="qwen" size={56} delay={r(380.2)} /> },
    { name: "FLUX.2 [pro]", at: r(381.8) },
    { name: "Ideogram V4.5", at: r(383.0) },
    { name: "Krea 2", at: r(384.6) },
  ];

  // Plane geometry
  const W = 1360;
  const H = 640;
  const pad = { l: 110, r: 60, t: 40, b: 90 };
  const px = (v: number) => pad.l + v * (W - pad.l - pad.r);
  const py = (v: number) => pad.t + (1 - v) * (H - pad.t - pad.b);
  const pts: Pt[] = [
    { label: "Qwen-Image 2.1", x: 0.42, y: 0.56, at: cut + 4 },
    { label: "FLUX.2 [pro]", x: 0.58, y: 0.7, at: cut + 8 },
    { label: "Ideogram V4.5", x: 0.72, y: 0.6, at: cut + 12 },
    { label: "Krea 2", x: 0.86, y: 0.76, at: cut + 16 },
  ];
  const klein = { x: 0.12, y: 0.88 };
  const oldPath = `M ${px(0.42)} ${py(0)} L ${px(0.42)} ${py(0.56)} L ${px(0.58)} ${py(0.56)} L ${px(0.58)} ${py(0.7)} L ${px(0.86)} ${py(0.7)} L ${px(0.86)} ${py(0.76)} L ${px(1)} ${py(0.76)}`;
  const newPath = `M ${px(klein.x)} ${py(0)} L ${px(klein.x)} ${py(klein.y)} L ${px(1)} ${py(klein.y)}`;
  const oldK = interpolate(frame, [cut + 18, cut + 40], [0, 1], { ...clamp, easing: EASE });
  const newK = interpolate(frame, [r(393.6), r(393.6) + 26], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={cut + 6}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 44 }}>
          <Reveal delay={r(377.3)}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="cloud" size={48} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>BFL API · hosted latency</span>
            </div>
          </Reveal>
          <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
            <Reveal delay={r(379.2)} x={-20} y={0}>
              <div
                style={{
                  position: "relative",
                  width: 420,
                  height: 420,
                  borderRadius: 28,
                  border: `2px solid ${C.neon}`,
                  background: `${C.panel}cc`,
                  boxShadow: glow(C.neon, 0.5 + crown * 0.6),
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 16,
                }}
              >
                <Icon name="bolt" size={80} color={C.neon} />
                <div style={{ fontFamily: F.display, fontSize: 60, color: C.white }}>Klein</div>
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 26,
                    color: C.neon,
                    textAlign: "center",
                    padding: "0 30px",
                    opacity: crown,
                  }}
                >
                  top rating at its speed or slower
                </div>
              </div>
            </Reveal>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 470px)", gap: 24 }}>
              {rivals.map((rv) => (
                <Reveal key={rv.name} delay={rv.at} y={16}>
                  <div
                    style={{
                      height: 190,
                      borderRadius: 22,
                      border: `1px solid ${C.gray}55`,
                      background: `${C.panel}aa`,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 10,
                    }}
                  >
                    <div style={{ height: 60, display: "flex", alignItems: "center" }}>{rv.mark ?? null}</div>
                    <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{rv.name}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, opacity: faster }}>
                      <Icon name="clock" size={24} color={C.gray} />
                      <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>slower than Klein</span>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={cut - 6} to={r(396.14)}>
        <div style={{ position: "relative", width: W, height: H }}>
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
            <line x1={pad.l} y1={py(0)} x2={px(1) + 20} y2={py(0)} stroke={C.teal} strokeWidth={2} />
            <line x1={pad.l} y1={py(0)} x2={pad.l} y2={pad.t - 20} stroke={C.teal} strokeWidth={2} />
            <path
              d={`${newPath} L ${px(1)} ${py(0.76)} L ${px(0.86)} ${py(0.76)} L ${px(0.86)} ${py(0.7)} L ${px(0.58)} ${py(0.7)} L ${px(0.58)} ${py(0.56)} L ${px(0.42)} ${py(0.56)} L ${px(0.42)} ${py(0)} Z`}
              fill={`${C.neon}18`}
              opacity={newK}
            />
            <path d={oldPath} fill="none" stroke={C.gray} strokeWidth={3} strokeDasharray="12 10" strokeDashoffset={0} opacity={oldK} />
            <path
              d={newPath}
              fill="none"
              stroke={C.neon}
              strokeWidth={5}
              strokeDasharray={2400}
              strokeDashoffset={2400 * (1 - newK)}
              style={{ filter: `drop-shadow(0 0 10px ${C.neon})` }}
            />
          </svg>
          {pts.map((p) => {
            const k = interpolate(frame, [p.at, p.at + 10], [0, 1], clamp);
            return (
              <div key={p.label} style={{ position: "absolute", left: px(p.x), top: py(p.y), opacity: k }}>
                <div
                  style={{
                    position: "absolute",
                    left: -11,
                    top: -11,
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    border: `3px solid ${C.gray}`,
                    background: C.bg,
                  }}
                />
                <div style={{ position: "absolute", left: 18, top: 10, fontFamily: F.mono, fontSize: 20, color: C.gray, whiteSpace: "nowrap" }}>
                  {p.label}
                </div>
              </div>
            );
          })}
          <div style={{ position: "absolute", left: px(klein.x), top: py(klein.y), opacity: interpolate(frame, [cut, cut + 10], [0, 1], clamp) }}>
            <div
              style={{
                position: "absolute",
                left: -16,
                top: -16,
                width: 32,
                height: 32,
                borderRadius: 999,
                background: C.neon,
                boxShadow: glow(C.neon, 1.2),
              }}
            />
            <div style={{ position: "absolute", left: 26, top: -60, fontFamily: F.bold, fontSize: 34, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>
              Klein
            </div>
          </div>
          <div style={{ position: "absolute", left: pad.l, top: H - 56, width: W - pad.l - pad.r, display: "flex", justifyContent: "space-between" }}>
            <Mono size={20}>← FASTER</Mono>
            <Mono size={20}>LATENCY · SCHEMATIC</Mono>
          </div>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: pad.t,
              height: H - pad.t - pad.b,
              display: "flex",
              alignItems: "center",
              writingMode: "vertical-rl",
              rotate: "180deg",
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 3,
              color: C.gray,
            }}
          >
            QUALITY RATING →
          </div>
          <div style={{ position: "absolute", right: pad.r, top: py(0.88) - 56, opacity: newK, fontFamily: F.bold, fontSize: 28, color: C.neon }}>
            frontier, pushed out
          </div>
          <div style={{ position: "absolute", right: pad.r, top: py(0.76) + 14, opacity: oldK, fontFamily: F.mono, fontSize: 20, color: C.gray }}>
            old frontier
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** One request's life, and the stretch each stopwatch actually covered. */
export const WhereTheClockStarts: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Reveal delay={r(396.3)}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Icon name="clock" size={48} color={C.qwen} />
          <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
            Where the <span style={{ color: C.qwen }}>stopwatch</span> sits
          </span>
        </div>
      </Reveal>
      <TimingScope
        delay={r(397.6)}
        flowAt={r(398.6)}
        flowOver={90}
        zone={{ from: 2, to: 3, label: "BFL servers", at: r(403.3) }}
        stages={[
          { label: "submit", icon: "user", size: 0.9 },
          { label: "network", icon: "globe", flagAt: r(408.6) },
          { label: "queue", icon: "layers" },
          { label: "generate", icon: "image", size: 1.3 },
          { label: "polling", sub: "+ network", icon: "repeat", flagAt: r(409.0) },
          { label: "image", icon: "check", size: 0.9 },
        ]}
        scopes={[
          { label: "Klein", sub: "timed on server", from: 2, to: 3, accent: C.neon, at: r(404.0) },
          { label: "Every other", sub: "timed from client", from: 0, to: 5, accent: C.qwen, at: r(406.8) },
        ]}
      />
    </AbsoluteFill>
  );
};

/**
 * Three rows of the same objection: two tracks of different length, Krea 2
 * run on its smaller tier, and Klein's lead split into what is the model and
 * what may be the stopwatch.
 */
export const NotLevel: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const track = interpolate(frame, [r(411.2), r(411.2) + 18], [0, 1], { ...clamp, easing: EASE });
  const large = interpolate(frame, [r(414.86), r(414.86) + 30], [0, 1], { ...clamp, easing: EASE });
  const lead = interpolate(frame, [r(419.8), r(419.8) + 20], [0, 1], { ...clamp, easing: EASE });
  const maybe = interpolate(frame, [r(421.6), r(421.6) + 16], [0, 1], { ...clamp, easing: EASE });

  const row = (label: string, body: React.ReactNode, at: number) => (
    <Reveal delay={at} y={16}>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <div style={{ width: 300, fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray }}>{label}</div>
        <div style={{ width: 1300 }}>{body}</div>
      </div>
    </Reveal>
  );

  const bar = (w: number, color: string, hatched = false): React.CSSProperties => ({
    width: w,
    height: 40,
    background: hatched
      ? `repeating-linear-gradient(135deg, ${color}aa 0 10px, ${color}33 10px 20px)`
      : `linear-gradient(90deg, ${color}55, ${color})`,
    border: `1px solid ${color}`,
    boxSizing: "border-box",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      {row(
        "TRACK LENGTH",
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ width: 170, fontFamily: F.bold, fontSize: 26, color: C.neon }}>Klein</span>
            <div style={{ ...bar(560 * track, C.neon), borderRadius: 8 }} />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ width: 170, fontFamily: F.bold, fontSize: 26, color: C.qwen }}>Rivals</span>
            <div style={{ display: "flex" }}>
              <div style={{ ...bar(200 * track, C.qwen, true), borderRadius: "8px 0 0 8px" }} />
              <div style={bar(560 * track, C.qwen)} />
              <div style={{ ...bar(240 * track, C.qwen, true), borderRadius: "0 8px 8px 0" }} />
            </div>
          </div>
        </div>,
        r(411.2),
      )}
      {row(
        "KREA 2 TIERS",
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ width: 170, fontFamily: F.bold, fontSize: 26, color: C.white }}>Medium</span>
            <div style={{ ...pill, borderColor: C.neon, color: C.neon }}>tested</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ width: 170, fontFamily: F.bold, fontSize: 26, color: C.white }}>Large</span>
            <div style={{ ...bar(820 * large, C.gray), borderRadius: 8 }} />
            <span style={{ fontFamily: F.display, fontSize: 48, color: C.white, opacity: large }}>31.1 s</span>
            <Mono size={18}>TEXT TO IMAGE</Mono>
          </div>
        </div>,
        r(412.7),
      )}
      {row(
        "KLEIN'S LEAD",
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ display: "flex" }}>
            <div style={{ ...bar(620 * lead, C.neon), borderRadius: "8px 0 0 8px", height: 60 }} />
            <div style={{ ...bar(300 * maybe, C.qwen, true), borderRadius: "0 8px 8px 0", height: 60 }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span style={{ fontFamily: F.bold, fontSize: 26, color: C.neon, opacity: lead }}>the model</span>
            <span style={{ fontFamily: F.bold, fontSize: 26, color: C.qwen, opacity: maybe }}>the stopwatch?</span>
          </div>
        </div>,
        r(419.7),
      )}
    </AbsoluteFill>
  );
};
