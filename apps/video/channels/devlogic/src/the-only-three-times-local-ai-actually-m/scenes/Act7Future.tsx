import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon, type IconName } from "../../shared/Icons";
import { Keystrokes } from "../../shared/Keystrokes";
import { PhoneFrame } from "../../shared/PhoneFrame";
import { Reveal } from "../../shared/Reveal";
import { RouteSplit } from "../../shared/RouteSplit";
import { Phase } from "../../shared/Scene";
import { StepLadder } from "../../shared/StepLadder";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Side: React.FC<{ icon: IconName; label: string; color: string }> = ({ icon, label, color }) => (
  <div
    style={{
      width: 560,
      height: 460,
      borderRadius: 30,
      background: `${C.panel}bb`,
      border: `2px solid ${color}88`,
      boxShadow: glow(color, 0.6),
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 30,
    }}
  >
    <Icon name={icon} size={150} color={color} />
    <span style={{ fontFamily: F.display, fontSize: 80, color: C.white, letterSpacing: 2 }}>{label}</span>
  </div>
);

/**
 * The question everyone in this niche is waiting on, acted out: the cloud
 * fading away as local takes over — and then, on "might never arrive",
 * coming straight back.
 */
export const Endgame: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);
  const fadeOut = interpolate(frame, [at(480.0), at(485.5)], [0, 1], { ...clamp, easing: EASE });
  const back = interpolate(frame, [at(487.9), at(488.7)], [0, 1], { ...clamp, easing: EASE });
  const gone = fadeOut * (1 - back);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(478.6)}>The endgame?</Kicker>
      <div style={{ height: 60 }} />
      <div style={{ display: "flex", gap: 120, alignItems: "center" }}>
        <Reveal delay={at(478.8)} y={30}>
          <Side icon="cpu" label="Local" color={C.neon} />
        </Reveal>
        <Reveal delay={at(479.2)} y={30}>
          <div style={{ opacity: 1 - gone * 0.88 }}>
            <Side icon="cloud" label="Frontier" color={C.white} />
          </div>
        </Reveal>
      </div>
      <div style={{ height: 50 }} />
      <Reveal delay={at(489.0)}>
        <div style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>
          Neither one goes away
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The trend, then where it lands. Two falling curves for cheaper and more
 * efficient silicon; then a phone whose model clears the bar set by today's
 * best cloud model.
 */
export const PocketFrontier: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);
  const rise = interpolate(frame, [at(500.6), at(508.0)], [0.15, 0.86], { ...clamp, easing: EASE });
  const bar = 0.7;
  const H = 520;

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(500.24)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <Kicker delay={at(494.1)}>Silicon over time</Kicker>
          <FunctionPlot
            width={1400}
            height={560}
            xRange={[0, 6]}
            yRange={[0, 1.1]}
            xLabel="years"
            delay={at(494.3)}
            drawDuration={80}
            curves={[
              { label: "cost per unit of compute", color: C.qwen, f: (x) => Math.exp(-0.45 * x) },
              { label: "energy per token", color: C.teal, f: (x) => 0.9 * Math.exp(-0.35 * x), delay: 20 },
            ]}
          />
        </div>
      </Phase>

      <Phase from={at(500.24)} to={at(511.36) + 20}>
        <div style={{ display: "flex", alignItems: "center", gap: 140 }}>
          <PhoneFrame width={340} delay={at(500.4)} lit={0.4 + rise * 0.6}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
              <Icon name="cpu" size={28} color={C.neon} />
              <span style={{ fontFamily: F.mono, fontSize: 18, color: C.neon }}>on-device</span>
            </div>
            {[0.9, 0.7, 0.82, 0.55, 0.75].map((w, i) => (
              <Reveal key={i} delay={at(501.2) + i * 8} y={10}>
                <div
                  style={{
                    height: 18,
                    width: `${w * 100}%`,
                    borderRadius: 9,
                    background: i === 0 ? `${C.white}55` : `${C.neon}3a`,
                    alignSelf: i === 0 ? "flex-end" : "flex-start",
                  }}
                />
              </Reveal>
            ))}
          </PhoneFrame>

          <div style={{ position: "relative", width: 640, height: H }}>
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: H * bar,
                borderTop: `3px dashed ${C.white}`,
                opacity: interpolate(frame, [at(507.1), at(507.7)], [0, 1], clamp),
              }}
            >
              <span
                style={{
                  position: "absolute",
                  right: 0,
                  top: -50,
                  fontFamily: F.bold,
                  fontSize: 32,
                  color: C.white,
                  whiteSpace: "nowrap",
                }}
              >
                best frontier model, today
              </span>
            </div>
            <div
              style={{
                position: "absolute",
                left: 120,
                bottom: 0,
                width: 220,
                height: H * rise,
                borderRadius: "16px 16px 0 0",
                background: `linear-gradient(0deg, ${C.teal}, ${C.neon})`,
                boxShadow: glow(C.neon, 0.8),
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 120,
                width: 220,
                bottom: -60,
                textAlign: "center",
                fontFamily: F.mono,
                fontSize: 26,
                color: C.neon,
              }}
            >
              phone model
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const TASKS = [
  { label: "Writing help", d: 517.2 },
  { label: "Summaries", d: 518.4 },
  { label: "Data analysis", d: 519.6 },
];

/**
 * The tower is struck rather than removed — it was real, it is just no longer
 * the requirement. The everyday tasks drop onto the phone and then fade back
 * into it: they are happening, you just stop noticing.
 */
export const NoTower: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);
  const vanish = interpolate(frame, [at(521.4), at(523.0)], [1, 0.32], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 160 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {[0, 1, 2].map((i) => (
            <GpuBoard
              key={i}
              width={560}
              mem={12}
              accent={C.qwen}
              delay={at(511.5) + i * 5}
              struck
              struckAt={at(513.4) + i * 4}
            />
          ))}
        </div>
        <PhoneFrame width={380} delay={at(516.2)}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6 }}>
            <Icon name="cpu" size={28} color={C.neon} />
            <span style={{ fontFamily: F.mono, fontSize: 18, color: C.neon }}>on-device</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 30, opacity: vanish }}>
            {TASKS.map((t) => (
              <Reveal key={t.label} delay={at(t.d)} y={-30}>
                <div
                  style={{
                    padding: "18px 20px",
                    borderRadius: 14,
                    background: `${C.neon}1c`,
                    border: `1.5px solid ${C.neon}88`,
                    fontFamily: F.bold,
                    fontSize: 28,
                    color: C.white,
                  }}
                >
                  {t.label}
                </div>
              </Reveal>
            ))}
          </div>
        </PhoneFrame>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The ladder again, and this time the phone gets a rung above today's
 * frontier — which is exactly when the frontier steps up three more.
 */
export const GoalpostMoves: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(524.1)}>The goalpost moves again</Kicker>
      <div style={{ height: 50 }} />
      <div style={{ position: "relative" }}>
        <StepLadder
          width={1600}
          height={600}
          openTop
          accent={C.white}
          delays={[at(524.3), at(525.6), at(537.0), at(538.8), at(540.6)]}
          steps={[
            { label: "Today's frontier", sub: "cloud", accent: C.gray },
            { label: "Your phone", sub: "soon", accent: C.neon },
            { label: "Scientific research", sub: "frontier, next" },
            { label: "Complex reasoning", sub: "frontier, next" },
            { label: "Live simulation", sub: "entire systems" },
          ]}
        />
        <Reveal delay={at(530.4)} style={{ position: "absolute", left: 0, top: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "16px 30px",
              borderRadius: 999,
              border: `1.5px solid ${C.white}88`,
              background: `${C.bg}ee`,
            }}
          >
            <Icon name="server" size={40} color={C.white} />
            <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>Data centers</span>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Two tiers, both permanent. First the local one at its most invisible — a
 * typo fixing itself — then every request routed: most of it stays on the
 * device, the heavy part goes up.
 */
export const BothTiers: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);
  const fix = interpolate(frame, [at(546.6), at(547.2)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(549.94)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 50 }}>
          <Kicker delay={at(543.8)}>Local AI, soon</Kicker>
          <Reveal delay={at(544.0)} y={20}>
            <div
              style={{
                padding: "50px 70px",
                borderRadius: 24,
                background: `${C.panel}cc`,
                border: `1px solid ${C.panel}`,
                fontFamily: F.regular,
                fontSize: 64,
                color: C.white,
              }}
            >
              The report is{" "}
              <span style={{ position: "relative", display: "inline-block" }}>
                <span style={{ opacity: 1 - fix }}>definately</span>
                <span style={{ position: "absolute", left: 0, top: 0, opacity: fix, color: C.white }}>definitely</span>
                <svg
                  width="100%"
                  height={16}
                  viewBox="0 0 300 16"
                  preserveAspectRatio="none"
                  style={{ position: "absolute", left: 0, bottom: -10, opacity: 1 - fix }}
                >
                  <path
                    d="M0 8 Q 12.5 0 25 8 T 50 8 T 75 8 T 100 8 T 125 8 T 150 8 T 175 8 T 200 8 T 225 8 T 250 8 T 275 8 T 300 8"
                    fill="none"
                    stroke={C.danger}
                    strokeWidth={3}
                  />
                </svg>
              </span>{" "}
              ready.
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(549.94)} to={at(564.48) + 20}>
        <RouteSplit
          width={1640}
          height={620}
          delay={at(550.2)}
          source={{ label: "Your requests", sub: "every day" }}
          branches={[
            {
              label: "Local",
              sub: "on your device",
              items: ["privacy", "speed", "everyday tasks"],
              accent: C.neon,
              share: 0.8,
              shareLabel: "most of it",
            },
            {
              label: "Cloud",
              sub: "data centers",
              items: ["hard reasoning", "research"],
              accent: C.white,
              share: 0.2,
              shareLabel: "the heavy lifting",
            },
          ]}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The question to the comments, as the comment being written. */
export const YourRig: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={at(564.6)}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Icon name="chat" size={54} color={C.neon} />
          <span style={{ fontFamily: F.display, fontSize: 72, color: C.white, textShadow: textGlow(C.neon, 0.4) }}>
            Your setup?
          </span>
        </div>
      </Reveal>
      <div style={{ height: 60 }} />
      <Keystrokes
        text="2× RTX 3090, thinking about a 5090 next…"
        mode="keys"
        typeAt={at(565.6)}
        every={3}
        label="Add a comment"
        placeholder="Add a comment…"
        counter={null}
        width={1300}
        delay={at(565.0)}
      />
    </AbsoluteFill>
  );
};
