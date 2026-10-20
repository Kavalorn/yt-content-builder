import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { AreaCompare } from "../../shared/AreaCompare";
import { Chip } from "../../shared/Chip";
import { ClaimCard } from "../../shared/ClaimCard";
import { CollisionEvent } from "../../shared/CollisionEvent";
import { GateSequence } from "../../shared/GateSequence";
import { Logo } from "../../shared/Logo";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { SpecialistMerge } from "../../shared/SpecialistMerge";
import { SplitCompare } from "../../shared/SplitCompare";
import { StatCard } from "../../shared/Stat";
import { Kicker, Mono, Title } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { PARTICLES, RAW, STAGES } from "../components/chain";
import { EventWall } from "../components/EventWall";
import { HERO } from "../components/events";
import { CernMark, MistralMark, RES } from "../components/Partners";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const TopLeft: React.FC<{ children: React.ReactNode; at: number; accent?: string }> = ({ children, at, accent = C.neon }) => (
  <div style={{ position: "absolute", top: 170, left: 140 }}>
    <Kicker delay={at} accent={accent}>
      {children}
    </Kicker>
  </div>
);

/**
 * "Scale", answered twice: the pile from the cold open comes back as the
 * same petabyte grid, then the upgrade is drawn as area — ten times the
 * collisions is ten times the square, not a slightly longer bar.
 */
export const WhyNow: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(301.7)}>
        <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 30, width: 560 }}>
            <Kicker delay={r(294.6)}>Why now</Kicker>
            <Title delay={r(295.2)} size={150} align="left" accent={C.neon}>
              Scale
            </Title>
            <StatCard value="1 EB" label="LHC data already stored" delay={r(296.6)} size={110} align="flex-start" />
          </div>
          <UnitGrid cols={40} rows={25} cell={15} gap={4} lit={1000} litOver={24} delay={r(296.5)} accent={C.white} unit="1 cell = 1 petabyte" />
        </div>
      </Phase>
      <Phase from={r(301.6)} to={r(310.67) + 10} style={{ flexDirection: "column", gap: 40 }}>
        <Kicker delay={r(301.8)}>Next upgrade</Kicker>
        <AreaCompare
          items={[
            { label: "LHC", value: 1, display: "1×", sub: "today", accent: C.gray, at: r(302.0) },
            { label: "High-Luminosity LHC", value: 10, display: "10×", sub: "from ~2030", at: r(303.2) },
          ]}
          maxSide={480}
          ratio={{ label: "×10", sub: "collisions", at: r(307.6), color: C.neon }}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** The same chain from act 2, with ten times the traffic running through it. */
export const TenTimes: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TopLeft at={r(310.8)}>Same chain · ×10 events</TopLeft>
      <SpecialistMerge stages={STAGES} input={RAW} output={PARTICLES} delay={-40} flowAt={-90} flowEvery={3} />
    </AbsoluteFill>
  );
};

/**
 * Porcari's line as the act's one full quote, then what "rigour" means in
 * practice: an answer that merely sounds right is struck, and every answer
 * has to walk through three checks — and not all of them make it.
 */
export const Rigour: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const sounds = useEnter(r(328.3), 12);
  const strike = interpolate(frame, [r(329.2), r(329.8)], [0, 100], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(325.5)}>
        <QuoteBlock source="Enrica Porcari · CERN Chief Information Officer" delay={r(315.0)} size={58}>
          High-energy physics provides a unique environment in which artificial intelligence can be developed and tested
          with exceptional rigour.
        </QuoteBlock>
      </Phase>
      <Phase from={r(325.4)} to={r(336.39) + 10} style={{ flexDirection: "column", gap: 60 }}>
        <div style={{ width: 1600 }}>
          <Kicker delay={r(325.6)}>Why the AI world should care</Kicker>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "14px 32px",
            borderRadius: 999,
            border: `1px solid ${C.gray}88`,
            background: `${C.bgDeep}ee`,
            opacity: sounds,
            translate: `0px ${(1 - sounds) * 12}px`,
          }}
        >
          <span style={{ position: "relative", fontFamily: F.bold, fontSize: 42, color: C.gray }}>
            sounds right
            <span
              style={{
                position: "absolute",
                left: 0,
                top: "52%",
                height: 4,
                width: `${strike}%`,
                background: C.danger,
                boxShadow: `0 0 10px ${C.danger}`,
              }}
            />
          </span>
        </div>
        <GateSequence
          gates={[
            { label: "detectors", icon: "target", pass: 0.75, at: r(331.5) },
            { label: "theory", icon: "file", pass: 0.7, at: r(332.8) },
            { label: "known physics", icon: "database", pass: 0.8, at: r(334.0) },
          ]}
          crowd={40}
          flowAt={r(331.2)}
          every={4}
          width={1600}
          height={400}
        />
      </Phase>
    </AbsoluteFill>
  );
};

const Column: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ width: 700, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>{children}</div>
);

const Person: React.FC<{ name: string; role: string; at: number; logo?: boolean }> = ({ name, role, at, logo = false }) => {
  const e = useEnter(at, 14);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        padding: "18px 28px",
        borderRadius: 18,
        background: `${C.panel}ee`,
        border: `1px solid ${C.teal}66`,
        opacity: e,
        translate: `0px ${(1 - e) * 14}px`,
      }}
    >
      {logo ? <Logo name="mistralai" dir={RES} size={44} delay={at} /> : null}
      <div>
        <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{name}</div>
        <Mono size={19} style={{ marginTop: 4 }}>
          {role}
        </Mono>
      </div>
    </div>
  );
};

/**
 * The partnership as two columns facing each other: what each side brings,
 * the person who speaks for it, and — on CERN's side — where the result is
 * meant to go once it exists.
 */
export const TwoPartners: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const beyond = interpolate(frame, [r(354.8), r(355.4)], [0, 1], clamp);
  const goal = useEnter(r(347.4), 12);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 90 }}>
      <SplitCompare
        centerGlyph="×"
        left={
          <Column>
            <CernMark size={100} delay={0} />
            <div style={{ display: "flex", gap: 14, marginTop: 10 }}>
              <Chip delay={6} accent={C.white}>
                physics
              </Chip>
              <Chip delay={10} accent={C.white}>
                LHC data
              </Chip>
              <Chip delay={14} accent={C.white}>
                computing
              </Chip>
            </div>
            <div style={{ height: 30 }} />
            <Chip delay={r(351.2)} size={28} solid>
              shared with the physics community
            </Chip>
            <div
              style={{
                padding: "12px 30px",
                borderRadius: 999,
                border: `2px dashed ${C.neon}88`,
                fontFamily: F.regular,
                fontSize: 28,
                color: C.neon,
                opacity: beyond,
                translate: `0px ${(1 - beyond) * 12}px`,
              }}
            >
              beyond particle physics — one day
            </div>
          </Column>
        }
        right={
          <Column>
            <MistralMark size={84} delay={r(336.5)} />
            <div style={{ display: "flex", gap: 14, marginTop: 10 }}>
              <Chip delay={r(338.6)}>large-model training</Chip>
              <Chip delay={r(340.6)}>open weights</Chip>
            </div>
            <div style={{ height: 30 }} />
            <Person name="Johannes Brandstetter" role="VP of AI for Engineering · Mistral" at={r(343.3)} logo />
            <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: goal }}>
              <Mono size={22} color={C.gray} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
                goal
              </Mono>
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white, textShadow: textGlow(C.neon, 0.5) }}>
                new scientific discoveries
              </span>
            </div>
          </Column>
        }
      />
    </AbsoluteFill>
  );
};

/** The status of the whole story, stamped on the model's own card. */
export const HonestPart: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <TopLeft at={r(358.0)} accent={C.qwen}>
        The honest part
      </TopLeft>
      <ClaimCard
        source="CERN × Mistral · 15 Oct 2026"
        headline="Large Physics Model"
        lines={["statement of intent", "nothing to test yet"]}
        status="rumor"
        statusLabel="planned · not built"
        statusAt={r(361.8)}
        delay={r(359.6)}
        width={1180}
      />
    </AbsoluteFill>
  );
};

/**
 * The close: the lab's first gift on its own first page, then the cold
 * open's collision again, firing among the wall of events that never
 * happened.
 */
export const Close: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const stamp = useEnter(r(371.3), 12);
  const wall = interpolate(frame, [r(369.4), r(370.4)], [0, 0.22], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(369.5)} style={{ flexDirection: "column", gap: 34 }}>
        <AppWindow url="info.cern.ch" title="World Wide Web" width={1000} height={560} delay={r(365.6)}>
          <div style={{ padding: "40px 54px", fontFamily: "Times New Roman, serif", color: "#E8EDF0" }}>
            <div style={{ fontSize: 52, fontWeight: 700 }}>World Wide Web</div>
            <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 16 }}>
              {[0.92, 0.78, 0.86, 0.6, 0.82, 0.7].map((w, i) => (
                <div key={i} style={{ height: 14, width: `${w * 100}%`, borderRadius: 4, background: i % 3 === 0 ? `${C.neon}55` : `${C.gray}44` }} />
              ))}
            </div>
          </div>
        </AppWindow>
        <Mono size={24} delay={r(366.2)} color={C.gray} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
          born at CERN
        </Mono>
      </Phase>
      <Phase from={r(369.3)} to={r(372.99) + 12}>
        <div style={{ position: "absolute", opacity: wall }}>
          <EventWall cols={8} rows={4} tile={190} gap={18} at={-60} truth={1} seed={60} />
        </div>
        <div style={{ position: "relative" }}>
          <CollisionEvent particles={HERO} size={820} drawAt={r(369.5)} drawOver={34} seed={11} />
          <div
            style={{
              position: "absolute",
              left: "50%",
              bottom: -10,
              translate: "-50% 0px",
              padding: "8px 22px",
              borderRadius: 8,
              background: C.neon,
              color: C.bg,
              fontFamily: F.mono,
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 4,
              boxShadow: glow(C.neon, 1),
              opacity: stamp,
            }}
          >
            SIMULATED
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
