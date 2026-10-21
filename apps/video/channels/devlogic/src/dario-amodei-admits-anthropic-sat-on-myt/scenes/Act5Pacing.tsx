import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { FlowChain } from "../../shared/FlowChain";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { Icon, type IconName } from "../../shared/Icons";
import { LeadRace } from "../../shared/LeadRace";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { Phase } from "../../shared/Scene";
import { SocialPost } from "../../shared/SocialPost";
import { ToggleRow } from "../../shared/ToggleRow";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { Kicker } from "../../shared/Type";
import { AnthropicMark, ClaudeMark, Lit, Stamp } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Reveal: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, children, style }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return <div style={{ opacity: e, translate: `0px ${(1 - e) * 16}px`, ...style }}>{children}</div>;
};

// ── 289.97 · "this is where the story points forward … safety struggles to keep up … pacing."
export const Pacing: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(293.5)}>
        <ChapterCard index="05" title="Pacing" />
      </Phase>
      <Phase from={r(293.4)} to={r(306.83) + 10} style={{ gap: 30 }}>
        <FunctionPlot
          curves={[
            { label: "AI acceleration", color: C.neon, f: (x) => 0.15 * Math.exp(0.42 * x), delay: r(294.2) },
            { label: "safety", color: C.teal, f: (x) => 1 + 0.4 * x, delay: r(297.2) },
          ]}
          xRange={[0, 10]}
          yRange={[0, 10]}
          xLabel="time"
          yLabel="pace"
          marks={[{ x: 7.3, label: "nearing", color: C.qwen, at: r(301.8) }]}
          width={1300}
          height={560}
          delay={r(293.6)}
          drawDuration={60}
        />
        <QuoteBlock source="Dario Amodei" delay={r(303.4)} size={36} maxWidth={1500}>
          We are nearing that point and that’s what’s driving some of our thinking about{" "}
          <Lit at={r(305.4)}>‘pacing.’</Lit>
        </QuoteBlock>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 306.83 · "you get a template. The model exists. The release waits … Defenders go first, everyone else follows."
export const Template: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
        <Kicker delay={r(307.0)}>The template</Kicker>
        <Reveal at={r(307.6)}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: F.mono, fontSize: 26, letterSpacing: 4, color: C.gray, textTransform: "uppercase" }}>
            <ClaudeMark size={40} />
            Mythos · Feb → Jun
          </div>
        </Reveal>
      </div>
      <FlowChain
        nodes={[
          { label: "Model exists", sub: "inside the lab" },
          { label: "Safeguards", sub: "release waits", accent: C.teal },
          { label: "Defenders", sub: "go first", accent: C.neon },
          { label: "Everyone", sub: "follows" },
        ]}
        delays={[r(309.97), r(311.09), r(313.45), r(314.7)]}
        nodeWidth={330}
      />
    </AbsoluteFill>
  );
};

/** Height of the pin field; the shared date axis runs through its middle. */
const PIN_FIELD = 520;
const AXIS_Y = PIN_FIELD / 2;

const DatePin: React.FC<{
  x: number;
  label: string;
  sub?: React.ReactNode;
  color: string;
  at: number;
  /** Hang the pin under the axis, so two pins on one date never collide. */
  below?: boolean;
}> = ({ x, label, sub, color, at, below = false }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: 0,
        width: 0,
        height: PIN_FIELD,
        opacity: e,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: -2,
          top: below ? AXIS_Y : AXIS_Y - 120,
          width: 4,
          height: 120,
          background: color,
          boxShadow: glow(color, 0.8),
        }}
      />
      <div style={{ position: "absolute", left: -14, top: AXIS_Y - 14, width: 28, height: 28, borderRadius: "50%", background: color }} />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: below ? AXIS_Y + 130 : AXIS_Y - 230,
          translate: "-50% 0px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
          whiteSpace: "nowrap",
        }}
      >
        <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>{label}</span>
        {sub}
      </div>
    </div>
  );
};

// ── 316.17 · "the government should have the power to block model releases … decided the world was ready."
export const Veto: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const essay = interpolate(frame, [r(316.4), r(316.4) + 16], [0, 1], { ...clamp, easing: EASE });
  const apart = interpolate(frame, [r(323.4), r(323.4) + 30], [0, 1], { ...clamp, easing: EASE_IO });
  const ready = interpolate(frame, [r(326.6), r(326.6) + 14], [0, 1], { ...clamp, easing: EASE });
  const W = 1400;
  const existsX = W * 0.18;
  const launchX = existsX + (W * 0.8 - existsX) * apart;

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(322.1)} style={{ gap: 60 }}>
        <div
          style={{
            width: 1200,
            padding: "46px 56px",
            boxSizing: "border-box",
            borderRadius: 26,
            background: "rgba(26, 30, 35, 0.92)",
            border: `1.5px solid ${C.neon}55`,
            boxShadow: glow(C.neon, 0.3),
            opacity: essay,
            translate: `0px ${(1 - essay) * 24}px`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: F.mono, fontSize: 24, letterSpacing: 4, color: C.gray, textTransform: "uppercase" }}>
            <Icon name="file" size={30} color={C.gray} />
            essay · June 2026
          </div>
          <div style={{ marginTop: 20, fontFamily: F.bold, fontSize: 76, lineHeight: 1.1, color: C.white }}>
            Policy on the <span style={{ color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>AI Exponential</span>
          </div>
          <div style={{ marginTop: 22, display: "flex", alignItems: "center", gap: 16 }}>
            <AnthropicMark size={48} />
            <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
              Dario Amodei
            </span>
          </div>
        </div>
        <Reveal at={r(318.6)}>
          <ToggleRow
            label="Model release"
            sub="government can block"
            icon="globe"
            on
            flipAt={r(320.8)}
            onColor={C.neon}
            width={1200}
          />
        </Reveal>
      </Phase>

      <Phase from={r(322.0)} to={r(329.85) + 10}>
        <div style={{ position: "relative", width: W, height: PIN_FIELD }}>
          <div style={{ position: "absolute", left: 0, top: AXIS_Y - 2, width: W, height: 4, borderRadius: 2, background: `${C.gray}44` }} />
          <div
            style={{
              position: "absolute",
              left: existsX,
              width: launchX - existsX,
              top: AXIS_Y - 12,
              height: 24,
              borderRadius: 6,
              border: `2px dashed ${C.qwen}`,
              background: `repeating-linear-gradient(135deg, ${C.qwen}44 0 6px, transparent 6px 12px)`,
              opacity: apart,
            }}
          />
          <DatePin
            x={existsX}
            label="Model exists"
            color={C.neon}
            at={r(322.2)}
            sub={<span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>inside the lab</span>}
          />
          <DatePin
            x={launchX}
            label="Launch date"
            color={C.white}
            at={r(322.6)}
            below
            sub={
              <span
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  fontFamily: F.mono,
                  fontSize: 22,
                  letterSpacing: 3,
                  color: C.neon,
                  textTransform: "uppercase",
                  opacity: ready,
                }}
              >
                <Icon name="check" size={24} color={C.neon} />
                decided: world ready
              </span>
            }
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 329.85 · "For developers … the model you can call through an API today may be months behind … Four months, this time."
export const TwoClocks: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <Kicker delay={r(330.0)}>For developers</Kicker>
      <ScheduleLanes
        span={10}
        ticks={["Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]}
        lanes={[
          {
            label: "Inside the lab",
            sub: "what exists",
            accent: C.neon,
            spans: [
              { from: 0, to: 6.6, label: "Mythos", at: r(333.4) },
              { from: 6.8, to: 10, label: "next?", ghost: true, at: r(336.6) },
            ],
          },
          {
            label: "Your API",
            sub: "what you can call",
            accent: C.white,
            spans: [{ from: 4, to: 10, label: "Mythos", at: r(334.4) }],
          },
        ]}
        overlap={{ from: 0, to: 4, label: "4 months", at: r(339.43), lanes: [0, 1] }}
        width={1600}
        laneHeight={110}
        labelWidth={340}
        delay={r(330.2)}
      />
    </AbsoluteFill>
  );
};

const Field: React.FC<{ icon: IconName; label: string; value: React.ReactNode; at: number }> = ({ icon, label, value, at }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 22,
        height: 120,
        borderTop: `1px solid ${C.gray}22`,
        opacity: e,
        translate: `0px ${(1 - e) * 14}px`,
      }}
    >
      <Icon name={icon} size={40} color={C.gray} />
      <span style={{ fontFamily: F.mono, fontSize: 28, letterSpacing: 4, color: C.gray, textTransform: "uppercase" }}>{label}</span>
      <div style={{ marginLeft: "auto" }}>{value}</div>
    </div>
  );
};

// ── 341.01 · "So the useful habit is simple. When a lab announces a model, ask how long it has already had it."
export const Habit: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const card = interpolate(frame, [r(343.05), r(343.05) + 16], [0, 1], { ...clamp, easing: EASE });
  const pulse = 0.75 + 0.25 * Math.sin(Math.max(0, frame - r(345.2)) / 5);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Kicker delay={r(341.2)}>The habit</Kicker>
      <div
        style={{
          width: 1100,
          padding: "40px 56px 20px",
          boxSizing: "border-box",
          borderRadius: 28,
          background: "rgba(26, 30, 35, 0.92)",
          border: `1.5px solid ${C.neon}55`,
          boxShadow: glow(C.neon, 0.3),
          opacity: card,
          translate: `0px ${(1 - card) * 24}px`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 20 }}>
          <Icon name="sparkle" size={46} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>New model</span>
          <span
            style={{
              marginLeft: "auto",
              padding: "8px 18px",
              borderRadius: 10,
              background: C.neon,
              color: C.bg,
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 3,
              textTransform: "uppercase",
            }}
          >
            announced
          </span>
        </div>
        <Field
          icon="bell"
          label="Released"
          value={<span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>today</span>}
          at={r(343.6)}
        />
        <Field
          icon="clock"
          label="In the lab since"
          value={
            <span style={{ fontFamily: F.bold, fontSize: 92, color: C.qwen, textShadow: textGlow(C.qwen, pulse), opacity: pulse }}>
              ?
            </span>
          }
          at={r(345.2)}
        />
      </div>
    </AbsoluteFill>
  );
};

// ── 347.21 · "more to say soon … principle, or positioning … on the record … chose to spend part of it."
export const Record: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(353.0)}>
        <SocialPost
          author="Dario Amodei"
          handle="CEO, Anthropic"
          date="on X"
          initials="DA"
          lines={3}
          at={r(347.4)}
          width={1200}
          tag={
            <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
              <Icon name="bell" size={24} color={C.neon} />
              more soon · values
            </span>
          }
          tagAt={r(349.6)}
        />
      </Phase>

      <Phase from={r(352.95)} to={r(359.3)} style={{ gap: 70 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
          <Reveal at={r(353.1)}>
            <div style={{ display: "flex", alignItems: "center", gap: 20, padding: "28px 48px", borderRadius: 22, border: `2px solid ${C.neon}`, boxShadow: glow(C.neon, 0.7) }}>
              <Icon name="shield" size={60} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 72, color: C.white }}>Principle</span>
            </div>
          </Reveal>
          <Reveal at={r(354.3)}>
            <span style={{ fontFamily: F.mono, fontSize: 40, letterSpacing: 6, color: C.gray, textTransform: "uppercase" }}>or</span>
          </Reveal>
          <Reveal at={r(354.6)}>
            <div style={{ display: "flex", alignItems: "center", gap: 20, padding: "28px 48px", borderRadius: 22, border: `2px solid ${C.gray}88` }}>
              <Icon name="target" size={60} color={C.gray} />
              <span style={{ fontFamily: F.bold, fontSize: 72, color: C.white }}>Positioning</span>
            </div>
          </Reveal>
        </div>
        <Stamp at={r(357.0)} color={C.neon} size={74}>
          on the record
        </Stamp>
      </Phase>

      <Phase from={r(359.19)} to={r(363.57) + 10} style={{ gap: 60 }}>
        <LeadRace
          leader={{ label: "Anthropic", sub: "frontier lab", mark: <AnthropicMark size={54} />, at: 0.86 }}
          rivals={[
            { from: 0.5, to: 0.68 },
            { from: 0.46, to: 0.64 },
            { from: 0.41, to: 0.59 },
            { from: 0.36, to: 0.54 },
          ]}
          delay={r(359.3)}
          gapAt={r(359.6)}
          gapLabel="the lead"
          runAt={r(360.6)}
          runOver={60}
          spentLabel="spent · by choice"
          spentAt={r(361.4)}
        />
      </Phase>
    </AbsoluteFill>
  );
};
