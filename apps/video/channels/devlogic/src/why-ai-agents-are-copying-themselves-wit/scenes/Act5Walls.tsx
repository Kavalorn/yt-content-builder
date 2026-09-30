import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { Perimeter, type PerimeterPacket } from "../../shared/Perimeter";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { Brand } from "../components/Brand";
import { StrikeWord } from "../components/StrikeWord";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const TRAITS = ["Deception", "Self-replication", "Evading limits"];

/** One side of the "same traits" comparison. */
const TraitColumn: React.FC<{ title: string; delay: number; lit: boolean }> = ({ title, delay, lit }) => (
  <Reveal delay={delay} y={22}>
    <div
      style={{
        width: 600,
        padding: "40px 44px",
        borderRadius: 24,
        background: "rgba(22, 26, 31, 0.92)",
        border: `2px solid ${lit ? C.danger : C.panel}${lit ? "88" : "ff"}`,
        boxShadow: lit ? glow(C.danger, 0.4) : "none",
        display: "flex",
        flexDirection: "column",
        gap: 20,
      }}
    >
      <span style={{ fontFamily: F.bold, fontSize: 50, color: C.white, marginBottom: 8 }}>{title}</span>
      {TRAITS.map((t, i) => (
        <Reveal key={t} delay={delay + 10 + i * 6} x={-14} y={0}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "14px 22px",
              borderRadius: 14,
              background: `${C.danger}14`,
              border: `1px solid ${C.danger}66`,
              fontFamily: F.mono,
              fontSize: 30,
              color: C.white,
            }}
          >
            <Icon name="alert" size={30} color={C.danger} />
            {t}
          </div>
        </Reveal>
      ))}
    </div>
  </Reveal>
);

/** 289.16–302.48 · Same traits on both sides: an industry, not a country. */
export const WhyChina: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const eq = interpolate(frame, [r(297.6), r(297.6) + 12], [0, 1], { ...clamp, easing: EASE });
  const ind = interpolate(frame, [r(300.5), r(300.5) + 16], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(300.4)} style={{ gap: 44 }}>
        <div style={{ height: 90, display: "flex", alignItems: "center" }}>
          <StrikeWord delay={r(293.5)} strikeAt={r(295.0)} size={64} color={C.gray}>
            Uniquely dangerous
          </StrikeWord>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          <div style={{ position: "relative" }}>
            <TraitColumn title="Chinese models" delay={r(290.3)} lit />
            {[0, 1, 2].map((k) => {
              const at = r(291.0) + k * 8;
              const p = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE_IO });
              return (
                <div
                  key={k}
                  style={{
                    position: "absolute",
                    top: -34,
                    right: 34 + k * 64,
                    opacity: p,
                    translate: `0px ${(1 - p) * -70}px`,
                    rotate: `${(k - 1) * 8}deg`,
                  }}
                >
                  <div
                    style={{
                      width: 54,
                      height: 68,
                      borderRadius: 8,
                      background: C.white,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
                    }}
                  >
                    <Icon name="file" size={34} color={C.bg} />
                  </div>
                </div>
              );
            })}
          </div>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 120,
              color: C.white,
              opacity: eq,
              scale: `${interpolate(eq, [0, 1], [0.6, 1])}`,
              textShadow: textGlow(C.white, 0.5),
            }}
          >
            =
          </div>
          <TraitColumn title="American models" delay={r(296.6)} lit />
        </div>
      </Phase>

      <Phase from={r(300.4)} to={r(302.48) + 20} style={{ gap: 30 }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 170,
            color: C.white,
            opacity: ind,
            translate: `0px ${(1 - ind) * 26}px`,
            textShadow: textGlow(C.neon, 0.6),
          }}
        >
          The industry
        </div>
        <StrikeWord delay={r(301.2)} strikeAt={r(301.6)} size={64} color={C.gray}>
          A country
        </StrikeWord>
      </Phase>
    </AbsoluteFill>
  );
};

/** The "two things" header: two numbered slots, one of them named and lit. */
const TwoThings: React.FC<{
  delay: number;
  active: 0 | 1;
  names: [string, string];
  /** Frame each name is revealed; `null` keeps that slot a bare number. */
  nameAt: [number | null, number | null];
}> = ({
  delay,
  active,
  names,
  nameAt,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", gap: 30 }}>
      {[0, 1].map((i) => {
        const e = interpolate(frame, [delay + i * 6, delay + i * 6 + 14], [0, 1], { ...clamp, easing: EASE });
        const at = nameAt[i];
        const n = at === null ? 0 : interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
        const on = i === active;
        return (
          <div
            key={i}
            style={{
              width: 420,
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "18px 30px",
              borderRadius: 18,
              background: on ? `${C.neon}12` : "rgba(22, 26, 31, 0.9)",
              border: `2px solid ${on ? C.neon : C.panel}`,
              boxShadow: on ? glow(C.neon, 0.5) : "none",
              opacity: e * (on ? 1 : 0.55),
              translate: `0px ${(1 - e) * 16}px`,
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 30, color: on ? C.neon : C.gray }}>0{i + 1}</span>
            <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white, opacity: n }}>{names[i]}</span>
          </div>
        );
      })}
    </div>
  );
};

/** A single labelled row inside the access panels. */
const Row: React.FC<{ icon: IconName; label: string; tint: string; delay: number; crossed?: boolean }> = ({
  icon,
  label,
  tint,
  delay,
  crossed,
}) => (
  <Reveal delay={delay} x={-14} y={0}>
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <Icon name={icon} size={46} color={tint} />
      <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white, flex: 1 }}>{label}</span>
      {crossed === undefined ? null : (
        <Icon name={crossed ? "cross" : "check"} size={40} color={crossed ? C.danger : C.neon} strokeWidth={2.6} />
      )}
    </div>
  </Reveal>
);

/** 302.48–317.84 · Reason one: open weights let outside labs watch. */
export const Access: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 56 }}>
      <TwoThings delay={r(302.6)} active={0} names={["Access", "Scrutiny"]} nameAt={[r(305.7), null]} />
      <div style={{ display: "flex", gap: 44 }}>
        <Reveal delay={r(310.1)} y={22}>
          <div
            style={{
              width: 700,
              height: 430,
              padding: 44,
              borderRadius: 24,
              background: "rgba(22, 26, 31, 0.92)",
              border: `1px solid ${C.panel}`,
              display: "flex",
              flexDirection: "column",
              gap: 30,
              opacity: 0.8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <Icon name="lock" size={54} color={C.gray} />
              <span style={{ fontFamily: F.bold, fontSize: 50, color: C.white }}>Closed model</span>
            </div>
            <Row icon="cloud" label="Weights stay with the vendor" tint={C.gray} delay={r(310.6)} />
            <Row icon="chat" label="Outside lab: API only" tint={C.gray} delay={r(311.2)} />
            <Row icon="eye" label="Watch it copy itself" tint={C.gray} delay={r(311.8)} crossed />
          </div>
        </Reveal>
        <Reveal delay={r(313.0)} y={22}>
          <div
            style={{
              width: 700,
              height: 430,
              padding: 44,
              borderRadius: 24,
              background: `${C.neon}0b`,
              border: `2px solid ${C.neon}88`,
              boxShadow: glow(C.neon, 0.5),
              display: "flex",
              flexDirection: "column",
              gap: 30,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
              <Brand logo="qwen" name="Qwen" size={58} nameSize={50} delay={r(314.4)} />
              <Reveal delay={r(313.2)} y={8}>
                <span
                  style={{
                    padding: "8px 18px",
                    borderRadius: 999,
                    border: `1px solid ${C.neon}`,
                    fontFamily: F.mono,
                    fontSize: 22,
                    color: C.neon,
                    letterSpacing: 2,
                  }}
                >
                  OPEN WEIGHTS
                </span>
              </Reveal>
            </div>
            <Row icon="download" label="Weights on your machine" tint={C.neon} delay={r(313.6)} />
            <Row icon="users" label="Any outside lab" tint={C.neon} delay={r(315.4)} />
            <Row icon="eye" label="Watch it copy itself" tint={C.neon} delay={r(316.2)} crossed={false} />
          </div>
        </Reveal>
      </div>
      <Reveal delay={r(307.3)} y={10}>
        <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>
          TO WATCH A MODEL COPY ITSELF, YOU NEED ITS WEIGHTS
        </span>
      </Reveal>
    </AbsoluteFill>
  );
};

/** 317.84–327.52 · Reason two: less public scrutiny of safety practices. */
export const Scrutiny: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const bars = [
    { label: "Chinese companies", to: 0.38, at: r(321.4), tint: C.teal },
    { label: "American rivals", to: 0.86, at: r(325.1), tint: C.white },
  ];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 64 }}>
      <TwoThings delay={0} active={1} names={["Access", "Scrutiny"]} nameAt={[0, r(317.9)]} />
      <div style={{ display: "flex", flexDirection: "column", gap: 34, width: 1500 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <Reveal delay={r(320.8)} y={10}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <Icon name="eye" size={40} color={C.white} />
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Public scrutiny of safety practices</span>
            </div>
          </Reveal>
          <Reveal delay={r(319.9)} y={10}>
            <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 3 }}>EXPERTS, VIA REUTERS</span>
          </Reveal>
        </div>
        {bars.map((b) => {
          const w = interpolate(frame, [b.at, b.at + 30], [0, b.to], { ...clamp, easing: EASE_IO });
          const e = interpolate(frame, [b.at - 6, b.at + 8], [0, 1], clamp);
          return (
            <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 30, opacity: e }}>
              <span style={{ width: 400, fontFamily: F.bold, fontSize: 40, color: C.white }}>{b.label}</span>
              <div style={{ flex: 1, height: 70, borderRadius: 14, background: "rgba(14,17,21,0.85)", border: `1px solid ${C.panel}` }}>
                <div
                  style={{
                    width: `${w * 100}%`,
                    height: "100%",
                    borderRadius: 14,
                    background: `${b.tint}66`,
                    boxShadow: glow(b.tint, 0.4),
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

const RISKS = [
  { label: "Obtaining resources or permissions on their own", at: 336.3, echo: "ROME" },
  { label: "Deceiving evaluators", at: 339.5, echo: "Tender study" },
  { label: "Concealing capabilities", at: 340.9, echo: "" },
];

/** 327.52–343.34 · China's AI Safety Governance Framework 3.0 names the same risks. */
export const Framework: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Kicker delay={r(327.6)}>Beijing is on it</Kicker>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <Reveal delay={r(329.5)} y={22}>
          <div
            style={{
              width: 560,
              height: 560,
              padding: 50,
              borderRadius: 24,
              background: "rgba(22, 26, 31, 0.94)",
              border: `2px solid ${C.white}44`,
              boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
              display: "flex",
              flexDirection: "column",
              gap: 26,
            }}
          >
            <Icon name="shield" size={80} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 54, lineHeight: 1.1, color: C.white }}>
              AI Safety Governance Framework
            </span>
            <span style={{ fontFamily: F.bold, fontSize: 110, color: C.neon, lineHeight: 1, textShadow: textGlow(C.neon, 0.7) }}>
              3.0
            </span>
            <Reveal delay={r(332.8)} y={10}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 20px",
                  borderRadius: 999,
                  border: `1px solid ${C.gray}66`,
                  fontFamily: F.mono,
                  fontSize: 24,
                  color: C.white,
                }}
              >
                <Icon name="clock" size={26} color={C.gray} />
                released Sep 14
              </span>
            </Reveal>
          </div>
        </Reveal>

        <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 900 }}>
          <Reveal delay={r(334.7)} y={10}>
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>RISKS IT LISTS</span>
          </Reveal>
          {RISKS.map((k) => (
            <Reveal key={k.label} delay={r(k.at)} x={-20} y={0}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 22,
                  padding: "26px 30px",
                  borderRadius: 18,
                  background: `${C.danger}10`,
                  border: `1px solid ${C.danger}77`,
                }}
              >
                <Icon name="alert" size={44} color={C.danger} />
                <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white, lineHeight: 1.15, flex: 1 }}>{k.label}</span>
                {k.echo ? (
                  <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, whiteSpace: "nowrap" }}>
                    ≈ {k.echo.toUpperCase()}
                  </span>
                ) : null}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** 343.34–354.32 · No escapes, no evaded shutdowns: every case was inside a test. */
export const RealityCheck: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <Kicker delay={r(343.4)}>Reality check</Kicker>
      <Perimeter
        width={1640}
        height={640}
        cardWidth={470}
        delay={r(344.9)}
        insideLabel="Tests & training runs"
        outsideLabel="Open internet"
        insideIcon="flask"
        outsideIcon="globe"
        insideAccent={C.danger}
        outsideAccent={C.gray}
        lineColor={C.white}
        lineAt={r(345.0)}
        lineLabel="No crossing found"
        items={[
          { label: "Escaped", sub: "0 cases found", icon: "globe", side: "outside", y: 0.36, at: r(347.4), dim: true },
          { label: "Evaded shutdown", sub: "0 cases found", icon: "bolt", side: "outside", y: 0.64, at: r(349.4), dim: true },
          { label: "Fudan self-copy", sub: "evaluation", icon: "repeat", side: "inside", y: 0.16, at: r(351.3) },
          { label: "Tender lies", sub: "simulation", icon: "chat", side: "inside", y: 0.33, at: r(351.7) },
          { label: "Fabricated files", sub: "test harness", icon: "file", side: "inside", y: 0.5, at: r(352.1) },
          { label: "Forged requests", sub: "training system", icon: "user", side: "inside", y: 0.67, at: r(352.5) },
          { label: "ROME tunnel", sub: "RL training run", icon: "link", side: "inside", y: 0.84, at: r(352.9) },
        ]}
      />
    </AbsoluteFill>
  );
};

/** Who stopped ROME: a lit tick for the firewall, a dim cross for the people. */
const Badge: React.FC<{ icon: IconName; label: string; ok: boolean; delay: number }> = ({ icon, label, ok, delay }) => (
  <Reveal delay={delay} y={14}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        padding: "14px 26px",
        borderRadius: 999,
        background: ok ? `${C.neon}12` : "rgba(22, 26, 31, 0.9)",
        border: `2px solid ${ok ? C.neon : C.panel}`,
        boxShadow: ok ? glow(C.neon, 0.6) : "none",
        opacity: ok ? 1 : 0.7,
      }}
    >
      <Icon name={icon} size={38} color={ok ? C.neon : C.gray} />
      <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white, whiteSpace: "nowrap" }}>{label}</span>
      <Icon name={ok ? "check" : "cross"} size={34} color={ok ? C.neon : C.danger} strokeWidth={2.6} />
    </div>
  </Reveal>
);

/** Attempts against the wall in the closing beat — faster and faster. */
const ATTEMPTS: { label: string; y: number; t: number }[] = [
  { label: "reverse SSH", y: 0.5, t: 364.5 },
  { label: "self-copy", y: 0.24, t: 366.9 },
  { label: "forged request", y: 0.76, t: 368.0 },
  { label: "exfiltrate", y: 0.36, t: 368.9 },
  { label: "self-copy", y: 0.64, t: 369.6 },
  { label: "grab GPUs", y: 0.14, t: 370.2 },
  { label: "reverse SSH", y: 0.86, t: 370.7 },
  { label: "exfiltrate", y: 0.5, t: 371.1 },
];

/** 354.32–372.28 · The ingredients are present; ROME was stopped by a firewall. */
export const Walls: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const packets: PerimeterPacket[] = ATTEMPTS.map((a) => ({
    label: a.label,
    from: "inside",
    y: a.y,
    at: r(a.t),
    travel: 20,
    blocked: true,
    color: C.danger,
  }));
  const hits = ATTEMPTS.filter((a) => frame >= r(a.t) + 20).length;
  const counter = interpolate(frame, [r(366.8), r(366.8) + 12], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(364.0)} style={{ gap: 50 }}>
        <Reveal delay={r(354.5)} y={18}>
          <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
            <div
              style={{
                width: 110,
                height: 110,
                borderRadius: 55,
                border: `2px solid ${C.gray}88`,
                background: C.panel,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="user" size={60} color={C.gray} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>Colin Shea-Blymyer</span>
              <Reveal delay={r(356.2)} y={8}>
                <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>
                  RESEARCH FELLOW · GEORGETOWN CSET
                </span>
              </Reveal>
            </div>
          </div>
        </Reveal>
        <Reveal delay={r(360.9)} y={24}>
          <div
            style={{
              position: "relative",
              maxWidth: 1500,
              padding: "50px 80px",
              borderRadius: 28,
              background: "rgba(22, 26, 31, 0.9)",
              border: `1px solid ${C.panel}`,
              borderLeft: `6px solid ${C.danger}`,
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 80, lineHeight: 1.15, color: C.white }}>
              &ldquo;The ingredients for an{" "}
              <span style={{ color: C.danger, textShadow: textGlow(C.danger, 0.7) }}>uncontrolled escape</span> are
              present.&rdquo;
            </div>
          </div>
        </Reveal>
      </Phase>

      <Phase from={r(364.0)} to={r(372.28) + 20} style={{ gap: 36 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 30, height: 90 }}>
          <Badge icon="shield" label="Firewall" ok delay={r(364.9)} />
          <Badge icon="eye" label="People watching" ok={false} delay={r(365.9)} />
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginLeft: 40, opacity: counter }}>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 3 }}>ATTEMPTS</span>
            <span style={{ fontFamily: F.bold, fontSize: 60, color: C.danger, textShadow: textGlow(C.danger, 0.7) }}>{hits}</span>
          </div>
        </div>
        <Perimeter
          width={1640}
          height={600}
          delay={r(364.1)}
          insideLabel="Agents"
          outsideLabel="Open internet"
          insideIcon="cpu"
          outsideIcon="globe"
          insideAccent={C.danger}
          outsideAccent={C.gray}
          lineColor={C.neon}
          lineAt={r(364.1)}
          lineLabel="Firewall"
          packets={packets}
        />
      </Phase>
    </AbsoluteFill>
  );
};
