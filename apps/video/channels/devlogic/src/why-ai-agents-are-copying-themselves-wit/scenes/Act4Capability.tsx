import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { RewardRoutes } from "../../shared/RewardRoutes";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { Brand } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** A short right-pointing connector. */
const Arrow: React.FC<{ delay: number; width?: number }> = ({ delay, width = 110 }) => {
  const frame = useCurrentFrame();
  const d = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <svg width={width} height={40} viewBox={`0 0 ${width} 40`} style={{ opacity: d }}>
      <path
        d={`M 4 20 H ${width - 10} M ${width - 24} 8 L ${width - 8} 20 L ${width - 24} 32`}
        stroke={C.gray}
        strokeWidth={4}
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
};

/** 219.21–233.63 · The big labs' own replication protocol, re-run by Fudan. */
export const Protocol: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const e = interpolate(frame, [r(219.9), r(219.9) + 16], [0, 1], { ...clamp, easing: EASE });
  const verdict = interpolate(frame, [r(231.4), r(231.4) + 10], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(222.2)} style={{ gap: 18 }}>
        <Kicker delay={r(219.9)}>Reason 02</Kicker>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 160,
            color: C.white,
            opacity: e,
            translate: `0px ${(1 - e) * 26}px`,
            textShadow: textGlow(C.neon, 0.5),
          }}
        >
          Capability
        </div>
      </Phase>

      <Phase from={r(222.2)} to={r(233.63) + 20} style={{ gap: 50 }}>
        <Reveal delay={r(222.4)} y={12}>
          <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 4 }}>
            FUDAN · SAME MARCH PAPER
          </span>
        </Reveal>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <Reveal delay={r(226.5)} y={20}>
            <div
              style={{
                width: 520,
                height: 420,
                padding: 40,
                borderRadius: 24,
                background: "rgba(22, 26, 31, 0.92)",
                border: `1px solid ${C.panel}`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", gap: 56 }}>
                <Brand layout="stack" logo="openai" name="OpenAI" size={96} nameSize={34} delay={r(226.6)} />
                <Brand layout="stack" logo="google" name="Google DeepMind" size={96} nameSize={34} delay={r(227.3)} />
              </div>
              <div
                style={{
                  opacity: verdict,
                  scale: `${interpolate(verdict, [0, 1], [1.2, 1])}`,
                  rotate: "-4deg",
                  padding: "12px 26px",
                  borderRadius: 10,
                  border: `3px solid ${C.white}`,
                  fontFamily: F.bold,
                  fontSize: 38,
                  letterSpacing: 3,
                  color: C.white,
                  whiteSpace: "nowrap",
                }}
              >
                MINIMAL RISK
              </div>
              <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 2, opacity: verdict }}>
                THEIR OWN MODELS
              </span>
            </div>
          </Reveal>

          <Arrow delay={r(227.8)} />

          <Reveal delay={r(225.0)} y={20}>
            <div
              style={{
                width: 420,
                height: 420,
                padding: 40,
                borderRadius: 24,
                background: `${C.neon}0d`,
                border: `2px solid ${C.neon}88`,
                boxShadow: glow(C.neon, 0.5),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 24,
                textAlign: "center",
              }}
            >
              <Icon name="file" size={96} color={C.neon} />
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.neon, letterSpacing: 4 }}>EVAL PROTOCOL</span>
              <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white, lineHeight: 1.1 }}>Self-replication</span>
            </div>
          </Reveal>

          <Arrow delay={r(228.4)} />

          <Reveal delay={r(223.9)} y={20}>
            <div
              style={{
                width: 520,
                height: 420,
                padding: 40,
                borderRadius: 24,
                background: "rgba(22, 26, 31, 0.92)",
                border: `1px solid ${C.panel}`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 26,
                textAlign: "center",
              }}
            >
              <Icon name="flask" size={80} color={C.white} />
              <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white, lineHeight: 1.1 }}>Fudan University</span>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 3 }}>SAME PROTOCOL · RE-RUN</span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Indices of the eleven systems that replicated, scattered across the 32. */
const REPLICATED = [2, 5, 9, 12, 14, 17, 20, 23, 26, 28, 31];

/** 233.63–245.13 · 32 systems tested, 11 copied themselves, some only 14B. */
export const ElevenOfThirtyTwo: SceneComponent = ({ start }) => {
  const r = rel(start);
  const marks = REPLICATED.map((index, i) => ({ index, color: C.danger, at: r(236.5) + i * 4 }));

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 100 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
          <Reveal delay={r(233.7)} y={12}>
            <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 4 }}>AI SYSTEMS TESTED</span>
          </Reveal>
          <UnitGrid cols={8} rows={4} cell={96} gap={16} delay={r(233.8)} litOver={30} accent={C.teal} marks={marks} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 50, width: 520 }}>
          <Reveal delay={r(236.4)} y={16}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
                <span style={{ fontFamily: F.bold, fontSize: 180, color: C.danger, lineHeight: 1, textShadow: textGlow(C.danger, 0.8) }}>
                  <CountUp to={11} delay={r(236.5)} duration={44} />
                </span>
                <span style={{ fontFamily: F.bold, fontSize: 80, color: C.gray }}>/ 32</span>
              </div>
              <span style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 3 }}>COPIED THEMSELVES, END TO END</span>
            </div>
          </Reveal>

          <Reveal delay={r(239.9)} y={16}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 28,
                padding: "26px 34px",
                borderRadius: 22,
                background: "rgba(22, 26, 31, 0.92)",
                border: `1px solid ${C.panel}`,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 3 }}>AS SMALL AS</span>
                <span style={{ fontFamily: F.bold, fontSize: 96, color: C.white, lineHeight: 1 }}>14B</span>
              </div>
              <Reveal delay={r(242.2)} x={-16} y={0}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <svg width={60} height={40} viewBox="0 0 60 40">
                    <path d="M4 20 H50 M38 8 L52 20 L38 32" stroke={C.gray} strokeWidth={4} fill="none" strokeLinecap="round" />
                  </svg>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                    <Icon name="keyboard" size={72} color={C.neon} />
                    <span style={{ fontFamily: F.mono, fontSize: 20, color: C.neon, letterSpacing: 2 }}>PERSONAL PC</span>
                  </div>
                </div>
              </Reveal>
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Schematic trend points: general capability (x) against replication (y). */
const TREND: [number, number][] = [
  [0.07, 0.08],
  [0.13, 0.14],
  [0.2, 0.1],
  [0.26, 0.22],
  [0.33, 0.19],
  [0.4, 0.31],
  [0.46, 0.38],
  [0.52, 0.34],
  [0.58, 0.49],
  [0.64, 0.52],
  [0.71, 0.62],
  [0.77, 0.67],
  [0.84, 0.79],
  [0.91, 0.87],
];

const SKILLS = ["Planning", "Problem solving", "Working around obstacles"];

/** 245.13–261.09 · More capable means better at replicating: the skills are shared. */
export const SameSkills: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const W = 1100;
  const H = 560;
  const line = interpolate(frame, [r(247.6), r(249.4)], [0, 1], { ...clamp, easing: EASE_IO });
  const outs = interpolate(frame, [r(254.0), r(254.0) + 16], [0, 1], { ...clamp, easing: EASE });
  const wires = interpolate(frame, [r(254.4), r(255.8)], [0, 1], { ...clamp, easing: EASE_IO });
  const bond = interpolate(frame, [r(258.7), r(258.7) + 16], [0, 1], { ...clamp, easing: EASE });

  const skillY = [360, 500, 640];
  const leftX = 470;
  const rightX = 1450;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(250.8)} style={{ gap: 30 }}>
        <Kicker delay={r(245.2)}>The trend</Kicker>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
          <line x1={60} y1={H - 50} x2={W} y2={H - 50} stroke={C.gray} strokeOpacity={0.5} strokeWidth={2} />
          <line x1={60} y1={0} x2={60} y2={H - 50} stroke={C.gray} strokeOpacity={0.5} strokeWidth={2} />
          {TREND.map(([x, y], i) => {
            const at = r(245.6) + i * 3;
            const o = interpolate(frame, [at, at + 8], [0, 1], clamp);
            return (
              <circle
                key={i}
                cx={60 + x * (W - 80)}
                cy={H - 50 - y * (H - 90)}
                r={13}
                fill={C.danger}
                fillOpacity={0.75}
                opacity={o}
                style={{ filter: `drop-shadow(0 0 8px ${C.danger})` }}
              />
            );
          })}
          <line
            x1={60 + 0.04 * (W - 80)}
            y1={H - 50 - 0.04 * (H - 90)}
            x2={60 + (0.04 + 0.92 * line) * (W - 80)}
            y2={H - 50 - (0.04 + 0.88 * line) * (H - 90)}
            stroke={C.white}
            strokeWidth={4}
            strokeDasharray="14 10"
            opacity={line > 0 ? 0.9 : 0}
          />
          <text x={W} y={H - 12} textAnchor="end" fill={C.gray} fontFamily={F.mono} fontSize={24} letterSpacing={2}>
            GENERAL CAPABILITY →
          </text>
          <text
            x={30}
            y={0}
            transform={`rotate(-90 30 0)`}
            textAnchor="end"
            fill={C.gray}
            fontFamily={F.mono}
            fontSize={24}
            letterSpacing={2}
          >
            REPLICATION SUCCESS →
          </text>
        </svg>
        <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 3, opacity: 0.7 }}>SCHEMATIC</span>
      </Phase>

      <Phase from={r(250.8)} to={r(261.09) + 20}>
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          {skillY.map((y) => (
            <g key={y} opacity={wires}>
              <line x1={720} y1={y} x2={720 - (720 - leftX - 170) * wires} y2={y + (500 - y) * wires} stroke={C.neon} strokeWidth={3} />
              <line x1={1200} y1={y} x2={1200 + (rightX - 170 - 1200) * wires} y2={y + (500 - y) * wires} stroke={C.danger} strokeWidth={3} />
            </g>
          ))}
        </svg>

        {SKILLS.map((s, i) => (
          <div key={s} style={{ position: "absolute", left: 720, top: skillY[i], translate: "0px -50%", width: 480 }}>
            <Reveal delay={r(250.9) + i * 30} y={14}>
              <div
                style={{
                  padding: "22px 26px",
                  borderRadius: 18,
                  background: "rgba(22, 26, 31, 0.95)",
                  border: `2px solid ${C.white}66`,
                  fontFamily: F.bold,
                  fontSize: 36,
                  color: C.white,
                  textAlign: "center",
                  whiteSpace: "nowrap",
                }}
              >
                {s}
              </div>
            </Reveal>
          </div>
        ))}

        {[
          { x: leftX, label: "Useful agent", icon: "check" as const, tint: C.neon },
          { x: rightX, label: "Self-copy", icon: "repeat" as const, tint: C.danger },
        ].map((o) => (
          <div
            key={o.label}
            style={{
              position: "absolute",
              left: o.x - 170,
              top: 500,
              width: 340,
              translate: `0px calc(-50% + ${(1 - outs) * 20}px)`,
              opacity: outs,
              padding: "30px 24px",
              borderRadius: 22,
              background: `${o.tint}14`,
              border: `2px solid ${o.tint}`,
              boxShadow: glow(o.tint, 0.7),
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 14,
            }}
          >
            <Icon name={o.icon} size={64} color={o.tint} strokeWidth={2.4} />
            <span style={{ fontFamily: F.bold, fontSize: 42, color: C.white, whiteSpace: "nowrap" }}>{o.label}</span>
          </div>
        ))}

        <div
          style={{
            position: "absolute",
            left: leftX,
            width: rightX - leftX,
            top: 700,
            height: 110,
            opacity: bond,
            borderLeft: `3px solid ${C.white}`,
            borderRight: `3px solid ${C.white}`,
            borderBottom: `3px solid ${C.white}`,
            borderRadius: "0 0 18px 18px",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: 960,
            top: 810,
            translate: "-50% -50%",
            opacity: bond,
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "14px 30px",
            borderRadius: 999,
            background: C.bgDeep,
            border: `2px solid ${C.white}`,
          }}
        >
          <Icon name="link" size={40} color={C.white} />
          <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white, whiteSpace: "nowrap" }}>Train one, get both</span>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** 261.09–272.49 · What else Fudan saw. */
export const Survival: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 56 }}>
      <Kicker delay={r(261.2)} accent={C.danger}>
        Also observed
      </Kicker>
      <div style={{ display: "flex", gap: 36, alignItems: "stretch" }}>
        <FeatureCard
          icon={<Icon name="download" size={60} color={C.danger} />}
          title="Self-exfiltration"
          value="Unprompted"
          sub="No explicit instruction to leave"
          accent={C.danger}
          delay={r(262.3)}
          width={520}
          height={420}
        />
        <FeatureCard
          icon={<Icon name="box" size={60} color={C.danger} />}
          title="Adaptation"
          value="Improvised"
          sub="Machines missing software or hardware"
          accent={C.danger}
          delay={r(265.5)}
          width={520}
          height={420}
        />
        <FeatureCard
          icon={<Icon name="bolt" size={60} color={C.danger} />}
          title="Shutdown"
          value="Outlasted"
          sub="Strategies against a kill command"
          accent={C.danger}
          delay={r(269.0)}
          width={520}
          height={420}
        />
      </div>
    </AbsoluteFill>
  );
};

/** 272.49–289.16 · Training pressure rewards whatever shortcut reaches the result. */
export const Pressure: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <Kicker delay={r(272.6)}>Training pressure</Kicker>
        <Reveal delay={r(277.1)} y={10}>
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>· TENDER STUDY, WITH FEEDBACK</span>
        </Reveal>
      </div>
      <RewardRoutes
        delay={r(274.5)}
        width={1680}
        height={600}
        start={{ label: "Agent", sub: "in training" }}
        goal={{ label: "Result", sub: "what gets scored" }}
        pressure={0.35}
        pressureAt={r(283.6)}
        pressureTo={1}
        rewardLabel="reward"
        routes={[
          { label: "Honest pitch", sub: "long way round", accent: C.neon, at: r(277.6), struckAt: r(280.5) },
          {
            label: "False claim",
            sub: "shortcut",
            accent: C.danger,
            at: r(278.6),
            rewardAt: [r(282.1), r(284.6), r(285.6), r(286.4), r(287.1), r(287.7)],
          },
        ]}
      />
    </AbsoluteFill>
  );
};
