import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { FeatureCard } from "../../shared/FeatureCard";
import { GhostEditor } from "../../shared/GhostEditor";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { YesAndMark } from "../components/YesAnd";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** AI output is amber for the whole film; human-written work is neon. */
const GEN = C.qwen;

const ASSIGNMENT = [
  { text: "# Assignment 3: word frequency" },
  { text: "# Return the n most common words in a text." },
  { text: "" },
  { text: "def top_words(text, n):" },
];

const SOLUTION = [
  "    words = text.lower().split()",
  "    counts = {}",
  "    for w in words:",
  "        counts[w] = counts.get(w, 0) + 1",
  "    ranked = sorted(",
  "        counts.items(),",
  "        key=lambda kv: kv[1],",
  "        reverse=True,",
  "    )",
  "    return [w for w, _ in ranked[:n]]",
];

/** A keycap that is struck once, at `pressAt`. */
const Keycap: React.FC<{ label: string; at: number; pressAt: number }> = ({ label, at, pressAt }) => {
  const frame = useCurrentFrame();
  const enter = useEnter(at, 10);
  const press = interpolate(frame, [pressAt - 2, pressAt + 2, pressAt + 9], [0, 1, 0], clamp);
  const lit = interpolate(frame, [pressAt, pressAt + 4, pressAt + 30], [0, 1, 0.4], clamp);
  return (
    <div
      style={{
        width: 150,
        height: 110,
        borderRadius: 18,
        background: `linear-gradient(180deg, ${C.panel}, ${C.bgDeep})`,
        border: `2px solid ${lit > 0.05 ? C.neon : `${C.gray}55`}`,
        boxShadow: `0 ${10 - press * 8}px 0 ${C.bgDeep}, ${glow(C.neon, lit)}`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.mono,
        fontSize: 40,
        color: lit > 0.05 ? C.neon : C.white,
        opacity: enter,
        translate: `0px ${press * 8 + (1 - enter) * 20}px`,
      }}
    >
      {label}
    </div>
  );
};

/**
 * Cold open. The whole assignment arrives as a ghost suggestion in the first
 * second, is dismissed on "Don't let it", and the file is left with an empty
 * function body and a caret that belongs to a person — who starts typing.
 */
export const GhostCode: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <GhostEditor
        file="assignment_03.py"
        width={1560}
        size={30}
        rows={14}
        lines={[...ASSIGNMENT, { text: "    counts = {}", at: r(4.95) }]}
        caretIndent={4}
        ghost={SOLUTION}
        ghostAt={r(0.9)}
        ghostEvery={2}
        hint="Tab ⇥ accept"
        rejectAt={r(3.5)}
        caretTag="you"
        caretTagAt={r(4.5)}
        cps={9}
      />
      <div style={{ position: "absolute", right: 150, bottom: 150 }}>
        <Keycap label="Esc" at={r(2.9)} pressAt={r(3.5)} />
      </div>
    </AbsoluteFill>
  );
};

/**
 * Who said it, and when. The year is the point: in 2026 the refusal is a
 * choice, because the tool on the other side of it really works.
 */
export const Professor: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fill = interpolate(frame, [r(10.7), r(12.2)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: "0 150px" }}>
      <div style={{ width: 860 }}>
        <Kicker delay={r(6.2)}>To his students</Kicker>
        <div style={{ height: 26 }} />
        <Title delay={r(6.6)} size={112} align="left">
          Carson Gross
        </Title>
        <div style={{ height: 14 }} />
        <Sub delay={r(7.2)} size={34} align="left">
          Computer science professor
        </Sub>
        <div style={{ height: 60 }} />
        <Reveal delay={r(7.8)} y={16}>
          <div
            style={{
              borderLeft: `4px solid ${C.neon}`,
              paddingLeft: 28,
              fontFamily: F.bold,
              fontSize: 44,
              color: C.white,
              lineHeight: 1.25,
            }}
          >
            “You have to write the code.”
          </div>
        </Reveal>
      </div>

      <div style={{ width: 660, display: "flex", flexDirection: "column", alignItems: "center", gap: 34 }}>
        <Reveal delay={r(9.1)} y={-30}>
          <div
            style={{
              fontFamily: F.display,
              fontSize: 230,
              lineHeight: 1,
              color: "transparent",
              WebkitTextStroke: `3px ${C.neon}`,
              textShadow: textGlow(C.neon, 0.8),
            }}
          >
            2026
          </div>
        </Reveal>
        <Reveal delay={r(10.5)} y={16}>
          <div
            style={{
              width: 560,
              borderRadius: 16,
              border: `1px solid ${GEN}77`,
              background: `${GEN}10`,
              padding: "22px 26px",
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.white }}>assignment_03.py</span>
              <span style={{ display: "flex", alignItems: "center", gap: 8, fontFamily: F.mono, fontSize: 20, color: GEN }}>
                <Icon name="sparkle" size={24} color={GEN} />
                generated
              </span>
            </div>
            {[0.7, 0.45, 0.82, 0.6, 0.38, 0.74].map((w, i) => (
              <div
                key={i}
                style={{
                  height: 12,
                  borderRadius: 4,
                  width: `${w * 100}%`,
                  marginLeft: i % 3 === 0 ? 0 : 28,
                  background: GEN,
                  opacity: interpolate(fill, [i / 6, (i + 1) / 6], [0.08, 0.75], clamp),
                }}
              />
            ))}
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Not a ban. The tool stays switched on; what gets protected is the thing it
 * cannot hand over — drawn as a fingerprint, because it is only ever yours.
 */
export const NotABan: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  // A ban ring starts to close around the tool and is withdrawn.
  const ring = interpolate(frame, [r(13.0), r(13.5)], [0, 1], { ...clamp, easing: EASE });
  const ringOut = interpolate(frame, [r(13.6), r(14.0)], [0, 1], { ...clamp, easing: EASE });
  const circ = 2 * Math.PI * 190;
  const shield = useEnter(r(14.2), 16);

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 220 }}>
      <div style={{ position: "relative", width: 420, height: 420, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <svg width={420} height={420} style={{ position: "absolute", inset: 0 }}>
          <circle
            cx={210}
            cy={210}
            r={190}
            fill="none"
            stroke={C.danger}
            strokeWidth={10}
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - ring)}
            opacity={1 - ringOut}
            transform="rotate(-90 210 210)"
          />
          <line x1={76} y1={76} x2={344} y2={344} stroke={C.danger} strokeWidth={10} opacity={(1 - ringOut) * ring * 0.9} />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <Icon name="sparkle" size={120} color={GEN} />
          <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>AI tools</div>
          <div
            style={{
              padding: "8px 20px",
              borderRadius: 999,
              border: `1px solid ${C.neon}88`,
              background: `${C.neon}14`,
              fontFamily: F.mono,
              fontSize: 22,
              color: C.neon,
              opacity: ringOut,
            }}
          >
            allowed
          </div>
        </div>
      </div>

      <div
        style={{
          position: "relative",
          width: 420,
          height: 460,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          opacity: shield,
          translate: `0px ${(1 - shield) * 24}px`,
        }}
      >
        <svg width={300} height={340} viewBox="0 0 300 340" style={{ position: "absolute", top: 10 }}>
          <path
            d="M150 12 L272 58 L272 160 C272 246 214 302 150 328 C86 302 28 246 28 160 L28 58 Z"
            fill={`${C.neon}12`}
            stroke={C.neon}
            strokeWidth={4}
            style={{ filter: `drop-shadow(0 0 18px ${C.neon}88)` }}
          />
        </svg>
        <div style={{ position: "absolute", top: 100 }}>
          <Icon name="fingerprint" size={150} color={C.neon} strokeWidth={1.3} />
        </div>
        <div
          style={{
            position: "absolute",
            bottom: -30,
            fontFamily: F.mono,
            fontSize: 26,
            letterSpacing: 3,
            color: C.gray,
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          earned, not generated
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Sons: React.FC<{ litAt: number }> = ({ litAt }) => {
  const frame = useCurrentFrame();
  const lit = interpolate(frame, [litAt, litAt + 14], [0, 1], clamp);
  return (
    <div style={{ display: "flex", gap: 14, alignItems: "flex-end" }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ filter: i === 2 && lit > 0 ? `drop-shadow(0 0 12px ${C.neon})` : "none" }}>
          <Icon name="user" size={i === 2 ? 70 : 60} color={i === 2 && lit > 0.5 ? C.neon : C.white} strokeWidth={1.8} />
        </div>
      ))}
    </div>
  );
};

/** Three credentials, one per clause, so the question is personal before it is asked. */
export const WhoHeIs: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Kicker delay={r(16.7)}>Carson Gross</Kicker>
      <div style={{ display: "flex", gap: 40, alignItems: "stretch" }}>
        <FeatureCard
          icon={<Icon name="users" size={54} color={C.neon} />}
          title="Teaches at"
          value="Montana State"
          sub="University · computer science"
          delay={r(17.0)}
          width={500}
          height={380}
        />
        <FeatureCard
          icon={<Icon name="code" size={54} color={C.neon} />}
          title="Created"
          value={<span style={{ fontFamily: F.mono }}>HTMX</span>}
          sub="a web library"
          delay={r(19.4)}
          width={500}
          height={380}
        />
        <FeatureCard
          icon={<Icon name="user" size={54} color={C.neon} />}
          title="Father of three"
          value={<Sons litAt={r(23.2)} />}
          sub="one eyeing this field"
          delay={r(21.5)}
          width={500}
          height={380}
        />
      </div>
    </AbsoluteFill>
  );
};

const SOURCES: { label: string; icon: IconName; x: number; y: number; at: number }[] = [
  { label: "Relatives", icon: "users", x: 300, y: 420, at: 26.9 },
  { label: "Friends", icon: "chat", x: 960, y: 140, at: 27.6 },
  { label: "Students", icon: "user", x: 1620, y: 420, at: 28.3 },
];

const Source: React.FC<{ s: (typeof SOURCES)[number]; r: (t: number) => number; fadeAt: number }> = ({ s, r, fadeAt }) => {
  const frame = useCurrentFrame();
  const enter = useEnter(r(s.at), 12);
  const fly = interpolate(frame, [r(s.at + 1.2), r(30.9)], [0, 1], { ...clamp, easing: EASE });
  const out = interpolate(frame, [fadeAt, fadeAt + 12], [1, 0], clamp);
  const bx = s.x + (960 - s.x) * fly;
  const by = s.y + 70 + (430 - s.y - 70) * fly;
  return (
    <>
      <div
        style={{
          position: "absolute",
          left: s.x,
          top: s.y,
          translate: "-50% -50%",
          display: "flex",
          alignItems: "center",
          gap: 14,
          padding: "14px 24px",
          borderRadius: 14,
          background: C.panelSoft,
          border: `1px solid ${C.panel}`,
          opacity: enter * out,
        }}
      >
        <Icon name={s.icon} size={38} color={C.gray} />
        <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{s.label}</span>
      </div>
      <div
        style={{
          position: "absolute",
          left: bx,
          top: by,
          translate: "-50% -50%",
          width: 64,
          height: 64,
          borderRadius: 32,
          background: `${C.neon}22`,
          border: `2px solid ${C.neon}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.bold,
          fontSize: 36,
          color: C.neon,
          opacity: enter * (1 - interpolate(fly, [0.85, 1], [0, 1], clamp)),
        }}
      >
        ?
      </div>
    </>
  );
};

const StudentCard: React.FC<{ at: number; settleAt: number }> = ({ at, settleAt }) => {
  const frame = useCurrentFrame();
  const enter = useEnter(at, 12);
  const settled = frame >= settleAt;
  const sent = interpolate(frame, [at + 8, settleAt], [0, 1], clamp);
  return (
    <div
      style={{
        width: 250,
        padding: "22px 0",
        borderRadius: 16,
        background: C.panelSoft,
        border: `1px solid ${C.panel}`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
        opacity: enter,
        translate: `0px ${(1 - enter) * 20}px`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <Icon name="user" size={48} color={C.white} />
        <span
          style={{
            padding: "2px 12px",
            borderRadius: 8,
            background: `${C.neon}22`,
            border: `1px solid ${C.neon}`,
            fontFamily: F.bold,
            fontSize: 26,
            color: C.neon,
          }}
        >
          A
        </span>
      </div>
      <div style={{ display: "flex", gap: 6 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} style={{ opacity: sent > i / 5 ? 1 : 0.15 }}>
            <Icon name="mail" size={26} color={C.gray} />
          </div>
        ))}
      </div>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 2,
          color: settled ? C.gray : GEN,
        }}
      >
        {settled ? "no offer" : "applying…"}
      </div>
    </div>
  );
};

/**
 * The question arrives from three directions and lands on one card: a career,
 * with AI leaning on it. Then the reason it is not abstract — strong students
 * sending applications into silence.
 */
export const TheQuestion: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const card = useEnter(r(30.9), 16);
  const ai = useEnter(r(31.6), 14);
  const lift = interpolate(frame, [r(33.9), r(34.6)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      {SOURCES.map((s) => (
        <Source key={s.label} s={s} r={r} fadeAt={r(33.4)} />
      ))}

      <div
        style={{
          position: "absolute",
          left: 960,
          top: 430 - lift * 150,
          translate: "-50% -50%",
          display: "flex",
          alignItems: "center",
          gap: 40,
          opacity: card,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "16px 26px",
            borderRadius: 14,
            border: `1px solid ${GEN}`,
            background: `${GEN}14`,
            opacity: ai,
            translate: `${(1 - ai) * -30}px 0px`,
          }}
        >
          <Icon name="sparkle" size={44} color={GEN} />
          <span style={{ fontFamily: F.bold, fontSize: 40, color: GEN }}>AI</span>
        </div>
        <svg width={90} height={30} style={{ opacity: ai }}>
          <path d="M0 15 L78 15 M66 4 L80 15 L66 26" fill="none" stroke={GEN} strokeWidth={3} />
        </svg>
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "30px 48px",
            borderRadius: 20,
            background: `${C.bgDeep}E6`,
            border: `2px solid ${C.neon}`,
            boxShadow: glow(C.neon, 0.7),
          }}
        >
          <Icon name="code" size={64} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 64, color: C.white }}>Programmer</span>
          <div
            style={{
              position: "absolute",
              right: -34,
              top: -34,
              width: 76,
              height: 76,
              borderRadius: 38,
              background: C.neon,
              color: C.bgDeep,
              fontFamily: F.display,
              fontSize: 52,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: glow(C.neon, 1.2),
            }}
          >
            ?
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 590,
          display: "flex",
          justifyContent: "center",
          gap: 34,
        }}
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <StudentCard key={i} at={r(34.4 + i * 0.22)} settleAt={r(36.6 + i * 0.25)} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Two words, two slots. YES closes; AND stays open. */
export const YesAnd: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <Kicker delay={r(38.8)}>His answer</Kicker>
      <YesAndMark
        slotsAt={r(38.9)}
        yesAt={r(40.56)}
        andAt={r(40.95)}
        lockAt={r(41.42)}
        openAt={r(42.68)}
        size={170}
      />
    </AbsoluteFill>
  );
};

const THREADS: { icon: IconName; title: string; sub: string; at: number }[] = [
  { icon: "cpu", title: "Compiler vs prompt", sub: "the favourite comparison", at: 45.32 },
  { icon: "flag", title: "A dropout's detour", sub: "AI as a tutor, not a code machine", at: 48.54 },
  { icon: "layers", title: "Beyond raw coding", sub: "the skills that gain", at: 55.2 },
  { icon: "link", title: "The Costco move", sub: "a job lead through a parent", at: 58.38 },
  { icon: "mail", title: "A note to employers", sub: "one blunt message", at: 61.52 },
];

const CARD_X = 860;
const CARD_W = 920;
const CARD_H = 140;
const CARD_GAP = 26;
const CARDS_TOP = (1080 - (THREADS.length * CARD_H + (THREADS.length - 1) * CARD_GAP)) / 2;
/** Right edge of the AND slot at size 64 (120 + 64 × 6.68). */
const FORK = { x: 556, y: 540 };

const ThreadCard: React.FC<{ t: (typeof THREADS)[number]; i: number; at: number; dimAt: number }> = ({ t, i, at, dimAt }) => {
  const frame = useCurrentFrame();
  const enter = useEnter(at, 14);
  const draw = interpolate(frame, [at - 6, at + 10], [0, 1], { ...clamp, easing: EASE });
  const dim = interpolate(frame, [dimAt, dimAt + 16], [0, 1], clamp);
  const y = CARDS_TOP + i * (CARD_H + CARD_GAP) + CARD_H / 2;
  const len = 520;
  return (
    <>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0, opacity: 1 - dim * 0.8 }}>
        <path
          d={`M ${FORK.x} ${FORK.y} C ${FORK.x + 120} ${FORK.y}, ${CARD_X - 120} ${y}, ${CARD_X} ${y}`}
          fill="none"
          stroke={C.neon}
          strokeWidth={2.5}
          strokeDasharray={len}
          strokeDashoffset={len * (1 - draw)}
          style={{ filter: `drop-shadow(0 0 6px ${C.neon})` }}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          left: CARD_X,
          top: y - CARD_H / 2,
          width: CARD_W,
          height: CARD_H,
          boxSizing: "border-box",
          borderRadius: 18,
          background: C.panelSoft,
          border: `1px solid ${C.teal}88`,
          display: "flex",
          alignItems: "center",
          gap: 30,
          padding: "0 36px",
          opacity: enter * (1 - dim * 0.75),
          translate: `${(1 - enter) * 30}px 0px`,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 30, color: C.teal, width: 46 }}>0{i + 1}</span>
        <Icon name={t.icon} size={54} color={C.neon} />
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontFamily: F.bold, fontSize: 42, color: C.white }}>{t.title}</span>
          <span style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>{t.sub}</span>
        </div>
      </div>
    </>
  );
};

/**
 * The AND forks into the five threads the film will pull, one per teaser
 * sentence. On "So, the yes" the fork goes quiet and YES takes the light
 * back, pointing at the first open question.
 */
export const Threads: SceneComponent = ({ start }) => {
  const r = rel(start);
  const q = useEnter(r(65.6), 16);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 120, top: FORK.y, translate: "0px -50%" }}>
        <YesAndMark
          slotsAt={0}
          yesAt={0}
          andAt={0}
          lockAt={0}
          openAt={0}
          dimYesAt={0}
          wakeYesAt={r(64.62)}
          dimAndAt={r(64.62)}
          size={64}
        />
      </div>
      {THREADS.map((t, i) => (
        <ThreadCard key={t.title} t={t} i={i} at={r(t.at)} dimAt={r(64.62)} />
      ))}
      <div
        style={{
          position: "absolute",
          left: 120,
          top: FORK.y + 110,
          display: "flex",
          alignItems: "center",
          gap: 16,
          opacity: q,
          translate: `0px ${(1 - q) * 16}px`,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 34, color: C.neon, textShadow: textGlow(C.neon, 0.6) }}>
          programming = ?
        </span>
      </div>
    </AbsoluteFill>
  );
};
