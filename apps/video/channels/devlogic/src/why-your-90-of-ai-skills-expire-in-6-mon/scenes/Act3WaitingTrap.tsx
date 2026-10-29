import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Icon, type IconName } from "../../shared/Icons";
import { PeopleGrid, PersonGlyph } from "../../shared/PeopleGrid";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { TileField } from "../../shared/TileField";
import { Kicker, Mono } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, mixHex, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const NOISE = [
  "New model!", "v2.0", "Launch week", "Game changer", "Agents", "Beta",
  "Just dropped", "10× faster", "Waitlist", "Open weights", "Must-have", "Hot take",
];

const rand = (i: number, s: number) => {
  const x = Math.sin(i * 91.7 + s * 47.3) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * The tempting move, in two pictures: eyes shut against a ring of hype, then
 * the wait itself — a cloud of raw tools settling into a single standard at
 * the end of a two-to-three-year line.
 */
export const JustWait: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const shut = interpolate(frame, [r(150.3), r(151.0)], [0, 1], { ...clamp, easing: EASE_IO });
  const wait = interpolate(frame, [r(157.2), r(161.8)], [0, 1], { ...clamp, easing: EASE_IO });
  const lid = -95 + shut * 160;

  const W = 1500;
  const x0 = 120;
  const x1 = W - 160;

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 150, top: 150 }}>
        <Kicker delay={r(144.8)}>The tempting move</Kicker>
      </div>

      <Phase from={0} to={r(156.44)}>
        {NOISE.map((n, i) => {
          const a = (i / NOISE.length) * Math.PI * 2 + frame * 0.004;
          const rx = 640 + rand(i, 1) * 60;
          const ry = 300 + rand(i, 2) * 40;
          const flick = 0.75 + 0.25 * Math.sin(frame * 0.3 + i * 1.7);
          return (
            <Reveal key={n} delay={r(146.0) + i * 3} style={{ position: "absolute", left: 960 + Math.cos(a) * rx - 100, top: 560 + Math.sin(a) * ry - 26 }}>
              <div
                style={{
                  width: 200,
                  textAlign: "center",
                  padding: "10px 0",
                  borderRadius: 26,
                  border: `1px solid ${C.gray}66`,
                  background: C.bgDeep,
                  fontFamily: F.regular,
                  fontSize: 24,
                  color: C.white,
                  opacity: flick * (1 - shut * 0.8),
                }}
              >
                {n}
              </div>
            </Reveal>
          );
        })}
        <Reveal delay={r(149.0)} style={{ position: "absolute", left: 960 - 160, top: 560 - 110 }}>
          <svg width={320} height={220} viewBox="-160 -110 320 220">
            <path d="M -130 0 Q 0 70 130 0" fill="none" stroke={C.neon} strokeWidth={8} strokeLinecap="round" />
            <circle cx={0} cy={0} r={38} fill={C.neon} opacity={1 - shut} />
            <path d={`M -130 0 Q 0 ${lid} 130 0`} fill="none" stroke={C.neon} strokeWidth={8} strokeLinecap="round" style={{ filter: `drop-shadow(0 0 12px ${C.neon})` }} />
          </svg>
        </Reveal>
        <Reveal delay={r(153.7)} style={{ position: "absolute", left: 0, right: 0, top: 720, display: "flex", justifyContent: "center" }}>
          <div style={{ fontFamily: F.mono, fontSize: 28, color: C.gray, padding: "10px 22px", border: `1px solid ${C.gray}66`, borderRadius: 12 }}>
            same old workflow
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(156.44)} to={r(163.42) + 10}>
        <div style={{ position: "relative", width: W, height: 520 }}>
          <svg width={W} height={520} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
            <line x1={x0} y1={260} x2={x1} y2={260} stroke={C.panel} strokeWidth={6} strokeLinecap="round" />
            <line x1={x0} y1={260} x2={x0 + (x1 - x0) * wait} y2={260} stroke={C.teal} strokeWidth={6} strokeLinecap="round" />
            {Array.from({ length: 26 }, (_, i) => {
              const sx = x0 + 40 + rand(i, 3) * 320;
              const sy = 260 + (rand(i, 4) - 0.5) * 380;
              const px = sx + (x1 - sx) * wait;
              const py = sy + (260 - sy) * wait;
              return <circle key={i} cx={px} cy={py} r={9 + rand(i, 5) * 8} fill={C.gray} opacity={0.75 * (1 - wait * 0.85)} />;
            })}
            <circle cx={x1} cy={260} r={30 * interpolate(frame, [r(160.4), r(161.0)], [0, 1], clamp)} fill={C.neon} style={{ filter: `drop-shadow(0 0 18px ${C.neon})` }} />
          </svg>
          <Reveal delay={r(156.6)} style={{ position: "absolute", left: x0 - 60, top: 470 }}>
            <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>today</div>
          </Reveal>
          <Reveal delay={r(157.0)} style={{ position: "absolute", left: x1 - 100, width: 200, top: 470, textAlign: "center" }}>
            <div style={{ fontFamily: F.mono, fontSize: 26, color: C.white }}>+2–3 years</div>
          </Reveal>
          <Reveal delay={r(160.6)} style={{ position: "absolute", left: x1 - 140, width: 280, top: 140, textAlign: "center" }}>
            <div style={{ fontFamily: F.bold, fontSize: 36, color: C.neon, textShadow: textGlow(C.neon, 0.8) }}>One standard</div>
          </Reveal>
          <Reveal delay={r(162.0)} style={{ position: "absolute", left: x1 + 60, top: 200 }}>
            <PersonGlyph size={110} color={C.white} />
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const ERAS: { title: string; sub: string; from: IconName; to: IconName; at: number }[] = [
  { title: "Servers → Cloud", sub: "virtualization", from: "server", to: "cloud", at: 169.4 },
  { title: "Video & 3D", sub: "render engines · editing suites", from: "layers", to: "image", at: 174.6 },
];

/**
 * The trap has a history. The people caught waiting, the two past shifts the
 * narration names, and the churn of tools inside them — half of each year's
 * crop gone.
 */
export const PastShifts: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const dozens = Math.round(interpolate(frame, [r(180.6), r(182.4)], [0, 48], clamp));

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(169.28)} style={{ flexDirection: "column", gap: 50 }}>
        <Kicker delay={r(163.6)} accent={C.danger}>
          A trap
        </Kicker>
        <PeopleGrid delay={r(164.6)} cols={20} rows={5} cell={62} groups={[{ count: 38, color: C.danger, label: "Caught waiting", at: r(166.4) }]} />
      </Phase>

      <Phase from={r(169.28)} to={r(180.28)} style={{ flexDirection: "row", gap: 70 }}>
        {ERAS.map((e) => (
          <Reveal key={e.title} delay={r(e.at)}>
            <div
              style={{
                width: 700,
                height: 460,
                borderRadius: 28,
                background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
                border: `2px solid ${C.teal}88`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 34,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
                <Icon name={e.from} size={120} color={C.gray} />
                <div style={{ fontFamily: F.bold, fontSize: 70, color: C.teal }}>→</div>
                <Icon name={e.to} size={120} color={C.neon} />
              </div>
              <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>{e.title}</div>
              <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>{e.sub}</div>
            </div>
          </Reveal>
        ))}
      </Phase>

      <Phase from={r(180.28)} to={r(186.62) + 10} style={{ flexDirection: "row", gap: 90 }}>
        <div style={{ width: 460 }}>
          <Reveal delay={r(180.5)}>
            <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray }}>NEW TOOLS, EVERY YEAR</div>
            <div style={{ fontFamily: F.bold, fontSize: 150, lineHeight: 1, color: C.white }}>{dozens}</div>
          </Reveal>
          <Reveal delay={r(184.6)}>
            <div style={{ fontFamily: F.bold, fontSize: 58, color: C.danger, textShadow: textGlow(C.danger, 0.8), marginTop: 20 }}>half died</div>
          </Reveal>
        </div>
        <Reveal delay={r(180.6)} style={{ width: 960 }}>
          <TileField cols={12} rows={4} ratio={0.5} from={r(184.2)} to={r(185.8)} gap={14} seed={3} failColor={mixHex(C.danger, C.bg, 0.4)} passColor={C.teal} />
        </Reveal>
      </Phase>
    </AbsoluteFill>
  );
};

const Track: React.FC<{ value: number; color: string; label: string; tag: string; tagAt: number }> = ({ value, color, label, tag, tagAt }) => (
  <div style={{ width: 600 }}>
    <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray }}>{label}</div>
    <div style={{ marginTop: 12, height: 28, borderRadius: 14, background: C.bgDeep, border: `1px solid ${C.gray}44`, overflow: "hidden" }}>
      <div style={{ height: "100%", width: `${value * 100}%`, background: color, boxShadow: glow(color, 0.6) }} />
    </div>
    <Reveal delay={tagAt}>
      <div style={{ marginTop: 22, fontFamily: F.bold, fontSize: 46, color, textShadow: textGlow(color, 0.6) }}>{tag}</div>
    </Reveal>
  </div>
);

/** The two people of the last shift: the one who waited and the one who dove
 * in with the raw tools — and where each one's standing went. */
export const TwoPaths: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fall = interpolate(frame, [r(188.4), r(192.0)], [0.7, 0], { ...clamp, easing: EASE_IO });
  const rise = interpolate(frame, [r(194.2), r(197.2)], [0.35, 1], { ...clamp, easing: EASE_IO });
  const rightIn = interpolate(frame, [r(192.94), r(193.5)], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SplitCompare
        delay={r(186.8)}
        gap={140}
        left={
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 24 }}>
              <PersonGlyph size={170} color={C.gray} />
              <Icon name="clock" size={70} color={C.gray} />
            </div>
            <div style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>Waited for perfect</div>
            <Track value={fall} color={C.danger} label="STANDING" tag="Out of the profession" tagAt={r(191.4)} />
          </div>
        }
        right={
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40, opacity: rightIn }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 24 }}>
              <PersonGlyph size={170} color={C.neon} />
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {["beta", "v0.3", "buggy"].map((t) => (
                  <div key={t} style={{ fontFamily: F.mono, fontSize: 22, color: C.neon, border: `1px solid ${C.neon}88`, borderRadius: 8, padding: "4px 12px" }}>
                    {t}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>Got hands dirty</div>
            <Track value={rise} color={C.neon} label="STANDING" tag="Massive edge" tagAt={r(196.0)} />
          </div>
        }
      />
    </AbsoluteFill>
  );
};

const BUTTONS: { label: string; icon: IconName }[] = [
  { label: "Render", icon: "image" },
  { label: "Layers", icon: "layers" },
  { label: "Export", icon: "download" },
  { label: "Nodes", icon: "branch" },
  { label: "Settings", icon: "sliders" },
  { label: "Share", icon: "link" },
];
const PERM = [3, 0, 5, 1, 4, 2];
const SLOT = 212;

/**
 * What the winners did not win on: where the buttons were, and the commands
 * by heart. Both shown memorised, then the buttons shuffle and the commands
 * are rewritten under the same marker.
 */
export const ButtonsMoved: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const shuffle = interpolate(frame, [r(206.2), r(207.0)], [0, 1], { ...clamp, easing: EASE_IO });
  const swap = interpolate(frame, [r(207.2), r(207.7)], [0, 1], clamp);
  const memo = interpolate(frame, [r(201.4), r(201.9)], [0, 1], clamp);
  const lost = frame >= r(206.4);

  const commands = [
    { old: "render --engine=v1 --tiles 64", now: "export --pipeline v2" },
    { old: "config set gpu.mode legacy", now: "settings.gpu = auto" },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <AppWindow delay={r(198.2)} title="Editor" width={1440} height={720}>
        <div style={{ display: "flex", flexDirection: "column", gap: 40, padding: 20 }}>
          <div style={{ display: "flex", gap: 34, fontFamily: F.regular, fontSize: 24, color: C.gray }}>
            {["File", "Edit", "View", "Render", "Window", "Help"].map((m) => (
              <span key={m}>{m}</span>
            ))}
          </div>
          <div style={{ position: "relative", height: 130 }}>
            {BUTTONS.map((b, i) => (
              <div
                key={b.label}
                style={{
                  position: "absolute",
                  left: i * SLOT + (PERM[i] - i) * SLOT * shuffle,
                  top: 0,
                  width: SLOT - 20,
                  height: 120,
                  borderRadius: 16,
                  background: C.panel,
                  border: `1px solid ${C.gray}44`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10,
                }}
              >
                <Icon name={b.icon} size={40} color={C.neon} />
                <div style={{ fontFamily: F.bold, fontSize: 24, color: C.white }}>{b.label}</div>
              </div>
            ))}
            <div
              style={{
                position: "absolute",
                left: -14,
                top: -14,
                width: BUTTONS.length * SLOT + 8,
                height: 148,
                borderRadius: 22,
                border: `3px dashed ${lost ? C.danger : C.neon}`,
                opacity: memo,
              }}
            />
            <div
              style={{
                position: "absolute",
                right: 20,
                top: -58,
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 3,
                color: lost ? C.danger : C.neon,
                opacity: memo,
              }}
            >
              {lost ? "MEMORIZED → ?" : "MEMORIZED"}
            </div>
          </div>
          <Reveal delay={r(203.8)}>
            <div style={{ padding: 26, borderRadius: 16, background: C.bgDeep, border: `1px solid ${C.teal}55`, fontFamily: F.mono, fontSize: 30, display: "flex", flexDirection: "column", gap: 16 }}>
              {commands.map((c) => (
                <div key={c.old} style={{ position: "relative", height: 40 }}>
                  <div style={{ position: "absolute", color: C.white, opacity: 1 - swap }}>
                    <span style={{ color: C.teal }}>$ </span>
                    {c.old}
                  </div>
                  <div style={{ position: "absolute", color: C.white, opacity: swap }}>
                    <span style={{ color: C.teal }}>$ </span>
                    {c.now}
                  </div>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </AppWindow>
    </AbsoluteFill>
  );
};

/** Rule-of-thirds frame with a light cone falling on the subject. */
const LightSketch: React.FC = () => (
  <svg width={300} height={190} viewBox="0 0 300 190">
    <defs>
      <linearGradient id="beam" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor={C.neon} stopOpacity={0.55} />
        <stop offset="1" stopColor={C.neon} stopOpacity={0} />
      </linearGradient>
    </defs>
    <rect x={2} y={2} width={296} height={186} rx={10} fill="none" stroke={C.gray} strokeWidth={2} />
    {[100, 200].map((x) => (
      <line key={x} x1={x} y1={2} x2={x} y2={188} stroke={C.gray} strokeOpacity={0.35} strokeDasharray="5 6" />
    ))}
    {[63, 126].map((y) => (
      <line key={y} x1={2} y1={y} x2={298} y2={y} stroke={C.gray} strokeOpacity={0.35} strokeDasharray="5 6" />
    ))}
    <path d="M 30 18 L 230 90 L 160 160 Z" fill="url(#beam)" />
    <circle cx={30} cy={18} r={10} fill={C.neon} />
    <circle cx={200} cy={126} r={26} fill={C.white} />
  </svg>
);

/** One node becoming three becoming nine. */
const ScaleSketch: React.FC<{ t: number }> = ({ t }) => {
  const lvl2 = [-1, 0, 1].map((k) => ({ x: 150 + k * 90, y: 95 }));
  const lvl3 = lvl2.flatMap((p) => [-1, 0, 1].map((k) => ({ x: p.x + k * 28, y: 170, px: p.x })));
  return (
    <svg width={300} height={190} viewBox="0 0 300 190">
      {lvl2.map((p, i) => (
        <line key={i} x1={150} y1={22} x2={p.x} y2={p.y} stroke={C.teal} strokeWidth={2} opacity={Math.min(1, t * 2)} />
      ))}
      {lvl3.map((p, i) => (
        <line key={i} x1={p.px} y1={95} x2={p.x} y2={p.y} stroke={C.teal} strokeWidth={2} opacity={Math.max(0, t * 2 - 1)} />
      ))}
      <circle cx={150} cy={22} r={14} fill={C.neon} />
      {lvl2.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={11} fill={C.neon} opacity={Math.min(1, t * 2)} />
      ))}
      {lvl3.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={8} fill={C.neon} opacity={Math.max(0, t * 2 - 1)} />
      ))}
    </svg>
  );
};

/** Three stages with packets moving through them. */
const FlowSketch: React.FC<{ frame: number }> = ({ frame }) => (
  <svg width={300} height={190} viewBox="0 0 300 190">
    {[20, 120, 220].map((x) => (
      <rect key={x} x={x} y={70} width={60} height={50} rx={10} fill={C.panel} stroke={C.teal} strokeWidth={2} />
    ))}
    <line x1={80} y1={95} x2={120} y2={95} stroke={C.teal} strokeWidth={2} />
    <line x1={180} y1={95} x2={220} y2={95} stroke={C.teal} strokeWidth={2} />
    {[0, 1, 2].map((k) => {
      const x = 20 + ((frame * 4 + k * 87) % 260);
      return <circle key={k} cx={x} cy={95} r={7} fill={C.neon} />;
    })}
  </svg>
);

/**
 * What hands-on practice actually left behind: three mental models, drawn,
 * under a strip of interface that fades away while they stay lit.
 */
export const Principles: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fade = interpolate(frame, [r(219.0), r(220.2)], [0, 1], { ...clamp, easing: EASE });
  const lit = interpolate(frame, [r(221.0), r(221.8)], [0, 1], clamp);
  const grow = interpolate(frame, [r(215.6), r(216.9)], [0, 1], clamp);

  const cards = [
    { title: "Light & composition", at: 212.7, art: <LightSketch /> },
    { title: "How networks scale", at: 215.3, art: <ScaleSketch t={grow} /> },
    { title: "How data flows", at: 216.7, art: <FlowSketch frame={frame} /> },
  ];

  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 46 }}>
      <Reveal delay={r(209.0)}>
        <div
          style={{
            display: "flex",
            gap: 18,
            padding: "18px 26px",
            borderRadius: 18,
            border: `2px dashed ${C.gray}66`,
            opacity: 1 - fade,
            translate: `0px ${-fade * 40}px`,
          }}
        >
          {BUTTONS.map((b) => (
            <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", borderRadius: 10, background: C.panel, fontFamily: F.regular, fontSize: 24, color: C.gray }}>
              <Icon name={b.icon} size={26} color={C.gray} /> {b.label}
            </div>
          ))}
        </div>
      </Reveal>

      <div style={{ display: "flex", gap: 50 }}>
        {cards.map((c) => (
          <Reveal key={c.title} delay={r(c.at)}>
            <div
              style={{
                width: 480,
                padding: "40px 30px",
                borderRadius: 26,
                background: `linear-gradient(160deg, ${C.panel}, ${C.bg})`,
                border: `2px solid ${lit > 0 ? C.neon : `${C.teal}88`}`,
                boxShadow: lit > 0 ? glow(C.neon, lit) : "0 24px 50px rgba(0,0,0,0.45)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 28,
              }}
            >
              {c.art}
              <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{c.title}</div>
            </div>
          </Reveal>
        ))}
      </div>

      <div style={{ opacity: lit, translate: `0px ${(1 - lit) * 16}px` }}>
        <Mono size={30} color={C.neon}>
          MENTAL MODELS · STAY
        </Mono>
      </div>
    </AbsoluteFill>
  );
};
