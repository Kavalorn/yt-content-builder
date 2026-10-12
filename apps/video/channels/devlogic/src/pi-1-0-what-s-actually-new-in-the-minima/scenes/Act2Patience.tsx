import React from "react";
import { AbsoluteFill, Easing, interpolate, random, useCurrentFrame } from "remotion";
import { BalanceScale } from "../../shared/BalanceScale";
import { Icon, type IconName } from "../../shared/Icons";
import { LevelGauges } from "../../shared/LevelGauges";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Terminal } from "../../shared/Terminal";
import { ToggleRow } from "../../shared/ToggleRow";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { FEATURES } from "../components/FeatureLog";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ── What Pi already was ────────────────────────────────────────── */

const RoleCard: React.FC<{ at: number; icon: IconName; title: string; children: React.ReactNode }> = ({
  at,
  icon,
  title,
  children,
}) => (
  <Reveal delay={at} y={34}>
    <div
      style={{
        width: 520,
        height: 540,
        borderRadius: 22,
        border: `1px solid ${C.teal}66`,
        background: `linear-gradient(165deg, ${C.panel}f0, ${C.bg}f5)`,
        boxShadow: `0 30px 70px rgba(0,0,0,0.45), 0 0 34px ${C.neon}10`,
        padding: "34px 36px",
        display: "flex",
        flexDirection: "column",
        gap: 28,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div
          style={{
            width: 68,
            height: 68,
            borderRadius: 16,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}88`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name={icon} size={38} color={C.neon} />
        </div>
        <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white, lineHeight: 1.1 }}>{title}</span>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>{children}</div>
    </div>
  </Reveal>
);

const PROVIDERS = ["Anthropic", "OpenAI", "Google", "xAI", "Mistral"];

export const AlreadyWas: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const word = interpolate(frame, [r(86.57), r(86.57) + 16], [0, 1], { ...clamp, easing: EASE });
  const bend = interpolate(frame, [r(86.9), r(87.6), r(88.3), r(88.9)], [1, 1.35, 0.8, 1], {
    ...clamp,
    easing: Easing.inOut(Easing.sin),
  });

  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 44 }}>
      <Kicker delay={r(69.91)}>pi, before 1.0</Kicker>
      <div style={{ display: "flex", gap: 40 }}>
        <RoleCard at={r(75.11)} icon="cloud" title="Every major provider">
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {[...PROVIDERS, "+ more"].map((p, i) => (
              <Reveal key={p} delay={r(75.4) + i * 4} y={10}>
                <div
                  style={{
                    padding: "10px 18px",
                    borderRadius: 10,
                    background: i < PROVIDERS.length ? `${C.panel}` : "transparent",
                    border: `1px solid ${i < PROVIDERS.length ? `${C.teal}77` : `${C.gray}44`}`,
                    fontFamily: F.mono,
                    fontSize: 24,
                    color: i < PROVIDERS.length ? C.white : C.gray,
                  }}
                >
                  {p}
                </div>
              </Reveal>
            ))}
          </div>
        </RoleCard>
        <RoleCard at={r(78.15)} icon="globe" title="Daily driver">
          <Terminal
            title="pi"
            lines={["pi", "> fix the flaky test", "  read 3 files · edit 1", "  ✓ tests pass"]}
            delay={r(78.6)}
            typeAt={r(79.0)}
            cps={40}
            width={448}
            fontSize={21}
            promptSymbol="❯"
          />
        </RoleCard>
        <RoleCard at={r(81.95)} icon="layers" title="Base layer">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            {["support agent", "research bot", "internal tool"].map((a, i) => (
              <Reveal key={a} delay={r(82.6) + i * 6} y={-16}>
                <div
                  style={{
                    width: 380 - i * 30,
                    padding: "12px 0",
                    textAlign: "center",
                    borderRadius: 10,
                    border: `1px dashed ${C.gray}88`,
                    fontFamily: F.mono,
                    fontSize: 22,
                    color: C.gray,
                  }}
                >
                  {a}
                </div>
              </Reveal>
            ))}
            <div
              style={{
                width: 420,
                height: 76,
                marginTop: 8,
                borderRadius: 12,
                background: `${C.neon}1e`,
                border: `1px solid ${C.neon}`,
                boxShadow: glow(C.neon, 0.6),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 34,
                color: C.white,
                transform: `scaleX(${bend})`,
              }}
            >
              Pi
            </div>
          </div>
        </RoleCard>
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: 26,
          opacity: word,
          translate: `0px ${(1 - word) * 20}px`,
        }}
      >
        <span style={{ fontFamily: F.display, fontSize: 84, color: C.neon, textShadow: textGlow(C.neon, 0.9) }}>
          “supermalleable”
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray }}>— the Pi team</span>
      </div>
    </AbsoluteFill>
  );
};

/* ── Trust ──────────────────────────────────────────────────────── */

const RINGS = 7;

/** Feedback raining into the core, every batch leaving one more ring. */
const HardeningCore: React.FC<{ at: number; over: number; dependAt: number }> = ({ at, over, dependAt }) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [at, at + over], [0, 1], clamp);
  const dep = interpolate(frame, [dependAt, dependAt + 16], [0, 1], { ...clamp, easing: EASE });
  const coreY = 380;
  return (
    <div style={{ position: "relative", width: 1500, height: 860 }}>
      {/* feedback drops */}
      {Array.from({ length: 26 }).map((_, i) => {
        const t = at + (i / 26) * over;
        const fall = interpolate(frame, [t, t + 26], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
        const pr = random(`drop-${i}`) > 0.55;
        const x = 750 + (random(`dropx-${i}`) - 0.5) * 900;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - 46,
              top: 0,
              width: 92,
              padding: "6px 0",
              textAlign: "center",
              borderRadius: 8,
              border: `1px solid ${pr ? C.neon : C.teal}99`,
              background: `${C.bg}dd`,
              fontFamily: F.mono,
              fontSize: 20,
              color: pr ? C.neon : C.gray,
              opacity: fall > 0 && fall < 1 ? interpolate(fall, [0, 0.15, 0.8, 1], [0, 1, 1, 0]) : 0,
              translate: `0px ${fall * (coreY - 40)}px`,
            }}
          >
            {pr ? "PR" : "issue"}
          </div>
        );
      })}
      {/* rings */}
      {Array.from({ length: RINGS }).map((_, k) => {
        const on = interpolate(progress, [(k + 0.5) / (RINGS + 1), (k + 1) / (RINGS + 1)], [0, 1], clamp);
        const size = 220 + k * 46;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              left: 750 - size / 2,
              top: coreY + 110 - size / 2,
              width: size,
              height: size,
              borderRadius: 40 + k * 8,
              border: `2px solid ${C.neon}`,
              opacity: on * (0.85 - k * 0.09),
              boxShadow: k === 0 ? glow(C.neon, 0.6) : "none",
            }}
          />
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 750 - 90,
          top: coreY + 20,
          width: 180,
          height: 180,
          borderRadius: 36,
          background: `${C.neon}22`,
          border: `2px solid ${C.neon}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.display,
          fontSize: 86,
          color: C.white,
          textShadow: textGlow(C.neon, 0.8),
        }}
      >
        Pi
      </div>
      {/* who depends on it */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: coreY + 300,
          display: "flex",
          justifyContent: "center",
          gap: 520,
          opacity: dep,
          translate: `0px ${(1 - dep) * 24}px`,
        }}
      >
        {(
          [
            ["users", "people"],
            ["server", "businesses"],
          ] as const
        ).map(([icon, label]) => (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Icon name={icon} size={52} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const Trust: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const eq = interpolate(frame, [r(92.65), r(92.65) + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(94.43) + 8} style={{ flexDirection: "row", gap: 60 }}>
        <Reveal delay={6} y={30}>
          <span style={{ fontFamily: F.display, fontSize: 260, color: C.neon, textShadow: textGlow(C.neon, 1.2) }}>1.0</span>
        </Reveal>
        <div style={{ display: "flex", alignItems: "center", gap: 50, opacity: eq, translate: `0px ${(1 - eq) * 30}px` }}>
          <span style={{ fontFamily: F.display, fontSize: 200, color: C.gray }}>=</span>
          <Icon name="shield" size={170} color={C.white} />
          <span style={{ fontFamily: F.display, fontSize: 200, color: C.white }}>trust</span>
        </div>
      </Phase>
      <Phase from={r(94.43)} to={r(104.61) + 2}>
        <div style={{ position: "absolute", top: 80, width: "100%", display: "flex", justifyContent: "center" }}>
          <Kicker delay={r(94.43) + 4}>months of feedback · hardened</Kicker>
        </div>
        <HardeningCore at={r(94.8)} over={r(101.0) - r(94.8)} dependAt={r(101.3)} />
      </Phase>
    </AbsoluteFill>
  );
};

/* ── Dead weight ────────────────────────────────────────────────── */

const HYPES = ["agent swarms", "new protocol", "auto-mode", "memory layer", "plan board", "voice input", "sub-agents", "skills store", "bg tasks"];
const COL_W = 160;
const BAR_MAX = 230;

const HypeColumn: React.FC<{ label: string; at: number; peak: number; hot?: boolean; dropAt?: number; deadAt?: number }> = ({
  label,
  at,
  peak,
  hot,
  dropAt,
  deadAt,
}) => {
  const frame = useCurrentFrame();
  const rise = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
  const decay = interpolate(frame, [at + 14, at + (hot ? 90 : 46)], [1, 0.08], clamp);
  const h = BAR_MAX * peak * rise * decay;
  const appear = interpolate(frame, [at, at + 8], [0, 1], clamp);
  const faded = interpolate(frame, [at + 30, at + 46], [0, 1], clamp);
  const drop = dropAt === undefined ? 0 : interpolate(frame, [dropAt, dropAt + 20], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const dead = deadAt === undefined ? 0 : interpolate(frame, [deadAt, deadAt + 20], [0, 1], clamp);
  const tone = hot ? (dead > 0.5 ? C.gray : C.qwen) : faded > 0.5 ? C.gray : C.neon;
  return (
    <div style={{ width: COL_W, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <div style={{ height: BAR_MAX, display: "flex", alignItems: "flex-end" }}>
        <div
          style={{
            width: 46,
            height: h,
            borderRadius: "8px 8px 2px 2px",
            background: `linear-gradient(${tone}, ${tone}44)`,
            boxShadow: hot && dead < 0.5 ? glow(C.qwen, 0.7) : "none",
          }}
        />
      </div>
      <div
        style={{
          padding: "8px 12px",
          borderRadius: 8,
          border: `1px solid ${tone}${hot ? "" : "88"}`,
          background: hot ? `${tone}22` : "transparent",
          fontFamily: F.mono,
          fontSize: 19,
          color: hot ? C.white : tone,
          whiteSpace: "nowrap",
          opacity: appear * (hot ? 1 : 1 - faded * 0.55),
          translate: `0px ${drop * 330}px`,
        }}
      >
        {label}
      </div>
    </div>
  );
};

export const DeadWeight: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const coreIn = interpolate(frame, [r(111.6), r(111.6) + 14], [0, 1], { ...clamp, easing: EASE });
  const deadAt = r(114.8);
  const foreverAt = r(116.3);
  const dead = interpolate(frame, [deadAt, deadAt + 14], [0, 1], clamp);
  const forever = interpolate(frame, [foreverAt, foreverAt + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "flex-start", alignItems: "center", paddingTop: 110 }}>
      <Kicker delay={r(104.8)}>agent tooling · week by week</Kicker>
      <div style={{ display: "flex", marginTop: 50, position: "relative" }}>
        {HYPES.map((h, i) => (
          <HypeColumn key={h} label={h} at={r(108.1) + i * 11} peak={0.35 + random(`hype-${i}`) * 0.3} />
        ))}
        <HypeColumn label="everywhere now" at={r(112.11) - 18} peak={1} hot dropAt={r(113.4)} deadAt={deadAt} />
      </div>
      <div style={{ display: "flex", gap: 0, marginTop: 4 }}>
        {Array.from({ length: HYPES.length + 1 }).map((_, i) => (
          <div key={i} style={{ width: COL_W, textAlign: "center", fontFamily: F.mono, fontSize: 18, color: `${C.gray}aa` }}>
            W{i + 1}
          </div>
        ))}
      </div>
      {/* the core it fell into */}
      <div
        style={{
          position: "absolute",
          top: 690,
          // under the last week's column, which is where the hot chip lands
          left: 1300,
          width: 520,
          height: 200,
          borderRadius: 20,
          border: `2px solid ${C.teal}`,
          background: `${C.teal}14`,
          opacity: coreIn,
        }}
      >
        <div style={{ position: "absolute", left: 22, top: 16, fontFamily: F.mono, fontSize: 22, color: C.teal, letterSpacing: 2 }}>
          YOUR CORE
        </div>
        <div
          style={{
            position: "absolute",
            right: 22,
            bottom: 18,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.gray,
            opacity: dead,
          }}
        >
          dead weight
        </div>
        <div
          style={{
            position: "absolute",
            left: 22,
            bottom: 16,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.qwen,
            opacity: forever,
          }}
        >
          <Icon name="lock" size={26} color={C.qwen} />
          for good
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ── The scale ──────────────────────────────────────────────────── */

const STEPS: { label: string; icon: IconName; t: number }[] = [
  { label: "wait", icon: "clock", t: 118.87 },
  { label: "prove", icon: "globe", t: 120.67 },
  { label: "weigh", icon: "target", t: 122.49 },
];

export const TheScale: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 30 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        {STEPS.map((s, i) => {
          const at = r(s.t) + 2;
          const next = i < STEPS.length - 1 ? r(STEPS[i + 1].t) : Infinity;
          const active = frame >= at && frame < next;
          return (
            <React.Fragment key={s.label}>
              {i > 0 ? <span style={{ fontFamily: F.mono, fontSize: 34, color: `${C.gray}88` }}>→</span> : null}
              <Reveal delay={at} y={14}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    padding: "14px 30px",
                    borderRadius: 999,
                    border: `1px solid ${active ? C.neon : `${C.teal}88`}`,
                    background: active ? `${C.neon}1c` : "transparent",
                    boxShadow: active ? glow(C.neon, 0.6) : "none",
                  }}
                >
                  <Icon name={s.icon} size={36} color={active ? C.neon : C.gray} />
                  <span style={{ fontFamily: F.bold, fontSize: 36, color: active ? C.white : C.gray }}>{s.label}</span>
                </div>
              </Reveal>
            </React.Fragment>
          );
        })}
      </div>
      <BalanceScale
        delay={r(122.6)}
        left={{
          label: "Real usefulness",
          icon: "check",
          accent: C.neon,
          weights: ["used daily", "proven elsewhere", "fills a gap"],
          at: r(125.0),
        }}
        right={{
          label: "Added complexity",
          icon: "layers",
          accent: C.qwen,
          weights: ["new surface", "upkeep"],
          at: r(124.3),
        }}
        from={0}
        tilt={-0.8}
        tiltAt={r(126.0)}
        width={1400}
        height={700}
      />
    </AbsoluteFill>
  );
};

/* ── Still Pi ───────────────────────────────────────────────────── */

const Pile: React.FC<{ strikeAt: number }> = ({ strikeAt }) => {
  const frame = useCurrentFrame();
  const strike = interpolate(frame, [strikeAt, strikeAt + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ position: "relative", width: 900, height: 560, display: "flex", flexDirection: "column-reverse", alignItems: "center" }}>
      {Array.from({ length: 11 }).map((_, i) => {
        const t = 4 + i * 4;
        const e = interpolate(frame, [t, t + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
        return (
          <div
            key={i}
            style={{
              width: 260 + random(`pile-${i}`) * 360,
              height: 40,
              marginTop: 6,
              marginLeft: (random(`pilex-${i}`) - 0.5) * 160,
              borderRadius: 8,
              border: `1px solid ${C.gray}66`,
              background: `${C.gray}22`,
              fontFamily: F.mono,
              fontSize: 20,
              color: C.gray,
              display: "flex",
              alignItems: "center",
              paddingLeft: 16,
              opacity: e,
              translate: `0px ${(1 - e) * -50}px`,
            }}
          >
            + added
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 40,
          right: 40,
          top: "50%",
          height: 8,
          borderRadius: 4,
          background: C.danger,
          boxShadow: glow(C.danger, 0.7),
          transform: `scaleX(${strike})`,
          transformOrigin: "left",
        }}
      />
    </div>
  );
};

export const StillPi: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const focusAt = r(139.87);
  const focus = interpolate(frame, [focusAt, focusAt + 12], [0, 1], clamp);
  const stamp = interpolate(frame, [r(138.29), r(138.29) + 12], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(131.29) + 8}>
        <Pile strikeAt={r(129.6)} />
      </Phase>
      <Phase from={r(131.29)} to={r(143.74) + 2} style={{ flexDirection: "row", gap: 80 }}>
        <div
          style={{
            width: 980,
            padding: "22px 0",
            borderRadius: 22,
            border: `1px solid ${C.teal}55`,
            background: `${C.bg}d9`,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          {FEATURES.map((f, i) => (
            <div key={f.label} style={{ opacity: i === 0 ? 1 : 1 - focus * 0.7 }}>
              <ToggleRow
                label={f.label}
                icon={f.icon}
                on={false}
                flipAt={r(131.6) + i * 7}
                onColor={C.neon}
                width={980}
                delay={r(131.29) + i * 3}
                style={i === 0 && focus > 0 ? { boxShadow: glow(C.neon, focus) } : undefined}
              />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <LevelGauges
            gauges={[
              { label: "Capability", icon: "bolt" },
              { label: "Simplicity", icon: "sparkle" },
            ]}
            states={[
              [0.35, 0.86],
              [0.92, 0.84],
            ]}
            at={[r(133.6)]}
            duration={30}
            width={560}
            height={540}
            delay={r(131.6)}
          />
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 44,
              color: C.neon,
              textShadow: textGlow(C.neon, 0.7),
              opacity: stamp,
              translate: `0px ${(1 - stamp) * 16}px`,
            }}
          >
            ❯ still pi
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
