import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BalanceScale } from "../../shared/BalanceScale";
import { ChapterCard } from "../../shared/ChapterCard";
import { Icon, type IconName } from "../../shared/Icons";
import { NumberedTiles } from "../../shared/NumberedTiles";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { StringBoard } from "../../shared/StringBoard";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { Kicker } from "../../shared/Type";
import { AnthropicMark, ClaudeMark, Lit } from "../components/Brand";
import { ListCard } from "../components/ListCard";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Initials: React.FC<{ text: string }> = ({ text }) => (
  <div
    style={{
      width: 64,
      height: 64,
      borderRadius: "50%",
      background: `linear-gradient(135deg, ${C.panel}, ${C.bg})`,
      border: `2px solid ${C.gray}66`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: F.bold,
      fontSize: 24,
      color: C.white,
    }}
  >
    {text}
  </div>
);

const Chip: React.FC<{ icon: IconName; children: React.ReactNode; at: number; color: string }> = ({ icon, children, at, color }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 22px",
        borderRadius: 12,
        border: `1.5px solid ${color}`,
        color,
        fontFamily: F.mono,
        fontSize: 24,
        letterSpacing: 3,
        textTransform: "uppercase",
        opacity: e,
        translate: `0px ${(1 - e) * 12}px`,
        whiteSpace: "nowrap",
      }}
    >
      <Icon name={icon} size={28} color={color} />
      {children}
    </div>
  );
};

// ── 214.20 · "Why is he saying this now? … Nathan Calvin … a list of his own."
export const Defense: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(218.0)}>
        <ChapterCard index="04" title="The defense" />
      </Phase>
      <Phase from={r(217.9)} to={r(229.5) + 10}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 60 }}>
          <ListCard
            avatar={<Initials text="NC" />}
            name="Nathan Calvin"
            role="investigates AI safety"
            title="What Anthropic got wrong"
            titleAt={r(221.6)}
            at={r(218.2)}
            accent={C.danger}
            rows={[
              { at: r(222.2) },
              { at: r(222.4), checkAt: r(226.0) },
              { at: r(222.6) },
              { at: r(222.8), checkAt: r(226.5) },
              { at: r(223.0) },
            ]}
            rowHeight={66}
          />
          <ListCard
            avatar={<AnthropicMark size={64} />}
            name="Dario Amodei"
            role="CEO · Anthropic"
            title="His own list"
            titleAt={r(227.4)}
            at={r(227.2)}
            numbered
            rows={Array.from({ length: 9 }, (_, i) => ({ at: r(227.7) + i * 3 }))}
            rowHeight={46}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const AlsoItem: React.FC<{ lead: React.ReactNode; title: string; sub: string; at: number; subAt?: number }> = ({
  lead,
  title,
  sub,
  at,
  subAt,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const s = interpolate(frame, [subAt ?? at + 6, (subAt ?? at + 6) + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 26,
        padding: "24px 30px",
        borderRadius: 20,
        background: "rgba(42, 50, 58, 0.75)",
        border: `1.5px solid ${C.teal}88`,
        opacity: e,
        translate: `0px ${(1 - e) * 18}px`,
      }}
    >
      <div
        style={{
          width: 96,
          height: 96,
          flexShrink: 0,
          borderRadius: 18,
          background: `${C.teal}22`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {lead}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white, lineHeight: 1.15 }}>{title}</span>
        <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray, textTransform: "uppercase", opacity: s }}>
          {sub}
        </span>
      </div>
    </div>
  );
};

// ── 229.50 · "Nine decisions … Mythos is number three … biology … Chinese state … five percent."
export const NineDecisions: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const head = interpolate(frame, [r(229.6), r(229.6) + 16], [0, 1], { ...clamp, easing: EASE });
  const also = interpolate(frame, [r(235.9), r(235.9) + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 34 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: head }}>
            <span style={{ fontFamily: F.bold, fontSize: 150, lineHeight: 1, color: C.neon, textShadow: textGlow(C.neon, 1) }}>
              <CountUp to={9} delay={r(229.6)} duration={24} />
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <span style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>decisions</span>
              <div style={{ display: "flex", gap: 14 }}>
                <Chip icon="dollar" at={r(231.9)} color={C.qwen}>
                  cost money
                </Chip>
                <Chip icon="shield" at={r(233.1)} color={C.neon}>
                  bought safety
                </Chip>
              </div>
            </div>
          </div>
          <NumberedTiles
            count={9}
            cols={3}
            tileWidth={290}
            tileHeight={126}
            named={[{ index: 2, label: "Mythos", sub: "held for cyber", mark: <ClaudeMark size={44} />, at: r(234.42) }]}
            focus={2}
            focusAt={r(234.42)}
            delay={r(230.2)}
            stagger={3}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24, width: 720 }}>
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 5,
              textTransform: "uppercase",
              color: C.gray,
              opacity: also,
            }}
          >
            also on the list
          </div>
          <AlsoItem
            lead={<Icon name="shield" size={54} color={C.teal} />}
            title="Biology safeguards"
            sub="biologists joke · rivals pitch against them"
            at={r(235.9)}
            subAt={r(238.6)}
          />
          <AlsoItem
            lead={<Icon name="globe" size={54} color={C.teal} />}
            title="No sales to Chinese state-controlled companies"
            sub="not even via third countries"
            at={r(242.9)}
            subAt={r(245.6)}
          />
          <AlsoItem
            lead={<span style={{ fontFamily: F.bold, fontSize: 44, color: C.teal }}>5%</span>}
            title="Public benefit fund"
            sub="of the company"
            at={r(247.7)}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── 251.50 · "… hit like and subscribe, it really helps."
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <SubscribeCard delay={r(251.7)} likeAt={r(256.3)} pressAt={r(256.85)} />
    </AbsoluteFill>
  );
};

// ── 258.56 · "the fair skeptical take … painted as a hidden scheme … fall apart once you look closely."
export const Skeptic: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fire = interpolate(frame, [r(260.4), r(260.4) + 16], [0, 1], { ...clamp, easing: EASE });
  const arrows = [
    { x: -420, y: -160, rot: 20 },
    { x: 420, y: -120, rot: 160 },
    { x: -400, y: 170, rot: -20 },
    { x: 410, y: 190, rot: 200 },
  ];

  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 120, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <Kicker delay={r(258.7)}>The skeptical take</Kicker>
      </div>

      <Phase from={0} to={r(265.8)} style={{ top: 60 }}>
        <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          {arrows.map((a, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: "50%",
                top: "45%",
                width: 150,
                height: 6,
                borderRadius: 3,
                background: `linear-gradient(90deg, transparent, ${C.danger})`,
                rotate: `${a.rot}deg`,
                translate: `${a.x * (1.2 - fire * 0.2) - 75}px ${a.y}px`,
                opacity: fire,
              }}
            />
          ))}
          <div
            style={{
              padding: "30px 40px",
              borderRadius: 26,
              background: "rgba(26, 30, 35, 0.92)",
              border: `2px solid ${fire > 0 ? C.danger : C.gray}88`,
              boxShadow: glow(C.danger, fire * 0.6),
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 20 }}>
              <AnthropicMark size={56} />
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>9 sacrifices</span>
            </div>
            <NumberedTiles count={9} cols={3} tileWidth={200} tileHeight={84} gap={14} delay={r(260.4)} stagger={2} />
          </div>
          <div style={{ display: "flex", gap: 24 }}>
            <Chip icon="target" at={r(261.8)} color={C.danger}>
              under fire
            </Chip>
            <Chip icon="eye" at={r(264.3)} color={C.neon}>
              he saw it coming
            </Chip>
          </div>
        </div>
      </Phase>

      <Phase from={r(265.7)} to={r(272.56) + 10} style={{ top: 80 }}>
        <StringBoard
          pins={[
            { label: "Mythos held", sub: "four months", icon: "lock", x: 0.15, y: 0.16 },
            { label: "Bio safeguards", sub: "strict", icon: "shield", x: 0.85, y: 0.16 },
            { label: "No sales", sub: "state-controlled", icon: "globe", x: 0.15, y: 0.84 },
            { label: "5% fund", sub: "public benefit", icon: "dollar", x: 0.85, y: 0.84 },
          ]}
          claim={{ label: "Hidden scheme", sub: "one reading" }}
          claimAt={r(267.4)}
          stringsAt={r(267.6)}
          snapAt={r(270.2)}
          snapLabel="look closely"
          width={1560}
          height={680}
          delay={r(265.8)}
        />
      </Phase>
    </AbsoluteFill>
  );
};

// ── 272.56 · "Amodei doesn't claim this was clean … could have gone better, or been run better."
export const NotClean: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 60 }}>
      <Kicker delay={r(272.7)}>Not clean</Kicker>
      <QuoteBlock source="Dario Amodei" delay={r(275.0)} size={76} maxWidth={1500}>
        Of course there are ways it could have gone <Lit at={r(276.6)}>better</Lit> or been run{" "}
        <Lit at={r(277.6)}>better</Lit>
      </QuoteBlock>
    </AbsoluteFill>
  );
};

// ── 278.46 · "holding capabilities back has a cost beyond the balance sheet … including the people waiting outside."
export const Restraint: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Kicker delay={r(278.6)}>Beyond the balance sheet</Kicker>
      <BalanceScale
        left={{ label: "Anthropic", sub: "holding back", icon: "dollar", accent: C.neon, weights: ["lead", "revenue"], at: r(279.6) }}
        right={{ label: "Everyone waiting", sub: "outside", icon: "users", accent: C.teal, weights: ["faster progress"], at: r(282.9) }}
        tilt={-0.12}
        tiltAt={r(284.2)}
        verdict="neither pan is empty"
        verdictAt={r(286.0)}
        verdictColor={C.qwen}
        delay={r(278.9)}
      />
    </AbsoluteFill>
  );
};
