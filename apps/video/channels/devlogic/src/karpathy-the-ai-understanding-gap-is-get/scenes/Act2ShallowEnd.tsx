import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip, ChipRow } from "../../shared/Chip";
import { Funnel } from "../../shared/Funnel";
import { Icon, type IconName } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { PeopleGrid, PersonGlyph } from "../../shared/PeopleGrid";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, mixHex } from "../../shared/theme";
import { FUNNEL, LAYER_COLORS, layerBands } from "../components/layers";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const LOGOS = "yt-video-51";

/**
 * The two wide layers, first as the funnel's mouth and then as people: a
 * hundred glyphs, three quarters barely lit, a fifth faintly lit, and the
 * last five left as outlines — the rest of the funnel, still to come.
 */
export const TopOfFunnel: SceneComponent = ({ start }) => {
  const r = rel(start);
  const bands = layerBands().map((b) => ({ ...b, value: undefined, label: undefined, sub: undefined }));

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(81.79)}>
        <Funnel bands={bands} {...FUNNEL} focus={[0, 1]} focusAt={r(79.5)} dimOthers={0.3} delay={0} stagger={3} />
      </Phase>
      <Phase from={r(81.79)} to={r(96.85) + 12} style={{ flexDirection: "column", gap: 50 }}>
        <Kicker delay={r(82.0)}>napkin math · 100 people</Kicker>
        <PeopleGrid
          groups={[
            {
              count: 75,
              color: LAYER_COLORS[0],
              fill: 0.55,
              value: "6B",
              label: "75% · barely touched an LLM",
              at: r(83.2),
            },
            {
              count: 20,
              color: LAYER_COLORS[1],
              fill: 0.9,
              value: "1–2B",
              label: "20% · free chatbots, now and then",
              at: r(91.3),
            },
          ]}
          cell={62}
          gap={12}
          sweep={30}
          delay={r(82.0)}
        />
      </Phase>
    </AbsoluteFill>
  );
};

/** One of the four small jobs a free chatbot gets: a titled card with its own little picture. */
const TaskCard: React.FC<{
  at: number;
  icon?: IconName;
  logo?: string;
  title: string;
  children: React.ReactNode;
}> = ({ at, icon, logo, title, children }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 400,
        height: 470,
        borderRadius: 26,
        padding: "32px 30px",
        background: "rgba(26, 30, 35, 0.9)",
        border: `1.5px solid ${LAYER_COLORS[1]}99`,
        opacity: e,
        translate: `0px ${(1 - e) * 30}px`,
        display: "flex",
        flexDirection: "column",
        gap: 26,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        {logo ? <Logo name={logo} dir={LOGOS} size={44} delay={at} /> : null}
        {icon ? <Icon name={icon} size={42} color={C.white} strokeWidth={1.7} /> : null}
        <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{title}</span>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 16 }}>
        {children}
      </div>
    </div>
  );
};

const Bar: React.FC<{ w: string; color?: string; h?: number }> = ({ w, color = `${C.gray}55`, h = 12 }) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: color }} />
);

const Bubble: React.FC<{ side: "user" | "bot"; children: React.ReactNode }> = ({ side, children }) => (
  <div
    style={{
      alignSelf: side === "user" ? "flex-end" : "flex-start",
      maxWidth: "82%",
      padding: "14px 18px",
      borderRadius: 18,
      background: side === "user" ? `${C.teal}55` : C.panel,
      fontFamily: F.regular,
      fontSize: 24,
      color: C.white,
    }}
  >
    {children}
  </div>
);

const FLIGHT = ["search", "pick seat", "pay"];

/**
 * What the shallow end gets out of AI, as four small jobs — each card lands
 * on its own line of the list — then the friend outside tech who uses it once
 * a week, and Karpathy's verdict that this is fair.
 */
export const WhatTheySee: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const fail = frame >= r(105.4);

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(106.31)} style={{ flexDirection: "column", gap: 44 }}>
        <Chip delay={r(97.0)} size={26} accent={LAYER_COLORS[1]}>
          free tier
        </Chip>
        <div style={{ display: "flex", gap: 30 }}>
          <TaskCard at={r(99.1)} icon="chat" title="assistant">
            <Bubble side="user">what&apos;s 17 × 24?</Bubble>
            <Bubble side="bot">
              it&apos;s <span style={{ color: C.qwen }}>398</span>!
            </Bubble>
          </TaskCard>
          <TaskCard at={r(100.75)} logo="google" title="search">
            <div
              style={{
                height: 64,
                borderRadius: 32,
                border: `1.5px solid ${C.gray}88`,
                display: "flex",
                alignItems: "center",
                padding: "0 22px",
                gap: 14,
              }}
            >
              <Icon name="eye" size={26} color={C.gray} />
              <Bar w="70%" />
            </div>
            <Bar w="90%" color={`${C.teal}66`} />
            <Bar w="76%" />
            <Bar w="84%" />
          </TaskCard>
          <TaskCard at={r(102.2)} icon="mail" title="email">
            <Bar w="40%" color={`${C.white}88`} />
            <Bar w="94%" />
            <Bar w="88%" />
            <Bar w="72%" />
            <Bar w="50%" />
          </TaskCard>
          <TaskCard at={r(103.7)} icon="globe" title="book a flight">
            {FLIGHT.map((s, i) => {
              const at = r(104.0) + i * 9;
              const on = frame >= at;
              const bad = i === FLIGHT.length - 1 && fail;
              return (
                <div
                  key={s}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                    opacity: on ? 1 : 0.3,
                    fontFamily: F.mono,
                    fontSize: 26,
                    color: bad ? C.danger : C.white,
                  }}
                >
                  <Icon name={bad ? "cross" : on ? "check" : "clock"} size={30} color={bad ? C.danger : on ? C.teal : C.gray} strokeWidth={2} />
                  {s}
                </div>
              );
            })}
          </TaskCard>
        </div>
      </Phase>

      <Phase from={r(106.31)} to={r(114.41) + 12} style={{ flexDirection: "column", gap: 56 }}>
        <Reveal delay={r(106.6)}>
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <PersonGlyph size={120} color={LAYER_COLORS[1]} fill={0.8} />
            <div style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 3, color: C.gray }}>
              A FRIEND OUTSIDE TECH
            </div>
          </div>
        </Reveal>
        <WeekStrip at={r(108.2)} />
        <Chip delay={r(111.7)} size={36} solid>
          ✓ reasonable
        </Chip>
      </Phase>
    </AbsoluteFill>
  );
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** A week of days with the chatbot opened on just one of them. */
const WeekStrip: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", gap: 16 }}>
      {DAYS.map((d, i) => {
        const e = interpolate(frame, [at + i * 3, at + i * 3 + 10], [0, 1], { ...clamp, easing: EASE });
        const used = i === 4;
        return (
          <div
            key={d}
            style={{
              width: 170,
              height: 170,
              borderRadius: 20,
              opacity: e,
              translate: `0px ${(1 - e) * 14}px`,
              border: `1.5px solid ${used ? LAYER_COLORS[1] : `${C.gray}33`}`,
              background: used ? `${LAYER_COLORS[1]}33` : `${C.panel}66`,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: 20,
            }}
          >
            <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{d}</span>
            {used ? <Icon name="chat" size={52} color={C.white} strokeWidth={1.6} /> : null}
          </div>
        );
      })}
    </div>
  );
};

/** A headline card drifting right; once past the filter it greys and softens. */
const Headline: React.FC<{ at: number; lane: number; filterX: number; endX: number }> = ({ at, lane, filterX, endX }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 110], [0, 1], { ...clamp, easing: EASE_IO });
  const x = t * endX;
  const past = interpolate(x, [filterX - 40, filterX + 120], [0, 1], clamp);
  const o = interpolate(t, [0, 0.08, 0.9, 1], [0, 1, 1, 0.75], clamp);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: lane,
        width: 330,
        padding: "20px 22px",
        borderRadius: 16,
        background: C.bg,
        border: `1.5px solid ${mixHex(C.neon, C.gray, past)}88`,
        opacity: o * (1 - 0.45 * past),
        filter: `blur(${past * 2.2}px)`,
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 20,
            padding: "2px 10px",
            borderRadius: 6,
            background: mixHex(C.neon, C.gray, past),
            color: C.bg,
          }}
        >
          AI
        </span>
        <Bar w="70%" color={`${C.white}aa`} h={14} />
      </div>
      <Bar w="92%" />
      <Bar w="64%" />
    </div>
  );
};

/** The executive: a person whose calendar is all conversations. */
const ExecCard: React.FC<{ at: number; chipsAt: number; abstractAt?: number; compact?: boolean }> = ({
  at,
  chipsAt,
  abstractAt,
  compact,
}) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  const abs = abstractAt === undefined ? 0 : interpolate(frame, [abstractAt, abstractAt + 18], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: compact ? 560 : 900,
        padding: compact ? "36px 40px" : "48px 56px",
        borderRadius: 28,
        background: "rgba(26, 30, 35, 0.92)",
        border: `1.5px solid ${LAYER_COLORS[1]}aa`,
        opacity: e,
        translate: `0px ${(1 - e) * 24}px`,
        display: "flex",
        flexDirection: "column",
        gap: 30,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
        <PersonGlyph size={compact ? 96 : 130} color={C.white} fill={0.85} />
        <div>
          <div style={{ fontFamily: F.bold, fontSize: compact ? 40 : 56, color: C.white }}>professionals</div>
          <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 3, color: LAYER_COLORS[1], marginTop: 8 }}>
            SAME SHALLOW LAYER
          </div>
        </div>
      </div>
      {!compact ? <ChipRow items={["executives", "meetings all day", "people-facing roles"]} delay={chipsAt} stagger={8} size={26} justify="flex-start" /> : null}
      {compact ? (
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <div
            style={{
              width: 90,
              height: 90,
              borderRadius: 20,
              border: `2.5px ${abs > 0 ? "dashed" : "solid"} ${mixHex(C.neon, C.gray, abs)}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: 1 - 0.45 * abs,
              filter: `blur(${abs * 1.5}px)`,
            }}
          >
            <Icon name="sparkle" size={52} color={mixHex(C.neon, C.gray, abs)} />
          </div>
          <div style={{ fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: abs > 0.5 ? C.white : C.gray }}>
            {abs > 0.5 ? "ABSTRACT" : "THE IDEA OF AI"}
          </div>
        </div>
      ) : null}
    </div>
  );
};

/**
 * Professionals in the shallow layer: the executive first, then the news
 * about AI reaching them through a filter — headlines go in sharp and come
 * out grey and soft, and what is left of AI for them is a dashed outline.
 */
export const SecondHand: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const filterX = 640;
  const filterE = interpolate(frame, [r(123.7), r(124.3)], [0, 1], { ...clamp, easing: EASE });

  return (
    <AbsoluteFill>
      <Phase from={0} to={r(123.53)} style={{ flexDirection: "column", gap: 40 }}>
        <Reveal delay={r(114.6)} y={14}>
          <div style={{ fontFamily: F.bold, fontSize: 120, color: C.qwen, lineHeight: 1 }}>!</div>
        </Reveal>
        <ExecCard at={r(116.8)} chipsAt={r(120.0)} />
      </Phase>

      <Phase from={r(123.53)} to={r(130.39) + 12}>
        <div style={{ position: "relative", width: 1720, height: 560 }}>
          {[0, 1, 2, 3].map((i) => (
            <Headline key={i} at={r(123.7) + i * 16} lane={40 + (i % 3) * 170} filterX={filterX} endX={filterX + 260} />
          ))}
          {/* the filter: frosted glass the news has to pass through */}
          <div
            style={{
              position: "absolute",
              left: filterX,
              top: 0,
              width: 150,
              height: 560,
              borderRadius: 24,
              opacity: filterE,
              background: `linear-gradient(90deg, ${C.panel}cc, ${C.panel}66)`,
              border: `1.5px solid ${C.gray}66`,
              backdropFilter: "blur(6px)",
            }}
          >
            <div
              style={{
                position: "absolute",
                bottom: -54,
                left: -60,
                right: -60,
                textAlign: "center",
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 3,
                color: C.gray,
                opacity: interpolate(frame, [r(126.6), r(127.2)], [0, 1], clamp),
              }}
            >
              SECOND-HAND
            </div>
          </div>
          <div style={{ position: "absolute", right: 0, top: 90 }}>
            <ExecCard at={r(123.6)} chipsAt={r(123.6)} abstractAt={r(128.8)} compact />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

const TIERS = ["free", "paid", "frontier"];
const YEARS = ["2024", "2025", "2026"];

/** A labelled dial-like card: a heading and a row of options, one of them picked. */
const TrapCard: React.FC<{
  at: number;
  pickAt: number;
  icon: IconName;
  title: string;
  options: string[];
  pick: number;
  pickLabel: string;
}> = ({ at, pickAt, icon, title, options, pick, pickLabel }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  const p = interpolate(frame, [pickAt, pickAt + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 760,
        padding: "44px 48px",
        borderRadius: 28,
        background: "rgba(26, 30, 35, 0.92)",
        border: `1.5px solid ${C.teal}88`,
        opacity: e,
        translate: `0px ${(1 - e) * 26}px`,
        display: "flex",
        flexDirection: "column",
        gap: 36,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <Icon name={icon} size={54} color={C.neon} strokeWidth={1.7} />
        <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>{title}</span>
      </div>
      <div style={{ display: "flex", gap: 16 }}>
        {options.map((o, i) => {
          const on = i === pick ? p : 0;
          return (
            <div
              key={o}
              style={{
                flex: 1,
                padding: "20px 0",
                textAlign: "center",
                borderRadius: 16,
                border: `2px solid ${on > 0 ? C.qwen : `${C.gray}44`}`,
                background: on > 0 ? `${C.qwen}22` : "transparent",
                boxShadow: on > 0 ? glow(C.qwen, on * 0.7) : "none",
                fontFamily: F.mono,
                fontSize: 30,
                color: on > 0.5 ? C.white : C.gray,
              }}
            >
              {o}
            </div>
          );
        })}
      </div>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 3,
          color: C.qwen,
          opacity: p,
        }}
      >
        {pickLabel}
      </div>
    </div>
  );
};

/**
 * The trap, as two settings a person never noticed they had chosen: when they
 * last tried it and which tier — then Karpathy's own sentence about it.
 */
export const RecencyTier: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(139.59)} style={{ flexDirection: "column", gap: 60 }}>
        <Kicker delay={r(130.6)}>the trap · April 2026</Kicker>
        <div style={{ display: "flex", gap: 50 }}>
          <TrapCard
            at={r(134.0)}
            pickAt={r(137.2)}
            icon="clock"
            title="Recency"
            options={YEARS}
            pick={1}
            pickLabel="LAST TRIED: A YEAR AGO"
          />
          <TrapCard
            at={r(134.9)}
            pickAt={r(138.3)}
            icon="layers"
            title="Tier"
            options={TIERS}
            pick={0}
            pickLabel="VERSION TRIED: FREE"
          />
        </div>
      </Phase>

      <Phase from={r(139.59)} to={r(147.57) + 12} style={{ flexDirection: "column", gap: 48 }}>
        <Reveal delay={r(140.2)} y={12}>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <Logo name="openai" dir={LOGOS} size={60} plate delay={r(140.2)} />
            <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>ChatGPT</span>
            <Chip delay={r(140.6)} size={24} accent={LAYER_COLORS[1]}>
              free tier
            </Chip>
          </div>
        </Reveal>
        <QuoteBlock source="Andrej Karpathy · April 2026" delay={r(140.0)} size={54} maxWidth={1560}>
          I think a lot of people tried the free tier of ChatGPT somewhere last year and allowed it to inform
          their views on AI <span style={{ color: C.qwen }}>a little too much</span>.
        </QuoteBlock>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The whole funnel with the top two layers bracketed as 95% — then the
 * layers below fade to a dashed ghost: from up there, nothing below is
 * visible at all.
 */
export const ShallowEnd: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Funnel
        bands={layerBands()}
        {...FUNNEL}
        delay={0}
        stagger={4}
        focus={[0, 1]}
        focusAt={r(147.9)}
        dimOthers={0.45}
        bracket={{ from: 0, to: 1, label: "95%", sub: "the shallow end", at: r(148.6) }}
        fog={{ from: 2, at: r(152.3) }}
      />
    </AbsoluteFill>
  );
};
