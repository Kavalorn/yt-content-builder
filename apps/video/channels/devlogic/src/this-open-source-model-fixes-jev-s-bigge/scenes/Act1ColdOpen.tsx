import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Cascade, type CascadeNode } from "../../shared/Cascade";
import { CoverageGrid } from "../../shared/CoverageGrid";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon, type IconName } from "../../shared/Icons";
import { ModelBadge } from "../../shared/ModelBadge";
import { Panel } from "../../shared/Panel";
import { ReliabilityDiagram } from "../../shared/ReliabilityDiagram";
import { Phase } from "../../shared/Scene";
import { ScoreDuel } from "../../shared/ScoreDuel";
import { StatCard } from "../../shared/Stat";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ProbBars } from "../components/ProbBars";
import { PAD, Stage, Tag } from "../components/Stage";
import { TicketCard } from "../components/TicketCard";
import { M, TEAMS } from "../palette";
import { rel, type SceneProps } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ramp = (frame: number, at: number, dur = 12) =>
  interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });

const TEAM_ICON: Record<(typeof TEAMS)[number], IconName> = {
  billing: "dollar",
  returns: "repeat",
  shipping: "box",
  other: "chat",
};

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** A verdict line: icon in a tile, a word, and its colour. */
const Verdict: React.FC<{ icon: IconName; text: string; color: string; at: number; sub?: string }> = ({
  icon,
  text,
  color,
  at,
  sub,
}) => {
  const frame = useCurrentFrame();
  const e = ramp(frame, at, 14);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 30,
        padding: "26px 36px",
        borderRadius: 22,
        background: `${C.panel}cc`,
        border: `2px solid ${color}88`,
        boxShadow: glow(color, 0.6 * e),
        opacity: e,
        translate: `0px ${(1 - e) * 20}px`,
      }}
    >
      <div
        style={{
          width: 88,
          height: 88,
          borderRadius: 20,
          background: `${color}22`,
          border: `2px solid ${color}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name={icon} size={52} color={color} strokeWidth={2.4} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontFamily: F.bold, fontSize: 56, color: C.white }}>{text}</div>
        {sub ? <Tag color={color}>{sub}</Tag> : null}
      </div>
    </div>
  );
};

// ── 0.00 · A customer writes in ─────────────────────────────────
export const Ticket: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const q = r(7.18);
  const slide = ramp(frame, q, 16);
  const ticketW = 1080;
  const colX = 1390;
  const colW = 420;
  const boxH = 108;
  const boxGap = 30;
  const colTop = 540 - (TEAMS.length * boxH + (TEAMS.length - 1) * boxGap) / 2;
  const forkX = 100 + ticketW;
  const pulse = 0.6 + 0.4 * Math.sin((frame - q) / 5);

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 420 - slide * 320, top: 262 }}>
        <TicketCard delay={r(0.74)} issueAt={[r(2.8), r(4.4), r(5.8)]} width={ticketW} k={1.15} />
      </div>

      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {TEAMS.map((t, i) => {
          const y = colTop + i * (boxH + boxGap) + boxH / 2;
          const e = ramp(frame, q + 8 + i * 3, 14);
          return (
            <path
              key={t}
              d={`M ${forkX + 6} 540 C ${forkX + 110} 540, ${colX - 110} ${y}, ${colX} ${y}`}
              stroke={C.neon}
              strokeWidth={3}
              strokeDasharray="10 10"
              fill="none"
              opacity={e * 0.7}
            />
          );
        })}
      </svg>

      <div
        style={{
          position: "absolute",
          left: forkX - 34,
          top: 540 - 40,
          width: 80,
          height: 80,
          borderRadius: 999,
          background: C.bgDeep,
          border: `3px solid ${C.neon}`,
          boxShadow: glow(C.neon, 0.6 + pulse * 0.8),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.display,
          fontSize: 50,
          color: C.neon,
          textShadow: textGlow(C.neon, 1),
          opacity: ramp(frame, q + 6, 10),
        }}
      >
        ?
      </div>

      {TEAMS.map((t, i) => {
        const e = ramp(frame, q + 10 + i * 3, 14);
        return (
          <div
            key={t}
            style={{
              position: "absolute",
              left: colX,
              top: colTop + i * (boxH + boxGap),
              width: colW,
              height: boxH,
              borderRadius: 20,
              background: `${C.panel}dd`,
              border: `2px solid ${C.teal}`,
              display: "flex",
              alignItems: "center",
              gap: 24,
              padding: "0 28px",
              boxSizing: "border-box",
              opacity: e,
              translate: `${(1 - e) * 30}px 0px`,
            }}
          >
            <Icon name={TEAM_ICON[t]} size={46} color={C.neon} strokeWidth={1.8} />
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{cap(t)}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ── 9.08 · Fast, and honest about it ─────────────────────────────
export const Calibrated: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const split = r(15.02);
  const resolve = r(17.2);
  const appeal = r(19.5);

  return (
    <AbsoluteFill>
      <Phase from={0} to={split} style={{ padding: PAD }}>
        <div style={{ display: "flex", alignItems: "center", gap: 130 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
            <ModelBadge name="Jev" sub="classifier" accent={M.jev} orbSize={230} nameSize={64} delay={r(9.1)} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "12px 26px",
                borderRadius: 999,
                border: `2px solid ${M.jev}`,
                background: `${M.jev}14`,
                opacity: ramp(frame, r(11.0)),
                translate: `0px ${(1 - ramp(frame, r(11.0))) * 14}px`,
              }}
            >
              <Icon name="clock" size={34} color={M.jev} />
              <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>&lt; 1 s</span>
            </div>
          </div>
          <Panel delay={r(12.3)} accent={M.jev} padding={48} width={960}>
            <Tag color={C.gray} style={{ marginBottom: 30 }}>
              ticket #48213 · route to
            </Tag>
            <ProbBars
              width={860}
              accent={M.jev}
              rows={[
                { label: "Billing", p: 0.7, lit: true, at: r(12.8) },
                { label: "Returns", p: 0.19, at: r(13.0) },
                { label: "Shipping", p: 0.08, at: r(13.2) },
                { label: "Other", p: 0.03, at: r(13.4) },
              ]}
            />
          </Panel>
        </div>
      </Phase>

      <Phase from={split} to={r(21.2)} style={{ padding: PAD }}>
        <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, width: 560 }}>
            <Tag color={C.gray} size={26}>
              it says
            </Tag>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 230,
                lineHeight: 1,
                color: M.jev,
                textShadow: textGlow(M.jev, 0.8),
                opacity: ramp(frame, split + 4),
              }}
            >
              70%
            </div>
            <div style={{ height: 30 }} />
            <Tag color={C.gray} size={26} style={{ opacity: ramp(frame, resolve + 24) }}>
              it is right
            </Tag>
            <div
              style={{
                fontFamily: F.display,
                fontSize: 120,
                lineHeight: 1,
                color: C.neon,
                textShadow: textGlow(C.neon, 0.8),
                opacity: ramp(frame, resolve + 24),
              }}
            >
              70 / 100
            </div>
            <div
              style={{
                marginTop: 34,
                alignSelf: "flex-start",
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: "12px 26px",
                borderRadius: 999,
                background: C.neon,
                boxShadow: glow(C.neon, 1),
                opacity: ramp(frame, appeal),
                translate: `0px ${(1 - ramp(frame, appeal)) * 16}px`,
              }}
            >
              <Icon name="check" size={32} color={C.bg} strokeWidth={3} />
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.bg }}>calibrated</span>
            </div>
          </div>
          <CoverageGrid
            cols={10}
            rows={10}
            correct={70}
            wrong={30}
            cell={58}
            gap={11}
            delay={split + 6}
            resolveAt={resolve}
            sweep={26}
            correctLabel="right"
            wrongLabel="wrong"
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 20.98 · The catch ────────────────────────────────────────────
export const TheCatch: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <Stage>
      <Tag color={C.danger} size={30} style={{ position: "absolute", top: 150, opacity: ramp(frame, r(21.1)) }}>
        the catch
      </Tag>
      <div style={{ display: "flex", alignItems: "center", gap: 110, marginTop: 40 }}>
        <ReliabilityDiagram
          bins={[0.06, 0.14, 0.26, 0.35, 0.46, 0.54, 0.66, 0.74, 0.86, 0.93]}
          counts={[1, 3, 7, 13, 19, 20, 15, 8, 3, 1]}
          countsAt={r(24.6)}
          countsLabel="where answers land"
          size={500}
          delay={r(21.3)}
          stagger={3}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          <Verdict icon="check" text="Calibrated" sub="honest numbers" color={C.neon} at={r(23.3)} />
          <Verdict icon="cross" text="Accuracy" sub="low" color={C.danger} at={r(25.2)} />
        </div>
      </div>
    </Stage>
  );
};

// ── 27.18 · Two systems, one decision ────────────────────────────
const CASCADE = {
  input: { label: "Tickets", sub: "incoming", icon: "chat" },
  first: { label: "Jev", sub: "classifier", icon: "bolt", accent: M.jev },
  backup: { label: "Big LLM", sub: "reasoning · standby", icon: "sparkle", accent: M.big },
  output: { label: "Decision", sub: "one route", icon: "check" },
} satisfies Record<string, CascadeNode>;

/** Absolute timings shared by both scenes that draw the cascade, so the
 * dots keep flowing across the cut. */
const CASCADE_T = { in: 27.4, flow: 29.0, bill: 35.9 };

export const TwoSystems: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  return (
    <Stage>
      <Tag color={C.gray} size={26} style={{ position: "absolute", top: 150, opacity: ramp(frame, r(27.3)) }}>
        production pipelines today
      </Tag>
      <Cascade
        {...CASCADE}
        handoffLabel="fumbled"
        delay={r(CASCADE_T.in)}
        stagger={28}
        flowAt={r(CASCADE_T.flow)}
        billAt={r(CASCADE_T.bill)}
        billLabel="$ bill"
        style={{ marginTop: 60 }}
      />
    </Stage>
  );
};

// ── 38.08 · Meet Jeeves ──────────────────────────────────────────
export const MeetJeeves: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const name = r(42.02);
  const spec = r(43.4);
  return (
    <AbsoluteFill>
      <Phase from={-20} to={name} style={{ padding: PAD }}>
        <Tag color={C.gray} size={26} style={{ position: "absolute", top: 150 }}>
          production pipelines today
        </Tag>
        <Tag
          color={C.neon}
          size={26}
          style={{ position: "absolute", top: 196, opacity: ramp(frame, r(38.3)) }}
        >
          PostHog · open model
        </Tag>
        <Cascade
          {...CASCADE}
          handoffLabel="fumbled"
          delay={r(CASCADE_T.in)}
          stagger={28}
          flowAt={r(CASCADE_T.flow)}
          billAt={r(CASCADE_T.bill)}
          billLabel="$ bill"
          merged={{ label: "One model", sub: "reasons · calibrated", icon: "sparkle", accent: M.jeeves }}
          mergeAt={r(40.1)}
          style={{ marginTop: 60 }}
        />
      </Phase>

      <Phase from={name} to={r(46.9)} style={{ padding: PAD }}>
        <div style={{ display: "flex", alignItems: "center", gap: 140 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <ModelBadge name="Jeeves" sub="by PostHog · open" accent={M.jeeves} orbSize={300} nameSize={110} delay={name} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
            <StatCard value="9B" label="parameters" delay={spec} size={150} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 22,
                padding: "30px 38px",
                borderRadius: 24,
                background: `${C.panel}cc`,
                border: `2px solid ${C.neon}66`,
                opacity: ramp(frame, r(44.9), 14),
                translate: `0px ${(1 - ramp(frame, r(44.9), 14)) * 18}px`,
              }}
            >
              <Icon name="sparkle" size={48} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>think</span>
              <span style={{ fontFamily: F.bold, fontSize: 46, color: C.neon }}>→</span>
              <Icon name="target" size={48} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>decide</span>
            </div>
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

// ── 46.64 · The headline numbers ─────────────────────────────────
export const Scoreboard: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const perfect = r(53.24);
  const cells = 14;
  return (
    <Stage style={{ flexDirection: "column", gap: 70 }}>
      <ScoreDuel
        title="Jev Bench"
        sub="hardest public tier"
        width={1560}
        labelWidth={300}
        delay={r(46.8)}
        entries={[
          { label: "Jev", value: 73, display: "73%", accent: M.jev, at: r(49.3) },
          { label: "Jeeves", value: 86.5, display: "86.5%", accent: M.jeeves, at: r(51.2) },
        ]}
        gap={{ a: 0, b: 1, label: "+13.5", at: r(52.3), color: C.neon }}
        lead={1}
        leadAt={r(52.3)}
      />
      <div
        style={{
          width: 1560,
          display: "flex",
          alignItems: "center",
          gap: 50,
          padding: "30px 44px",
          borderRadius: 24,
          background: `${C.panel}bb`,
          border: `2px solid ${C.neon}88`,
          boxShadow: glow(C.neon, 0.5 * ramp(frame, perfect)),
          opacity: ramp(frame, perfect, 14),
          translate: `0px ${(1 - ramp(frame, perfect, 14)) * 20}px`,
          boxSizing: "border-box",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 8, width: 420 }}>
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Unseen rule structures</div>
          <Tag color={C.gray}>held out of training</Tag>
        </div>
        <div style={{ display: "flex", gap: 10, flex: 1 }}>
          {Array.from({ length: cells }, (_, i) => {
            const e = ramp(frame, perfect + 10 + i * 2, 8);
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: 64,
                  borderRadius: 10,
                  background: e > 0.5 ? C.neon : C.panel,
                  boxShadow: e > 0.5 ? glow(C.neon, 0.5) : "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {e > 0.5 ? <Icon name="check" size={30} color={C.bg} strokeWidth={3} /> : null}
              </div>
            );
          })}
        </div>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 96,
            color: C.neon,
            textShadow: textGlow(C.neon, 1),
            opacity: ramp(frame, perfect + 10 + cells * 2, 10),
          }}
        >
          100%
        </div>
      </div>
    </Stage>
  );
};

// ── 57.66 · All open — and one loss ──────────────────────────────
export const OneLoss: React.FC<SceneProps> = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const loss = r(60.5);
  const when = r(63.9);
  const artifacts: { icon: IconName; title: string; at: number }[] = [
    { icon: "layers", title: "Weights", at: r(57.8) },
    { icon: "file", title: "Training code", at: r(58.5) },
    { icon: "database", title: "Data", at: r(59.3) },
  ];
  const bars = [
    { label: "Jev", w: 0.9, color: M.jev },
    { label: "Jeeves", w: 0.79, color: M.jeeves },
  ];
  const grow = ramp(frame, r(61.6), 24);
  const lead = ramp(frame, r(62.8), 12);
  const whenP = ramp(frame, when, 14);

  return (
    <AbsoluteFill>
      <Phase from={0} to={loss} style={{ padding: PAD }}>
        <div style={{ display: "flex", gap: 44 }}>
          {artifacts.map((a) => (
            <FeatureCard key={a.title} icon={<Icon name={a.icon} size={56} color={C.neon} />} title={a.title} value="open" sub="released" delay={a.at} width={480} />
          ))}
        </div>
      </Phase>

      <Phase from={loss} to={r(67.7)} style={{ padding: PAD }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 56, width: 1500 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: ramp(frame, loss + 4) }}>
            <Tag color={C.gray} size={28}>
              category
            </Tag>
            <div
              style={{
                width: 460,
                height: 70,
                borderRadius: 12,
                background: `repeating-linear-gradient(135deg, ${C.gray}55 0 12px, ${C.gray}22 12px 24px)`,
                border: `2px solid ${whenP > 0 ? C.neon : C.gray}`,
                boxShadow: glow(C.neon, whenP),
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon name="lock" size={40} color={whenP > 0.5 ? C.neon : C.gray} />
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 14,
                opacity: whenP,
                translate: `${(1 - whenP) * -20}px 0px`,
              }}
            >
              <Icon name="target" size={40} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>
                your deciding factor
              </span>
            </div>
          </div>
          {bars.map((b, i) => {
            const e = ramp(frame, loss + 8 + i * 6, 12);
            const isJev = i === 0;
            return (
              <div key={b.label} style={{ display: "flex", alignItems: "center", opacity: e * (isJev ? 1 : 1 - lead * 0.35) }}>
                <div
                  style={{
                    width: 280,
                    fontFamily: F.bold,
                    fontSize: 48,
                    color: b.color,
                    textShadow: isJev ? textGlow(b.color, lead) : "none",
                  }}
                >
                  {b.label}
                </div>
                <div style={{ position: "relative", flex: 1, height: 84, borderRadius: 12, background: `${C.panel}99` }}>
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: `${b.w * 100}%`,
                      borderRadius: 12,
                      background: `linear-gradient(90deg, ${b.color}55, ${b.color})`,
                      boxShadow: isJev ? glow(b.color, lead) : "none",
                      transformOrigin: "left center",
                      scale: `${grow} 1`,
                    }}
                  />
                </div>
                <div style={{ width: 130, paddingLeft: 30, fontFamily: F.display, fontSize: 60, color: C.gray, opacity: grow }}>
                  ?
                </div>
              </div>
            );
          })}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
