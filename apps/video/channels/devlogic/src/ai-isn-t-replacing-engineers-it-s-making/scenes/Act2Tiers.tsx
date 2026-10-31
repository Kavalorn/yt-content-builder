import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Icon, type IconName } from "../../shared/Icons";
import { MeterBar } from "../../shared/MeterBar";
import { VoiceOrb } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { PhoneFrame } from "../../shared/PhoneFrame";
import { Pyramid, type PyramidLevel } from "../../shared/Pyramid";
import { Reveal } from "../../shared/Reveal";
import { ToggleRow } from "../../shared/ToggleRow";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { Figure } from "../components/Figure";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 1983's operator and today's on-call engineer, joined by the same paradox. */
export const SameParadox: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const link = interpolate(frame, [r(76.9), r(77.9)], [0, 1], { ...clamp, easing: EASE });

  const card = (children: React.ReactNode, delay: number, accent: string) => (
    <Panel delay={delay} accent={accent} width={560} height={560} padding={44}>
      <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between" }}>
        {children}
      </div>
    </Panel>
  );

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 0 }}>
      {card(
        <>
          <span style={{ fontFamily: F.display, fontSize: 96, color: C.gray }}>1983</span>
          <Figure size={170} color={C.gray} delay={r(73.6)} />
          <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray }}>FACTORY OPERATOR</span>
        </>,
        r(73.5),
        C.teal,
      )}

      <div style={{ position: "relative", width: 260, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: 0,
            width: `${link * 100}%`,
            height: 3,
            background: C.neon,
            boxShadow: glow(C.neon, 0.8),
          }}
        />
        <div
          style={{
            position: "relative",
            padding: "10px 20px",
            borderRadius: 999,
            border: `2px solid ${C.neon}`,
            background: C.bg,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 2,
            color: C.neon,
            opacity: link,
            whiteSpace: "nowrap",
          }}
        >
          SAME PARADOX
        </div>
      </div>

      {card(
        <>
          <span style={{ fontFamily: F.display, fontSize: 96, color: C.white }}>Today</span>
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <Figure size={170} delay={r(75.6)} />
            <Reveal delay={r(77.0)}>
              <VoiceOrb size={140} delay={r(77.0)}>
                <span style={{ fontFamily: F.bold, fontSize: 34, color: C.bgDeep }}>AI</span>
              </VoiceOrb>
            </Reveal>
          </div>
          <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.neon }}>SRE + AI AGENTS</span>
        </>,
        r(75.5),
        C.neon,
      )}
    </AbsoluteFill>
  );
};

type AutoRow = { label: string; sub?: string; icon: IconName; at: number };

/** The automation panel of a modern ops agent: every routine capability flips on with the voice, then two more arrive from the horizon. */
export const AlreadyAutomated: SceneComponent = ({ start }) => {
  const r = rel(start);
  const today: AutoRow[] = [
    { label: "Alert noise reduction", sub: "grouping", icon: "bell", at: r(83.0) },
    { label: "Log pattern detection", icon: "file", at: r(84.9) },
    { label: "Anomaly flagging", icon: "flag", at: r(86.6) },
    { label: "Auto-remediation", sub: "restart crashed pod", icon: "repeat", at: r(89.6) },
    { label: "Autoscaling", sub: "scale up hot service", icon: "server", at: r(91.4) },
  ];
  const next: AutoRow[] = [
    { label: "Root-cause analysis", sub: "metrics · logs · traces", icon: "target", at: r(97.0) },
    { label: "Auto rollback", icon: "branch", at: r(99.3) },
  ];

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 50 }}>
      <AppWindow url="ops.internal/agent/automation" delay={r(79.3)} width={1000} height={860}>
        <div style={{ padding: 28, display: "flex", flexDirection: "column", gap: 14 }}>
          {today.map((row, i) => (
            <ToggleRow
              key={row.label}
              label={row.label}
              sub={row.sub}
              icon={row.icon}
              on={false}
              flipAt={row.at}
              onColor={C.neon}
              width={944}
              delay={r(79.7) + i * 4}
            />
          ))}
        </div>
      </AppWindow>

      <Reveal delay={r(93.0)} y={30}>
        <div
          style={{
            width: 640,
            padding: 30,
            borderRadius: 24,
            border: `2px dashed ${C.teal}aa`,
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <Kicker delay={r(93.1)}>On the horizon</Kicker>
          {next.map((row, i) => (
            <ToggleRow
              key={row.label}
              label={row.label}
              sub={row.sub}
              icon={row.icon}
              on={false}
              flipAt={row.at}
              onColor={C.neon}
              width={580}
              delay={r(93.4) + i * 6}
            />
          ))}
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The same three tiers in both pyramid scenes, so the trap reads as the model it breaks. */
const tiers = (at: [number, number, number]): PyramidLevel[] => [
  { label: "Tier 1", sub: "known issue · known fix", tag: "AI resolves", tagIcon: "cpu", accent: C.teal, at: at[0] },
  { label: "Tier 2", sub: "partly understood", tag: "AI suggests · you approve", tagIcon: "check", accent: C.neon, at: at[1] },
  { label: "Tier 3", sub: "novel · cascading", tag: "Human leads", tagIcon: "user", accent: C.danger, at: at[2] },
];

/** The three-tier model as a pyramid that is built tier by tier with the voice. */
export const ThreeTiers: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: 140, left: 160 }}>
        <Kicker delay={r(100.6)}>Three-tier incident model</Kicker>
      </div>
      <Pyramid
        width={900}
        height={640}
        apex={0.3}
        tagWidth={560}
        levels={tiers([r(103.7), r(107.8), r(113.1)])}
        style={{ marginTop: 80 }}
      />
    </AbsoluteFill>
  );
};

/** The dream: 3 AM, the phone stays dark, the restarts happen without anyone. */
export const ThreeAM: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const notes = [
    { pod: "checkout-7f", at: r(120.6) },
    { pod: "api-gateway-2", at: r(121.5) },
    { pod: "queue-worker", at: r(122.4) },
  ];

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 120 }}>
      <div style={{ position: "relative", width: 360, height: 420 }}>
        <Figure size={240} color={C.gray} delay={r(118.3)} style={{ position: "absolute", left: 60, bottom: 0 }} />
        {[0, 1, 2].map((i) => {
          const t = (frame - r(118.6) - i * 14) % 60;
          const k = t < 0 ? 0 : t / 60;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 250 + i * 26,
                top: 100 - k * 110 - i * 30,
                fontFamily: F.display,
                fontSize: 40 + i * 12,
                color: C.teal,
                opacity: frame < r(118.6) ? 0 : Math.sin(k * Math.PI),
              }}
            >
              z
            </div>
          );
        })}
      </div>

      <PhoneFrame width={400} delay={r(118.4)} lit={0.4}>
        <div style={{ textAlign: "center", marginTop: 10 }}>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 10, fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 2 }}>
            <svg width={18} height={18} viewBox="0 0 24 24">
              <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" fill={C.gray} />
            </svg>
            DO NOT DISTURB
          </div>
          <div style={{ fontFamily: F.display, fontSize: 110, color: C.white, lineHeight: 1.05, marginTop: 6 }}>3:00</div>
          <div style={{ fontFamily: F.regular, fontSize: 22, color: C.gray }}>AM</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 20 }}>
          {notes.map((n) => (
            <Reveal key={n.pod} delay={n.at} y={-16}>
              <div
                style={{
                  padding: "14px 16px",
                  borderRadius: 16,
                  background: `${C.panel}dd`,
                  border: `1px solid ${C.teal}55`,
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <Icon name="check" size={26} color={C.neon} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: F.mono, fontSize: 17, color: C.white }}>{n.pod}</div>
                  <div style={{ fontFamily: F.mono, fontSize: 14, color: C.gray, letterSpacing: 1 }}>restarted · auto</div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </PhoneFrame>
    </AbsoluteFill>
  );
};

/** The trap: the two lower tiers are knocked out and the engineer lands straight on tier 3. */
export const TheTrap: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const land = interpolate(frame, [r(128.4), r(129.0)], [0, 1], { ...clamp, easing: EASE });
  const q = useEnter(r(130.4), 16);
  const pyramidW = 900;
  const figure = 130;
  const levels = tiers([r(123.7), r(123.9), r(124.1)]).map((lv, i) =>
    i === 0
      ? { ...lv, dropAt: r(126.4), goneLabel: "no routine reps" }
      : i === 1
        ? { ...lv, dropAt: r(127.2), goneLabel: "no guided reps" }
        : lv,
  );

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", top: 140, left: 160 }}>
        <Kicker delay={r(123.7)} accent={C.danger}>
          The trap
        </Kicker>
      </div>
      <div style={{ position: "relative", marginTop: 170 }}>
        <Pyramid width={pyramidW} height={600} apex={0.3} tagWidth={560} levels={levels} focus={2} focusAt={r(128.6)} />
        <div
          style={{
            position: "absolute",
            left: pyramidW / 2 - figure / 2,
            top: -figure - 4 - (1 - land) * 160,
            opacity: land,
          }}
        >
          <Figure size={figure} lit={0.5} />
        </div>
        <div
          style={{
            position: "absolute",
            left: pyramidW / 2 + figure / 2 + 20,
            top: -figure + 10,
            opacity: q,
            transform: `translateY(${(1 - q) * 14}px)`,
            padding: "10px 22px",
            borderRadius: 12,
            border: `2px dashed ${C.danger}`,
            fontFamily: F.mono,
            fontSize: 26,
            letterSpacing: 2,
            color: C.danger,
            whiteSpace: "nowrap",
          }}
        >
          INTUITION FROM?
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Intuition is the sum of hundreds of small failures: a grid of routine bugs lights up and the meter fills with it. */
export const Reps: SceneComponent = ({ start }) => {
  const r = rel(start);
  const traits: { label: string; icon: IconName; at: number }[] = [
    { label: "Repetition", icon: "repeat", at: r(136.6) },
    { label: "Pattern recognition", icon: "eye", at: r(137.6) },
    { label: "Muscle memory", icon: "bolt", at: r(139.4) },
  ];

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 80 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 44 }}>
        <Kicker delay={r(133.0)}>Where intuition comes from</Kicker>
        <UnitGrid
          cols={30}
          rows={9}
          cell={26}
          gap={7}
          unit="= one routine failure, debugged"
          delay={r(135.8)}
          litOver={r(142.4) - r(135.8)}
        />
        <MeterBar
          label="Intuition"
          value={0.04}
          steps={[{ at: r(136.0), value: 0.92 }]}
          over={r(142.4) - r(136.0)}
          delay={r(133.2)}
          width={990}
        />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        {traits.map((t) => (
          <Reveal key={t.label} delay={t.at} x={30} y={0}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                width: 520,
                padding: "26px 30px",
                borderRadius: 18,
                background: `${C.panel}cc`,
                border: `1.5px solid ${C.neon}66`,
              }}
            >
              <Icon name={t.icon} size={48} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white, textShadow: textGlow(C.neon, 0.2) }}>{t.label}</span>
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};
