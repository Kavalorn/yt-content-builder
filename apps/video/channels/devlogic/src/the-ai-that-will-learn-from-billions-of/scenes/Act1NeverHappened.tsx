import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { CollisionEvent } from "../../shared/CollisionEvent";
import { Icon } from "../../shared/Icons";
import { ModelBadge } from "../../shared/ModelBadge";
import { Phase } from "../../shared/Scene";
import { CountUp, StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Mono, Title } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";
import { EventWall } from "../components/EventWall";
import { HERO, SIMPLE } from "../components/events";
import { CernMark, MistralMark } from "../components/Partners";
import { TruthList } from "../components/TruthList";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Swaps one short label for another on a fixed frame, in the same spot. */
const SwapPill: React.FC<{ a: React.ReactNode; b: React.ReactNode; at: number; swapAt: number; accent: string }> = ({
  a,
  b,
  at,
  swapAt,
  accent,
}) => {
  const frame = useCurrentFrame();
  const enter = useEnter(at, 12);
  const swap = interpolate(frame, [swapAt, swapAt + 10], [0, 1], clamp);
  return (
    <div
      style={{
        display: "grid",
        padding: "20px 44px",
        borderRadius: 999,
        background: `${C.bgDeep}f0`,
        border: `2px solid ${swap > 0.5 ? accent : `${C.gray}88`}`,
        boxShadow: swap > 0.5 ? glow(accent, 1.2) : "0 20px 60px rgba(0,0,0,0.6)",
        opacity: enter,
        translate: `0px ${(1 - enter) * 16}px`,
      }}
    >
      <div style={{ gridArea: "1 / 1", opacity: 1 - swap, textAlign: "center" }}>{a}</div>
      <div style={{ gridArea: "1 / 1", opacity: swap, textAlign: "center" }}>{b}</div>
    </div>
  );
};

/**
 * Cold open. One collision fires full-frame, then the frame fills with dozens
 * more — and a single sweep stamps every one of them SIM. The viewer sees the
 * training set before they are told what it is.
 */
export const NeverHappened: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const tag = useEnter(r(1.6), 14);
  const simTag = interpolate(frame, [r(3.2), r(3.6)], [0, 1], clamp);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(5.3)} fade={6}>
        <div style={{ position: "relative" }}>
          <CollisionEvent particles={HERO} size={900} drawAt={r(0.55)} drawOver={34} seed={11} />
          <div style={{ position: "absolute", left: -250, top: 70, opacity: tag }}>
            <Mono size={20} color={C.gray}>
              proton–proton
            </Mono>
            <Mono size={20} color={C.gray} style={{ marginTop: 6 }}>
              event 000000001
            </Mono>
            <div
              style={{
                marginTop: 14,
                display: "inline-block",
                padding: "4px 12px",
                borderRadius: 6,
                background: C.neon,
                color: C.bg,
                fontFamily: F.mono,
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: 2,
                opacity: simTag,
              }}
            >
              SIMULATED
            </div>
          </div>
        </div>
      </Phase>

      <Phase from={r(4.92)} to={r(8.56) + 10} fade={8}>
        <EventWall cols={8} rows={4} tile={190} gap={18} at={r(4.95)} every={0.9} stampAt={r(6.6)} seed={60} />
        <div style={{ position: "absolute" }}>
          <SwapPill
            at={r(5.2)}
            swapAt={r(6.65)}
            accent={C.neon}
            a={
              <span style={{ fontFamily: F.bold, fontSize: 64, color: C.white }}>
                0 <span style={{ color: C.gray, fontSize: 40 }}>real</span>
              </span>
            }
            b={
              <span style={{ fontFamily: F.bold, fontSize: 64, color: C.white, textShadow: textGlow(C.neon, 0.8) }}>
                100% <span style={{ color: C.neon, fontSize: 40 }}>simulated</span>
              </span>
            }
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The real pile, at its real size: a thousand cells of a petabyte each fill
 * while the narration builds to "one exabyte", then the same pile is read
 * out in the unit people know.
 */
export const ExabyteVault: SceneComponent = ({ start }) => {
  const r = rel(start);
  const tb = useEnter(r(17.35), 14);
  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 110, padding: 110 }}>
      <div>
        <UnitGrid
          cols={40}
          rows={25}
          cell={19}
          gap={5}
          lit={1000}
          litOver={r(14.2) - r(9.0)}
          delay={r(9.0)}
          accent={C.white}
          unit="1 cell = 1 petabyte"
        />
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 34, width: 600 }}>
        <Kicker delay={r(8.8)} accent={C.gray}>
          Large Hadron Collider
        </Kicker>
        <StatCard value="1 EB" label="real experimental data, stored" delay={r(14.1)} size={150} align="flex-start" />
        <div style={{ opacity: tb }}>
          <div style={{ fontFamily: F.bold, fontSize: 76, color: C.white, lineHeight: 1 }}>
            = <CountUp to={1000000} delay={r(17.4)} duration={36} group /> <span style={{ color: C.gray, fontSize: 48 }}>TB</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 22 }}>
            <Icon name="database" size={30} color={C.gray} />
            <Mono size={22}>actual collisions · already on disk</Mono>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * What a real event gives you: the detector lights up, and the answer key
 * stays blank. The particles are never drawn — only the dots and towers they
 * left — because that is all the experiment ever has.
 */
export const NoAnswers: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const q = interpolate(frame, [r(36.2), r(36.7)], [0, 1], { ...clamp, easing: EASE });
  const hits = useEnter(r(30.4), 12);
  const energy = useEnter(r(32.2), 12);

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 120, padding: 110 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
        <Kicker delay={r(21.3)} accent={C.gray}>
          Real collision
        </Kicker>
        <div style={{ position: "relative" }}>
          <CollisionEvent particles={HERO} size={760} truth={0} drawAt={r(26.1)} drawOver={30} seed={11} delay={r(21.3)} />
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              translate: "-50% -50%",
              fontFamily: F.bold,
              fontSize: 150,
              color: C.qwen,
              textShadow: textGlow(C.qwen, 1.2),
              opacity: q,
              scale: interpolate(q, [0, 1], [0.85, 1]),
            }}
          >
            ?
          </div>
        </div>
        <div style={{ display: "flex", gap: 46 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, opacity: hits }}>
            <div style={{ width: 12, height: 12, borderRadius: 6, background: C.white, boxShadow: `0 0 8px ${C.white}` }} />
            <Mono size={24} color={C.white}>
              hits
            </Mono>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, opacity: energy }}>
            <div style={{ width: 26, height: 12, borderRadius: 3, background: C.neon, boxShadow: `0 0 8px ${C.neon}` }} />
            <Mono size={24} color={C.white}>
              energy deposits
            </Mono>
          </div>
        </div>
      </div>
      <TruthList particles={HERO.slice(0, 6)} hidden title="answer key" delay={r(22.9)} at={r(23.2)} every={5} width={500} />
    </AbsoluteFill>
  );
};

const Arrow: React.FC<{ dir: "left" | "right"; label: string; at: number; color: string }> = ({ dir, label, at, color }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ width: 230, display: "flex", flexDirection: "column", alignItems: "center", gap: 12, opacity: p }}>
      <Mono size={20} color={color} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
        {label}
      </Mono>
      <svg width={220} height={30} style={{ overflow: "visible", rotate: dir === "left" ? "180deg" : "0deg" }}>
        <line x1={0} y1={15} x2={200 * p} y2={15} stroke={color} strokeWidth={4} strokeLinecap="round" />
        <polygon points={`${200 * p + 18},15 ${200 * p},4 ${200 * p},26`} fill={color} />
      </svg>
    </div>
  );
};

/**
 * The paradox side by side, with the arrow as the argument: a real event is
 * read right-to-left (signals → a guess), a simulated one is written
 * left-to-right (particles → signals). Same columns, opposite directions.
 */
export const StartWithTruth: SceneComponent = ({ start }) => {
  const r = rel(start);
  const parts = SIMPLE;
  const rowLabel = (text: string, color: string, at: number) => (
    <div style={{ width: 200 }}>
      <Kicker delay={at} accent={color}>
        {text}
      </Kicker>
    </div>
  );
  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30, padding: 80 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: 0.6 }}>
        {rowLabel("Real", C.gray, 0)}
        <TruthList particles={parts} hidden rowHeight={50} width={420} delay={0} at={0} every={0} />
        <Arrow dir="left" label="guess" at={2} color={C.gray} />
        <CollisionEvent particles={parts} size={380} truth={0} drawAt={-40} seed={5} />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        {rowLabel("Simulated", C.neon, r(38.4))}
        <TruthList particles={parts} title="truth" rowHeight={50} width={420} delay={r(38.5)} at={r(38.7)} every={6} />
        <Arrow dir="right" label="simulate" at={r(40.4)} color={C.neon} />
        <CollisionEvent particles={parts} size={380} drawAt={r(41.0)} drawOver={28} seed={5} delay={r(40.4)} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * The news itself: two names, a date and the kind of document — then the
 * name of the thing, and CERN's own words for it as the only full line.
 */
export const TheAgreement: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const x = interpolate(frame, [r(46.5), r(46.9)], [0, 1], clamp);
  const quote = useEnter(r(53.8), 18);

  return (
    <AbsoluteFill style={{ flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 46, padding: 110 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
        <CernMark size={104} delay={r(45.8)} />
        <div style={{ fontFamily: F.bold, fontSize: 64, color: C.neon, opacity: x, textShadow: textGlow(C.neon) }}>×</div>
        <MistralMark size={96} delay={r(47.2)} />
      </div>
      <div style={{ display: "flex", gap: 22 }}>
        <Chip delay={r(44.5)} size={26}>
          15 Oct 2026
        </Chip>
        <Chip delay={r(48.7)} size={26} solid>
          statement of intent
        </Chip>
      </div>
      <div style={{ height: 30 }} />
      <Title delay={r(51.6)} size={120}>
        <Highlight delay={r(52.2)}>Large Physics Model</Highlight>
      </Title>
      <div style={{ opacity: quote, translate: `0px ${(1 - quote) * 14}px`, textAlign: "center" }}>
        <div style={{ fontFamily: F.regular, fontSize: 44, color: C.white, fontStyle: "italic" }}>
          “the first foundation model for collider physics”
        </div>
        <Mono size={22} style={{ marginTop: 16 }}>
          — CERN announcement
        </Mono>
      </div>
    </AbsoluteFill>
  );
};

/**
 * The whole plan as one diagram: simulated events in, one model, two jobs
 * out. On "how it works today" the diagram steps back so the next act can
 * take it apart.
 */
export const OneModel: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const flowOn = frame >= r(57.4);
  const back = interpolate(frame, [r(63.95), r(64.6)], [1, 0.32], clamp);
  const out1 = useEnter(r(60.6), 14);
  const out2 = useEnter(r(62.0), 14);
  const today = useEnter(r(64.3), 14);

  const dots = flowOn
    ? Array.from({ length: 6 }, (_, i) => ((frame - r(57.4) + i * 9) % 54) / 54)
    : [];

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 40, padding: 90, opacity: back }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <EventWall cols={3} rows={4} tile={128} gap={12} at={r(57.0)} every={0.6} stampAt={r(58.4)} seed={210} />
          <Mono size={20} delay={r(58.6)}>
            billions · simulated
          </Mono>
        </div>

        <svg width={180} height={40} style={{ overflow: "visible" }}>
          <line x1={0} y1={20} x2={180} y2={20} stroke={`${C.teal}88`} strokeWidth={3} opacity={flowOn ? 1 : 0} />
          {dots.map((t, i) => (
            <circle key={i} cx={t * 180} cy={20} r={6} fill={C.neon} opacity={Math.sin(t * Math.PI)} style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }} />
          ))}
        </svg>

        <ModelBadge name="Large Physics Model" sub="one pretrained model" delay={r(56.7)} orbSize={190} nameSize={46} />

        <svg width={120} height={260} style={{ overflow: "visible" }}>
          <path d="M0,130 C60,130 60,40 120,40" fill="none" stroke={C.neon} strokeWidth={3} opacity={out1} />
          <path d="M0,130 C60,130 60,220 120,220" fill="none" stroke={C.qwen} strokeWidth={3} opacity={out2} />
        </svg>

        <div style={{ display: "flex", flexDirection: "column", gap: 70 }}>
          <div style={{ opacity: out1, translate: `${(1 - out1) * 20}px 0px` }}>
            <Mono size={20} color={C.neon} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
              recognise
            </Mono>
            <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
              {["μ", "e", "γ", "jet"].map((s) => (
                <div
                  key={s}
                  style={{
                    padding: "8px 18px",
                    borderRadius: 10,
                    border: `1px solid ${C.neon}88`,
                    background: `${C.neon}14`,
                    fontFamily: F.bold,
                    fontSize: 32,
                    color: C.white,
                  }}
                >
                  {s}
                </div>
              ))}
            </div>
          </div>
          <div style={{ opacity: out2, translate: `${(1 - out2) * 20}px 0px` }}>
            <Mono size={20} color={C.qwen} style={{ letterSpacing: 3, textTransform: "uppercase" }}>
              flag
            </Mono>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginTop: 12,
                padding: "10px 20px",
                borderRadius: 10,
                border: `2px solid ${C.qwen}`,
                boxShadow: glow(C.qwen, 0.7),
              }}
            >
              <Icon name="flag" size={30} color={C.qwen} strokeWidth={2} />
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>anomalies</span>
            </div>
          </div>
        </div>
      </AbsoluteFill>
      <div style={{ position: "absolute", bottom: 150, width: "100%", display: "flex", justifyContent: "center", opacity: today }}>
        <Chip size={30} accent={C.white}>
          today →
        </Chip>
      </div>
    </AbsoluteFill>
  );
};
