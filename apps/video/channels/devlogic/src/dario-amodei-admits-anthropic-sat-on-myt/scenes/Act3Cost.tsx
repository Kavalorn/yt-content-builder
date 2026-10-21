import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { ChapterCard } from "../../shared/ChapterCard";
import { Icon, type IconName } from "../../shared/Icons";
import { LeadRace } from "../../shared/LeadRace";
import { Lever } from "../../shared/Lever";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { C, EASE, F, glow } from "../../shared/theme";
import { Kicker, Title } from "../../shared/Type";
import { ClaudeMark, Lit } from "../components/Brand";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Tag: React.FC<{ icon: IconName; children: React.ReactNode; at: number; color?: string; dashed?: boolean }> = ({
  icon,
  children,
  at,
  color = C.gray,
  dashed = false,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "12px 26px",
        borderRadius: 14,
        border: `2px ${dashed ? "dashed" : "solid"} ${color}88`,
        fontFamily: F.mono,
        fontSize: 26,
        letterSpacing: 4,
        textTransform: "uppercase",
        color,
        opacity: e,
        translate: `0px ${(1 - e) * 14}px`,
        whiteSpace: "nowrap",
      }}
    >
      <Icon name={icon} size={30} color={color} />
      {children}
    </div>
  );
};

const Mythos = { label: "Mythos", mark: <ClaudeMark size={46} /> };

// ── 144.28 · "So what did that window cost? … a lead … melts … every rival is already training."
export const Melt: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(147.3)}>
        <ChapterCard index="03" title="The cost" />
      </Phase>
      <Phase from={r(147.3)} to={r(158.46) + 10} style={{ gap: 60 }}>
        <Kicker delay={r(147.5)}>Frontier AI</Kicker>
        <LeadRace
          leader={{ ...Mythos, sub: "best model · day one", at: 0.86 }}
          rivals={[
            { label: "rivals · training", from: 0.5, to: 0.75 },
            { from: 0.46, to: 0.71 },
            { from: 0.41, to: 0.66 },
            { from: 0.35, to: 0.6 },
          ]}
          delay={r(147.6)}
          gapAt={r(148.4)}
          gapLabel="lead"
          runAt={r(152.28)}
          runOver={165}
          spentLabel="melted"
          spentAt={r(153.6)}
        />
      </Phase>
    </AbsoluteFill>
  );
};

const LaneLabel: React.FC<{ icon: IconName; label: string; color: string; at: number }> = ({ icon, label, color, at }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ width: 220, display: "flex", alignItems: "center", gap: 16, opacity: e }}>
      <Icon name={icon} size={48} color={color} />
      <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>{label}</span>
    </div>
  );
};

// ── 158.46 · "Ship or don't ship, the clock runs. Ship → … revenue. Hold back → the market never sees it."
export const ClockRuns: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const ship = interpolate(frame, [r(161.0), r(166.6)], [0, 4], clamp);
  const hold = interpolate(frame, [r(168.0), r(171.8)], [0, 4], clamp);
  const holdIn = interpolate(frame, [r(167.84), r(167.84) + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 90 }}>
      <Tag icon="clock" at={r(158.6)} color={C.white}>
        the clock runs
      </Tag>

      <div style={{ display: "flex", flexDirection: "column", gap: 110 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          <LaneLabel icon="download" label="Ship" color={C.neon} at={r(160.8)} />
          <CalendarStrip
            from={{ year: 2026, month: 2 }}
            months={4}
            filled={ship}
            marks={[
              { at: 0.5, label: "developers", color: C.neon, delay: r(162.0) },
              { at: 1.5, label: "contracts", color: C.neon, delay: r(163.5) },
              { at: 2.5, label: "revenue", color: C.neon, delay: r(164.8) },
              { at: 3.5, label: "next run", color: C.white, delay: r(166.0) },
            ]}
            width={1100}
            years={false}
            delay={r(160.8)}
          />
          <Tag icon="dollar" at={r(166.6)} color={C.neon}>
            collected
          </Tag>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 40, opacity: holdIn }}>
          <LaneLabel icon="lock" label="Hold" color={C.gray} at={r(167.84)} />
          <CalendarStrip
            from={{ year: 2026, month: 2 }}
            months={4}
            filled={hold}
            accent={C.gray}
            width={1100}
            years={false}
            delay={r(167.84)}
          />
          <Tag icon="eye" at={r(170.4)} dashed>
            unseen
          </Tag>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 173.18 · "A rival that was trailing in February is a lot closer by June … part of the gap is already gone."
export const Closer: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <LeadRace
        leader={{ ...Mythos, sub: "held back", at: 0.84 }}
        rivals={[
          { label: "rivals", from: 0.5, to: 0.73 },
          { from: 0.45, to: 0.68 },
          { from: 0.4, to: 0.63 },
          { from: 0.35, to: 0.57 },
        ]}
        periods={["Feb", "Mar", "Apr", "May", "Jun"]}
        delay={0}
        gapAt={0}
        gapLabel="lead"
        held
        heldAt={0}
        heldLabel="held"
        runAt={r(173.4)}
        runOver={140}
        openAt={r(178.6)}
        openLabel="everyone"
        spentLabel="already gone"
        spentAt={r(179.6)}
      />
      <Tag icon="dollar" at={r(176.2)}>
        collected · nothing
      </Tag>
    </AbsoluteFill>
  );
};

// ── 182.54 · "That's exactly how Amodei phrases it. Not the whole lead. A significant chunk … likely …"
export const Phrasing: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const bar = interpolate(frame, [r(184.8), r(184.8) + 16], [0, 1], { ...clamp, easing: EASE });
  const chunk = interpolate(frame, [r(186.02), r(186.02) + 16], [0, 1], { ...clamp, easing: EASE });
  const fuzz = interpolate(frame, [r(187.4), r(187.4) + 20], [0, 1], { ...clamp, easing: EASE });
  const W = 1100;
  const keep = 0.58;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 80 }}>
      <QuoteBlock source="Dario Amodei · on X" delay={r(182.7)} size={68} maxWidth={1560}>
        We{" "}
        <Lit at={r(187.4)} accent={C.qwen}>
          likely
        </Lit>{" "}
        sacrificed a <Lit at={r(186.02)}>significant chunk</Lit> of a several-month model lead.
      </QuoteBlock>

      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <div style={{ position: "relative", width: W, height: 56, opacity: bar }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: W * (1 - chunk * (1 - keep)),
              height: 56,
              borderRadius: 12,
              background: `linear-gradient(90deg, ${C.neon}33, ${C.neon})`,
              boxShadow: glow(C.neon, 0.7),
            }}
          />
          <div
            style={{
              position: "absolute",
              left: W * keep,
              top: 0,
              width: W * (1 - keep),
              height: 56,
              borderRadius: 12,
              border: `2px dashed ${C.qwen}`,
              background: `repeating-linear-gradient(135deg, ${C.qwen}55 0 8px, transparent 8px 16px)`,
              opacity: chunk,
            }}
          />
          {/* the boundary nobody can pin down */}
          <div
            style={{
              position: "absolute",
              left: W * keep - 70,
              top: -10,
              width: 140,
              height: 76,
              background: `linear-gradient(90deg, transparent, ${C.qwen}66, transparent)`,
              filter: "blur(10px)",
              opacity: fuzz,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: W * keep - 20,
              top: -66,
              fontFamily: F.bold,
              fontSize: 48,
              color: C.qwen,
              opacity: fuzz,
            }}
          >
            ?
          </div>
        </div>
        <Tag icon="eye" at={r(188.5)} dashed>
          launch that never happened
        </Tag>
      </div>
    </AbsoluteFill>
  );
};

// ── 191.14 · "Now here's the twist … a race to the top … the lead isn't just money. It's the leverage."
export const Leverage: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 10 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <Kicker delay={r(191.3)}>The twist</Kicker>
        <Title delay={r(192.5)} size={76}>
          Race to the top
        </Title>
      </div>
      <div style={{ position: "relative" }}>
        <Lever
          arm={{ label: "Lead", sub: "at the frontier" }}
          load={{ label: "Safety bar", sub: "industry must match" }}
          armLength={1}
          liftAt={r(196.6)}
          barLabel="the bar"
          barAt={r(198.4)}
          shortenTo={0.55}
          shortenAt={r(209.4)}
          spentLabel="spent on Mythos"
          width={1500}
          height={620}
          delay={r(193.4)}
        />
        <div style={{ position: "absolute", left: 40, top: 30 }}>
          <Tag icon="layers" at={r(205.44)} color={C.neon}>
            lead = leverage
          </Tag>
        </div>
      </div>
    </AbsoluteFill>
  );
};
