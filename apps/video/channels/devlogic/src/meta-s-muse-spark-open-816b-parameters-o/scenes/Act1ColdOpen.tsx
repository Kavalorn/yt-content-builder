import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { MacStudio } from "../../shared/MacStudio";
import { Panel } from "../../shared/Panel";
import { ParamField } from "../../shared/ParamField";
import { Reveal } from "../../shared/Reveal";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow, useEnter } from "../../shared/theme";
import { ClaimHeadline } from "../components/ClaimHeadline";
import { Desk } from "../components/Desk";
import { Mark } from "../components/Mark";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * Cold open. The number lands as mass before it lands as a word: the whole
 * 816-cell field (one cell per billion) floods in teal while the counter runs,
 * so "eight hundred sixteen billion" is something the viewer has already seen
 * the size of when the name arrives.
 */
export const Colossus: SceneComponent = ({ start }) => {
  const t = rel(start);
  const nameP = useEnter(t(3.18), 16);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 36 }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 28 }}>
        <span
          style={{
            fontFamily: F.display,
            fontSize: 200,
            lineHeight: 1,
            color: C.white,
            textShadow: textGlow(C.neon, 1.2),
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <CountUp to={816} delay={t(0.84)} duration={38} />
          <span style={{ color: C.neon }}>B</span>
        </span>
        <span style={{ fontFamily: F.mono, fontSize: 34, letterSpacing: 6, color: C.gray, textTransform: "uppercase" }}>
          parameters
        </span>
      </div>

      <ParamField
        cells={816}
        cols={51}
        cell={21}
        gap={7}
        revealOver={24}
        denseAt={t(0.84)}
        denseOver={40}
        denseColor={C.teal}
        seed="colossus"
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 28,
          height: 80,
          opacity: nameP,
          translate: `0px ${(1 - nameP) * 20}px`,
        }}
      >
        <Mark name="meta" size={70} delay={t(3.18)} />
        <span style={{ fontFamily: F.bold, fontSize: 66, color: C.white }}>Muse Spark Open</span>
        <Chip delay={t(4.6)} size={28}>
          open weights
        </Chip>
      </div>
    </AbsoluteFill>
  );
};

/** One way a model like this usually runs, struck off as the voice names it. */
const Struck: React.FC<{ icon: "server" | "cloud"; label: string; at: number }> = ({ icon, label, at }) => {
  const frame = useCurrentFrame();
  const inP = useEnter(at, 12);
  const cut = interpolate(frame, [at + 10, at + 22], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        alignItems: "center",
        gap: 24,
        padding: "26px 34px",
        borderRadius: 18,
        background: `${C.panel}cc`,
        border: `1px solid ${C.gray}33`,
        opacity: inP * (1 - cut * 0.45),
        translate: `${(1 - inP) * 30}px 0px`,
      }}
    >
      <Icon name={icon} size={56} color={C.gray} />
      <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{label}</span>
      <div
        style={{
          position: "absolute",
          left: 20,
          right: 20,
          top: "50%",
          height: 5,
          borderRadius: 4,
          background: C.danger,
          boxShadow: glow(C.danger, 0.6),
          transformOrigin: "left center",
          scale: `${cut} 1`,
          rotate: "-4deg",
        }}
      />
    </div>
  );
};

/**
 * The size of the claim made physical: the same 816-cell mass, shrunk, sitting
 * over two small boxes on a desk — while the usual homes for a model of this
 * size (rack, cloud) are struck off on the right.
 */
export const OnADesk: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const lit = interpolate(frame, [t(9.2), t(10.4)], [0, 1], clamp);
  const wire = interpolate(frame, [t(8.6), t(9.6)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 110 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Reveal delay={t(7.9)} y={-20}>
          <ParamField cells={816} cols={51} cell={8} gap={3} revealOver={14} denseAt={t(7.9)} denseOver={10} denseColor={C.teal} seed="desk" />
        </Reveal>
        <Reveal delay={t(8.1)}>
          <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 4, color: C.gray, marginTop: 14 }}>816B · ONE MODEL</div>
        </Reveal>
        <svg width={640} height={90} style={{ overflow: "visible" }}>
          {[150, 490].map((x) => (
            <line
              key={x}
              x1={320}
              y1={6}
              x2={320 + (x - 320) * wire}
              y2={6 + 78 * wire}
              stroke={C.neon}
              strokeWidth={2.5}
              strokeDasharray="8 7"
              strokeDashoffset={-frame * 1.2}
              opacity={wire}
            />
          ))}
        </svg>
        <div style={{ display: "flex", gap: 60, alignItems: "flex-end" }}>
          <MacStudio width={290} lit={lit} delay={t(7.9)} label="Mac Studio" />
          <MacStudio width={290} lit={lit} delay={t(8.2)} label="Mac Studio" />
        </div>
        <Desk width={820} delay={t(8.0)} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 28, width: 520 }}>
        <Struck icon="server" label="Server rack" at={t(12.44)} />
        <Struck icon="cloud" label="Cloud bill" at={t(13.4)} />
        <Reveal delay={t(14.62)} y={24}>
          <div
            style={{
              marginTop: 20,
              padding: "28px 34px",
              borderRadius: 18,
              border: `2px solid ${C.neon}`,
              background: `${C.neon}12`,
              boxShadow: glow(C.neon, 0.7),
              display: "flex",
              alignItems: "center",
              gap: 24,
            }}
          >
            <Mark name="meta" size={56} delay={t(14.62)} />
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>First in its class</span>
              <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: C.gray }}>META&apos;S CLAIM</span>
            </div>
          </div>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** Code being written one token per routing round, under the field. */
const TokenTicker: React.FC<{ tokens: string[]; at: number; every: number }> = ({ tokens, at, every }) => {
  const frame = useCurrentFrame();
  if (frame < at) return <div style={{ height: 64 }} />;
  const n = Math.floor((frame - at) / every) + 1;
  const shown = tokens.slice(0, Math.min(n, tokens.length));
  const since = (frame - at) % every;
  const pop = interpolate(since, [0, 6], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ height: 64, display: "flex", alignItems: "center", gap: 0, fontFamily: F.mono, fontSize: 38 }}>
      {shown.map((tok, i) => {
        const last = i === shown.length - 1 && n <= tokens.length;
        return (
          <span
            key={i}
            style={{
              whiteSpace: "pre",
              color: last ? C.bg : C.white,
              background: last ? C.neon : "transparent",
              borderRadius: 6,
              padding: last ? "0 4px" : 0,
              boxShadow: last ? glow(C.neon, 0.8) : "none",
              opacity: last ? 0.4 + pop * 0.6 : 0.85,
            }}
          >
            {tok}
          </span>
        );
      })}
      <span style={{ width: 16, height: 40, marginLeft: 6, background: C.neon, opacity: Math.floor(frame / 15) % 2 ? 0.9 : 0.2 }} />
    </div>
  );
};

const CODE = ["fn", " ship", "(", "pr", ")", " {", " build", "(", "pr", ")", ";", " test", "(", "pr", ")", ";", " merge", "(", "pr", ")", " }"];

/**
 * The reveal the cold open is built on: every token the model writes lights
 * a different scattered sliver of the same 816 cells — 42 of them — and the
 * rest of the mass stays dark. The ticker underneath ties each flash to one
 * written token.
 */
export const Sliver: SceneComponent = ({ start }) => {
  const t = rel(start);
  const every = 14;
  const route = t(19.9);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 34 }}>
      <div style={{ height: 130, display: "flex", alignItems: "center", gap: 70 }}>
        <Reveal delay={t(17.96)}>
          <Kicker>the strange part</Kicker>
        </Reveal>
        <Reveal delay={t(19.46)}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
            <span style={{ fontFamily: F.display, fontSize: 120, color: C.neon, textShadow: textGlow(C.neon, 1) }}>42B</span>
            <span style={{ fontFamily: F.display, fontSize: 64, color: C.gray }}>/ 816B</span>
            <span style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray, marginLeft: 10 }}>PER TOKEN</span>
          </div>
        </Reveal>
        <Reveal delay={t(25.64)} x={30} y={0}>
          <div
            style={{
              padding: "16px 30px",
              borderRadius: 14,
              border: `1px solid ${C.gray}55`,
              background: `${C.panel}cc`,
              fontFamily: F.bold,
              fontSize: 44,
              color: C.gray,
            }}
          >
            ≈95% idle
          </div>
        </Reveal>
      </div>

      <ParamField cells={816} cols={48} cell={22} gap={6} active={42} routeAt={route} rerouteEvery={every} revealOver={20} seed="sliver" />

      <TokenTicker tokens={CODE} at={route} every={every} />
    </AbsoluteFill>
  );
};

/**
 * The three headline numbers as three tiles, then the claim they add up to,
 * verbatim and attributed. A stamp marks it as something the film will test
 * rather than repeat.
 */
export const ThreeClaims: SceneComponent = ({ start }) => {
  const t = rel(start);
  const stamp = useEnter(t(43.86), 12);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 64 }}>
      <div style={{ display: "flex", gap: 34 }}>
        <FeatureCard
          icon={<Icon name="layers" size={46} color={C.neon} />}
          title="Size"
          value="816B / 42B"
          sub="total / active"
          delay={t(34.1)}
          width={470}
        />
        <FeatureCard
          icon={<Icon name="file" size={46} color={C.neon} />}
          title="Context"
          value="1M tokens"
          sub="one window"
          delay={t(35.72)}
          width={470}
        />
        <FeatureCard
          icon={<Icon name="eye" size={46} color={C.neon} />}
          title="Vision"
          value="Native"
          sub="images + text"
          delay={t(37.84)}
          width={470}
        />
      </div>

      <div style={{ position: "relative" }}>
        <ClaimHeadline size={58} delay={t(39.84)} />
        <div
          style={{
            position: "absolute",
            right: -40,
            top: -46,
            padding: "10px 22px",
            border: `3px solid ${C.neon}`,
            borderRadius: 10,
            fontFamily: F.bold,
            fontSize: 30,
            letterSpacing: 5,
            color: C.neon,
            background: `${C.bgDeep}dd`,
            rotate: "6deg",
            opacity: stamp,
            translate: `0px ${(1 - stamp) * -16}px`,
            boxShadow: glow(C.neon, 0.6),
          }}
        >
          UNDER TEST
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** A benchmark table drawn as cells: one column glows, a scan reads them all. */
const MiniTable: React.FC<{ scanAt: number }> = ({ scanAt }) => {
  const frame = useCurrentFrame();
  const cols = 7;
  const rows = 6;
  const scan = interpolate(frame, [scanAt, scanAt + 70], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ position: "relative", display: "grid", gridTemplateColumns: `repeat(${cols}, 40px)`, gap: 8 }}>
      {Array.from({ length: cols * rows }, (_, i) => {
        const c = i % cols;
        const read = scan * cols > c;
        const hot = c === 0;
        return (
          <div
            key={i}
            style={{
              height: 22,
              borderRadius: 4,
              background: hot ? `${C.neon}cc` : read ? `${C.teal}88` : `${C.panel}`,
              border: `1px solid ${hot ? C.neon : `${C.gray}33`}`,
              boxShadow: hot ? `0 0 10px ${C.neon}66` : "none",
            }}
          />
        );
      })}
      {scan > 0 && scan < 1 ? (
        <div
          style={{
            position: "absolute",
            top: -10,
            bottom: -10,
            width: 3,
            left: `${scan * 100}%`,
            background: C.white,
            boxShadow: glow(C.white, 0.8),
          }}
        />
      ) : null}
    </div>
  );
};

const Question: React.FC<{ n: string; title: string; at: number; children: React.ReactNode; mark?: React.ReactNode }> = ({
  n,
  title,
  at,
  children,
  mark,
}) => (
  <Panel delay={at} width={500} height={460} padding={40}>
    <div style={{ display: "flex", flexDirection: "column", height: "100%", justifyContent: "space-between" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontFamily: F.display, fontSize: 64, color: `${C.neon}55` }}>{n}</span>
        {mark}
      </div>
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", flex: 1 }}>{children}</div>
      <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{title}</div>
    </div>
  </Panel>
);

/** The three questions the rest of the film answers, each with its picture. */
export const TakeApart: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 50 }}>
      <Reveal delay={t(47.1)}>
        <Kicker>taking it apart</Kicker>
      </Reveal>
      <div style={{ display: "flex", gap: 40 }}>
        <Question n="01" title="Barely awake" at={t(48.68)}>
          <ParamField cells={120} cols={15} cell={16} gap={5} active={6} routeAt={t(49.2)} rerouteEvery={12} revealOver={12} delay={t(48.8)} seed="q1" />
        </Question>
        <Question n="02" title="Two desktops" at={t(51.6)}>
          <div style={{ display: "flex", gap: 26 }}>
            <MacStudio width={170} delay={t(51.9)} lit={1} />
            <MacStudio width={170} delay={t(52.1)} lit={1} />
          </div>
        </Question>
        <Question n="03" title="Every column" at={t(54.42)} mark={<Mark name="meta" size={48} delay={t(54.6)} />}>
          <MiniTable scanAt={t(56.2)} />
        </Question>
      </div>
    </AbsoluteFill>
  );
};

/** The claim alone, and the one word in it that the film is about. */
export const QuietWord: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <ClaimHeadline size={76} delay={t(59.7)} litAt={t(61.0)} />
    </AbsoluteFill>
  );
};
