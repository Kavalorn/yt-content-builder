import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AgentSwarm } from "../../shared/AgentSwarm";
import { Funnel } from "../../shared/Funnel";
import { Icon, type IconName } from "../../shared/Icons";
import { PersonGlyph } from "../../shared/PeopleGrid";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, EASE_IO, F, glow, mixHex } from "../../shared/theme";
import { FUNNEL, layerBands } from "../components/layers";
import { PromptCollapse } from "../components/PromptCollapse";
import { ReviewLag } from "../components/ReviewLag";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * "Now the funnel tightens, hard": the same funnel, its profile exponent
 * raised so the neck visibly pinches, and the third layer lit with its count.
 */
export const Tightens: SceneComponent = ({ start }) => {
  const r = rel(start);
  const bands = layerBands([
    {},
    {},
    { icon: "code", labelAt: r(157.6), subAt: r(159.8) },
    { value: undefined, label: undefined, sub: undefined },
  ]);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Funnel
        bands={bands}
        {...FUNNEL}
        curveFrom={1.2}
        curve={2.7}
        curveAt={r(155.6)}
        curveDuration={30}
        delay={0}
        stagger={3}
        focus={2}
        focusAt={r(157.5)}
        dimOthers={0.35}
        flow
        flowAt={r(155.3)}
        survive={[1, 0.3, 0.12, 0.03]}
        particles={110}
      />
    </AbsoluteFill>
  );
};

/** One finished output of a one-line prompt: a titled card with its own small picture. */
const OutputCard: React.FC<{ at: number; icon: IconName; title: string; children: React.ReactNode }> = ({
  at,
  icon,
  title,
  children,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 385,
        height: 330,
        borderRadius: 24,
        padding: "28px 28px",
        background: "rgba(26, 30, 35, 0.92)",
        border: `1.5px solid ${C.teal}`,
        boxShadow: glow(C.teal, 0.4 * e),
        opacity: e,
        translate: `0px ${(1 - e) * 30}px`,
        display: "flex",
        flexDirection: "column",
        gap: 22,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Icon name={icon} size={40} color={C.neon} strokeWidth={1.8} />
        <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{title}</span>
      </div>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 14 }}>{children}</div>
    </div>
  );
};

const MiniWindow: React.FC<{ color?: string; w?: number }> = ({ color = C.teal, w = 150 }) => (
  <div style={{ width: w, height: w * 0.9, borderRadius: 12, border: `2px solid ${color}`, overflow: "hidden" }}>
    <div style={{ height: 18, background: `${color}55` }} />
    <div style={{ padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ height: 22, borderRadius: 6, background: `${color}44` }} />
      <div style={{ display: "flex", gap: 8 }}>
        <div style={{ flex: 1, height: 44, borderRadius: 6, background: `${color}2a` }} />
        <div style={{ flex: 1, height: 44, borderRadius: 6, background: `${color}2a` }} />
      </div>
    </div>
  </div>
);

const CodeLines: React.FC<{ tag: string; color: string; lines?: number[] }> = ({ tag, color, lines = [80, 60, 90, 45] }) => (
  <div style={{ width: 140, display: "flex", flexDirection: "column", gap: 10 }}>
    <span style={{ fontFamily: F.mono, fontSize: 20, color }}>{tag}</span>
    {lines.map((w, i) => (
      <div key={i} style={{ width: `${w}%`, height: 9, borderRadius: 5, background: `${color}77` }} />
    ))}
  </div>
);

const Arrow: React.FC = () => <span style={{ fontFamily: F.mono, fontSize: 36, color: C.neon }}>→</span>;

/**
 * Weeks fold into one prompt again — this time with four results coming out
 * of it, one per item of the spoken list: a new app, a cloned app, a
 * translated app, an app rebuilt from a raw binary.
 */
export const FirstHand: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <PromptCollapse
        width={1600}
        litFrom={r(165.8)}
        litTo={r(168.6)}
        collapseAt={r(169.2)}
        prompt="take this app apart and rebuild it"
        typeAt={r(169.6)}
        cps={40}
        delay={r(164.2)}
        promptLabel="ONE PROMPT · FIRST-HAND"
      />
      <div style={{ display: "flex", gap: 20 }}>
        <OutputCard at={r(170.95)} icon="box" title="build">
          <MiniWindow color={C.neon} w={170} />
        </OutputCard>
        <OutputCard at={r(171.81)} icon="repeat" title="copy">
          <MiniWindow color={C.gray} w={120} />
          <span style={{ fontFamily: F.bold, fontSize: 36, color: C.neon }}>=</span>
          <MiniWindow color={C.neon} w={120} />
        </OutputCard>
        <OutputCard at={r(172.61)} icon="code" title="translate">
          <CodeLines tag="app.py" color={C.gray} />
          <Arrow />
          <CodeLines tag="app.rs" color={C.neon} lines={[70, 85, 50, 75]} />
        </OutputCard>
        <OutputCard at={r(173.93)} icon="cpu" title="decompile">
          <div style={{ fontFamily: F.mono, fontSize: 19, lineHeight: 1.5, color: C.gray, width: 130 }}>
            0x4F 0x2A
            <br />
            0x90 0xE8
            <br />
            0x1C 0x7D
          </div>
          <Arrow />
          <CodeLines tag="src/" color={C.neon} lines={[85, 55, 70]} />
        </OutputCard>
      </div>
    </AbsoluteFill>
  );
};

const KEYS = ["d", "e", "f", "Tab"];

/**
 * Less than a year, drawn as one short span: keystrokes at one end, a single
 * sentence handing off a whole project at the other.
 */
export const HappenedFast: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const span = interpolate(frame, [r(176.7), r(177.6)], [0, 1], { ...clamp, easing: EASE_IO });

  const end = (lit: boolean, at: number, children: React.ReactNode, label: string) => (
    <Reveal delay={at} y={20}>
      <div
        style={{
          width: 600,
          height: 360,
          borderRadius: 28,
          padding: 40,
          background: "rgba(26, 30, 35, 0.92)",
          border: `2px solid ${lit ? C.neon : `${C.gray}88`}`,
          boxShadow: lit ? glow(C.neon, 0.7) : "none",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: lit ? C.neon : C.gray }}>{label}</div>
        {children}
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <div style={{ width: 1400, position: "relative", height: 60 }}>
        <div style={{ position: "absolute", top: 28, left: 0, right: 0, height: 3, background: `${C.gray}33` }} />
        <div
          style={{
            position: "absolute",
            top: 26,
            left: 0,
            width: `${span * 100}%`,
            height: 7,
            borderRadius: 4,
            background: `linear-gradient(90deg, ${C.gray}, ${C.neon})`,
            boxShadow: glow(C.neon, span),
          }}
        />
        <div
          style={{
            position: "absolute",
            top: -28,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 4,
            color: C.white,
            opacity: span,
          }}
        >
          &lt; 12 MONTHS
        </div>
      </div>
      <div style={{ display: "flex", gap: 200 }}>
        {end(
          false,
          r(178.2),
          <div style={{ display: "flex", gap: 14 }}>
            {KEYS.map((k, i) => (
              <div
                key={k}
                style={{
                  padding: "18px 24px",
                  borderRadius: 14,
                  border: `2px solid ${C.gray}`,
                  borderBottomWidth: 7,
                  fontFamily: F.mono,
                  fontSize: 34,
                  color: i === KEYS.length - 1 ? C.white : C.gray,
                  background: C.panel,
                }}
              >
                {k}
              </div>
            ))}
          </div>,
          "THEN · BY HAND",
        )}
        {end(
          true,
          r(182.1),
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div
              style={{
                padding: "18px 24px",
                borderRadius: 14,
                border: `2px solid ${C.neon}`,
                fontFamily: F.mono,
                fontSize: 28,
                color: C.white,
              }}
            >
              <span style={{ color: C.neon }}>› </span>one sentence
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <Icon key={i} name="file" size={40} color={C.teal} />
              ))}
              <Icon name="check" size={44} color={C.neon} strokeWidth={2.2} />
            </div>
          </div>,
          "NOW · HANDED OFF",
        )}
      </div>
    </AbsoluteFill>
  );
};

/**
 * The very bottom layer lit, then the labs as a wall: the only view the rest
 * of us get is a narrow slot, with the swarm moving behind it.
 */
export const TheBottom: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const slot = interpolate(frame, [r(192.0), r(192.8)], [0, 1], { ...clamp, easing: EASE_IO });
  const bands = layerBands([{}, {}, {}, { labelAt: r(187.4), subAt: r(189.0), icon: "lock", sub: "FRONTIER SYSTEMS" }]);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(191.39)}>
        <Funnel bands={bands} {...FUNNEL} delay={0} stagger={3} focus={3} focusAt={r(185.2)} dimOthers={0.25} />
      </Phase>
      <Phase from={r(191.39)} to={r(194.67) + 12}>
        <div
          style={{
            position: "relative",
            width: 1500,
            height: 640,
            borderRadius: 34,
            background: `linear-gradient(180deg, ${C.bgDeep}, ${C.bg})`,
            border: `2px solid ${C.panel}`,
            boxShadow: "0 40px 120px rgba(0,0,0,0.6)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 40,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Icon name="lock" size={44} color={C.gray} />
            <span style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 4, color: C.gray }}>INSIDE THE LABS</span>
          </div>
          <div
            style={{
              width: 1100,
              height: 180,
              borderRadius: 20,
              overflow: "hidden",
              border: `2px solid ${C.neon}`,
              boxShadow: glow(C.neon, slot),
              transform: `scaleX(${0.05 + 0.95 * slot})`,
              opacity: slot,
              position: "relative",
            }}
          >
            <div style={{ position: "absolute", left: 0, top: -230 }}>
              <AgentSwarm nodes={260} width={1100} height={640} revealAt={r(191.6)} revealOver={20} pulseAt={r(191.6)} seed={11} />
            </div>
          </div>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 5,
              color: C.neon,
              opacity: slot,
            }}
          >
            PREVIEW
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const OUTPUTS: { at: number; icon?: IconName; glyph?: string; label: string }[] = [
  { at: 199.25, icon: "alert", label: "zero-day exploits" },
  { at: 200.85, icon: "shield", label: "attack ↔ defense" },
  { at: 203.77, icon: "flask", label: "new science" },
  { at: 205.15, glyph: "∑", label: "frontier math" },
];

/** A row of what the swarm sends out, with a wire that pulses back to the swarm. */
const OutputRow: React.FC<{ at: number; icon?: IconName; glyph?: string; label: string }> = ({ at, icon, glyph, label }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  const wire = interpolate(frame, [at - 6, at + 6], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "center", opacity: Math.max(wire, e) > 0 ? 1 : 0 }}>
      <div
        style={{
          width: 90,
          height: 3,
          background: `linear-gradient(90deg, transparent, ${C.neon})`,
          transform: `scaleX(${wire})`,
          transformOrigin: "left center",
        }}
      />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 20,
          padding: "22px 30px",
          width: 500,
          borderRadius: 20,
          border: `1.5px solid ${C.neon}88`,
          background: "rgba(26, 30, 35, 0.92)",
          opacity: e,
          translate: `${(1 - e) * -20}px 0px`,
        }}
      >
        {icon ? <Icon name={icon} size={44} color={C.neon} strokeWidth={1.8} /> : null}
        {glyph ? (
          <span style={{ fontFamily: F.bold, fontSize: 44, color: C.neon, width: 44, textAlign: "center" }}>{glyph}</span>
        ) : null}
        <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{label}</span>
      </div>
    </div>
  );
};

/** Time-to-finish as a bar that either ends on screen or runs off the edge. */
const TimeBar: React.FC<{ at: number; label: string; tag: string; length: number; color: string; children: React.ReactNode }> = ({
  at,
  label,
  tag,
  length,
  color,
  children,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 30], [0, 1], { ...clamp, easing: EASE_IO });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
      <div style={{ width: 280, display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        {children}
        <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray }}>{tag}</span>
      </div>
      <div
        style={{
          height: 64,
          width: length * e,
          borderRadius: 14,
          background: `linear-gradient(90deg, ${color}66, ${color})`,
          boxShadow: glow(color, 0.5),
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          paddingRight: 22,
          fontFamily: F.bold,
          fontSize: 34,
          color: C.bg,
          overflow: "hidden",
          whiteSpace: "nowrap",
        }}
      >
        {e > 0.6 ? label : ""}
      </div>
    </div>
  );
};

/**
 * The preview itself: a swarm around one giant project, emitting what the
 * narration lists, one card per item. Then the same work measured in time —
 * weeks for the swarm, a bar for the best humans that runs off the screen.
 */
export const SwarmWork: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(206.95)} style={{ flexDirection: "row", gap: 0, padding: "0 90px" }}>
        <AgentSwarm
          nodes={300}
          width={1000}
          height={700}
          revealAt={r(194.8)}
          revealOver={40}
          pulseAt={r(195.4)}
          seed={23}
          core={
            <div
              style={{
                padding: "22px 30px",
                borderRadius: 20,
                background: "rgba(26, 30, 35, 0.95)",
                border: `2px solid ${C.neon}`,
                boxShadow: glow(C.neon, 0.9),
                textAlign: "center",
              }}
            >
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>giant project</div>
              <div style={{ fontFamily: F.mono, fontSize: 19, letterSpacing: 2, color: C.gray, marginTop: 6 }}>
                WEEKS · NON-STOP
              </div>
            </div>
          }
          label="THOUSANDS OF AGENTS"
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
          {OUTPUTS.map((o) => (
            <OutputRow key={o.label} at={r(o.at)} icon={o.icon} glyph={o.glyph} label={o.label} />
          ))}
        </div>
      </Phase>

      <Phase from={r(206.95)} to={r(210.41) + 12} style={{ flexDirection: "column", alignItems: "flex-start", padding: "0 130px", gap: 70 }}>
        <TimeBar at={r(207.2)} label="weeks" tag="AGENT SWARM" length={300} color={C.neon}>
          <AgentSwarm nodes={40} width={200} height={110} revealAt={r(207.0)} revealOver={8} pulseAt={r(207)} seed={5} />
        </TimeBar>
        <TimeBar at={r(208.2)} label="years" tag="BEST PEOPLE" length={1500} color={C.gray}>
          <div style={{ display: "flex" }}>
            {[0, 1, 2].map((i) => (
              <PersonGlyph key={i} size={70} color={C.gray} fill={0.7} />
            ))}
          </div>
        </TimeBar>
      </Phase>
    </AbsoluteFill>
  );
};

const MONTHS = ["Jun", "Jul", "Aug", "Sep", "Oct"];

/** Review stuck months behind "now" on a time axis. */
const BehindAxis: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  const span = interpolate(frame, [at + 10, at + 34], [0, 1], { ...clamp, easing: EASE_IO });
  const W = 1500;
  const step = W / (MONTHS.length - 1);
  const reviewX = step * 0.6;
  return (
    <div style={{ position: "relative", width: W, height: 360, opacity: e }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 200, height: 3, background: `${C.gray}66` }} />
      {MONTHS.map((m, i) => (
        <div key={m} style={{ position: "absolute", left: i * step - 40, width: 80, top: 222, textAlign: "center", fontFamily: F.mono, fontSize: 22, color: C.gray }}>
          {m}
        </div>
      ))}
      {/* now */}
      <div style={{ position: "absolute", left: W - 2, top: 120, width: 4, height: 90, background: C.neon, boxShadow: glow(C.neon, 1) }} />
      <div style={{ position: "absolute", left: W - 80, width: 160, top: 80, textAlign: "center", fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.neon }}>
        NOW
      </div>
      {/* review */}
      <div style={{ position: "absolute", left: reviewX - 40, top: 110, display: "flex", flexDirection: "column", alignItems: "center", width: 80 }}>
        <Icon name="eye" size={56} color={C.white} />
        <div style={{ width: 3, height: 34, background: C.white, marginTop: 4 }} />
      </div>
      <div style={{ position: "absolute", left: reviewX - 120, width: 240, top: 60, textAlign: "center", fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.white }}>
        HUMAN REVIEW
      </div>
      {/* the distance */}
      <div
        style={{
          position: "absolute",
          left: reviewX + 40,
          top: 290,
          width: (W - reviewX - 40) * span,
          height: 3,
          background: C.danger,
          boxShadow: glow(C.danger, 0.8),
        }}
      />
      <div
        style={{
          position: "absolute",
          left: reviewX,
          right: 0,
          top: 306,
          textAlign: "center",
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 4,
          color: C.danger,
          opacity: span,
        }}
      >
        MONTHS BEHIND
      </div>
    </div>
  );
};

/**
 * Review falling behind, three ways: Karpathy's own line over a produced vs
 * reviewed meter; a review cursor stuck months behind "now"; and 722
 * manuscripts as 722 cells, with almost none of them read.
 */
export const ReviewFalls: SceneComponent = ({ start }) => {
  const r = rel(start);
  const read = [0, 1].map((index) => ({ index, color: C.white, at: r(221.0) + index * 20 }));
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(214.71)} style={{ flexDirection: "column", gap: 80 }}>
        <QuoteBlock source="Andrej Karpathy · Oct 2026" delay={r(212.1)} size={50} maxWidth={1450}>
          Meanwhile, human review and comprehension are starting to{" "}
          <span style={{ color: C.danger }}>fall behind</span>.
        </QuoteBlock>
        <ReviewLag at={r(210.6)} over={60} reviewed={0.12} width={1400} backlogLabel="BACKLOG" backlogAt={r(213.4)} />
      </Phase>

      <Phase from={r(214.71)} to={r(218.17)}>
        <BehindAxis at={r(214.8)} />
      </Phase>

      <Phase from={r(218.17)} to={r(224.22) + 12} style={{ flexDirection: "row", gap: 70 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, width: 420 }}>
          <div style={{ fontFamily: F.bold, fontSize: 130, lineHeight: 1, color: C.white }}>
            <CountUp to={722} delay={r(218.4)} duration={50} />
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 32, color: C.gray }}>manuscripts</div>
          <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.neon, marginTop: 10 }}>FRONTIER MATH</div>
          <Reveal delay={r(221.0)} y={10} style={{ marginTop: 40 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <PersonGlyph size={60} color={C.white} />
              <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 2, color: C.white }}>
                READ SO FAR
              </span>
            </div>
          </Reveal>
        </div>
        <UnitGrid cols={38} rows={19} cell={26} gap={6} lit={722} litOver={50} accent={mixHex(C.teal, C.neon, 0.4)} marks={read} delay={r(218.4)} />
      </Phase>
    </AbsoluteFill>
  );
};
