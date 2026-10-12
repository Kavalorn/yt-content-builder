import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { ScenarioTracker } from "../components/ScenarioTracker";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type ThumbSpec = {
  word: string;
  accent: string;
  title: string;
  meta: string;
  length: string;
  boards: number;
};

/** The genre, not any real channel: invented titles in the voice these
 * videos actually use. */
const FEED: ThumbSpec[] = [
  { word: "4× 4090", accent: C.neon, title: "I built a 4× RTX 4090 AI server", meta: "1.4M views · 3 weeks ago", length: "21:08", boards: 2 },
  { word: "70B AT HOME", accent: C.qwen, title: "Running a 70B model in my basement", meta: "862K views · 1 month ago", length: "17:42", boards: 1 },
  { word: "NO CLOUD", accent: C.neon, title: "Why I cancelled every AI subscription", meta: "2.1M views · 2 months ago", length: "14:55", boards: 1 },
  { word: "$0 / MONTH", accent: C.qwen, title: "Free unlimited AI forever — local setup", meta: "903K views · 5 days ago", length: "12:31", boards: 2 },
  { word: "HOME LAB", accent: C.neon, title: "My AI home lab tour, 2026 edition", meta: "540K views · 1 week ago", length: "26:10", boards: 2 },
  { word: "8 GPUs", accent: C.qwen, title: "Is this the ultimate AI workstation?", meta: "1.1M views · 4 months ago", length: "11:04", boards: 1 },
];

const THUMB_W = 540;
const THUMB_H = 304;

const Thumb: React.FC<{ spec: ThumbSpec }> = ({ spec }) => (
  <div style={{ width: THUMB_W }}>
    <div
      style={{
        width: THUMB_W,
        height: THUMB_H,
        borderRadius: 16,
        overflow: "hidden",
        position: "relative",
        background: `radial-gradient(120% 90% at 85% 40%, ${spec.accent}2e, ${C.bgDeep} 70%)`,
        border: `1px solid ${C.panel}`,
        boxShadow: "0 24px 60px rgba(0,0,0,0.5)",
      }}
    >
      {Array.from({ length: spec.boards }).map((_, b) => (
        <GpuBoard
          key={b}
          width={250}
          accent={spec.accent}
          mem={10}
          style={{
            position: "absolute",
            right: 18 + b * 34,
            top: 70 + b * 70,
            opacity: b === 0 ? 1 : 0.85,
          }}
        />
      ))}
      <div
        style={{
          position: "absolute",
          left: 28,
          top: 34,
          width: 280,
          fontFamily: F.display,
          fontSize: 62,
          lineHeight: 0.98,
          color: C.white,
          textShadow: `0 4px 0 ${C.bgDeep}, ${textGlow(spec.accent, 0.7)}`,
        }}
      >
        {spec.word}
      </div>
      <div
        style={{
          position: "absolute",
          right: 14,
          bottom: 12,
          padding: "4px 10px",
          borderRadius: 6,
          background: "rgba(0,0,0,0.78)",
          fontFamily: F.mono,
          fontSize: 19,
          color: C.white,
        }}
      >
        {spec.length}
      </div>
    </div>
    <div style={{ display: "flex", gap: 16, marginTop: 16 }}>
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          flexShrink: 0,
          background: `linear-gradient(135deg, ${spec.accent}88, ${C.panel})`,
        }}
      />
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 25,
            color: C.white,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {spec.title}
        </div>
        <div style={{ fontFamily: F.regular, fontSize: 20, color: C.gray, marginTop: 4 }}>
          {spec.meta}
        </div>
      </div>
    </div>
  </div>
);

/**
 * The genre itself, as the feed the viewer has already scrolled past a dozen
 * times — then the one promise every one of those videos makes, pulled out on
 * top of it as the thing this film is going to test.
 */
export const HypeFeed: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(3, ${THUMB_W}px)`,
          columnGap: 34,
          rowGap: 40,
          opacity: interpolate(frame, [at(6.8), at(7.3)], [1, 0.2], clamp),
        }}
      >
        {FEED.map((spec, i) => (
          <Reveal key={spec.title} delay={at(0.4) + i * 7} y={40} duration={16}>
            <Thumb spec={spec} />
          </Reveal>
        ))}
      </div>

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <Reveal delay={at(6.8)} y={30} duration={14}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 30,
              padding: "38px 70px",
              borderRadius: 999,
              background: `${C.bg}f2`,
              border: `2px solid ${C.neon}`,
              boxShadow: glow(C.neon, 1.2),
            }}
          >
            <Icon name="gpu" size={84} color={C.neon} />
            <span
              style={{
                fontFamily: F.display,
                fontSize: 96,
                color: C.white,
                letterSpacing: 2,
                textShadow: textGlow(C.neon, 0.6),
              }}
            >
              OWN YOUR HARDWARE
            </span>
          </div>
        </Reveal>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const PARTS = ["2× RTX 4090", "CPU + board", "128 GB RAM", "1600 W PSU"];

/**
 * The reality, as a single number with nothing around it to soften it.
 * Amber is this film's colour for money leaving your account.
 */
export const TheBill: SceneComponent = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={0} accent={C.qwen}>
        One home AI rig
      </Kicker>
      <div style={{ height: 24 }} />
      <div
        style={{
          fontFamily: F.display,
          fontSize: 300,
          lineHeight: 1,
          color: C.qwen,
          textShadow: textGlow(C.qwen, 1.2),
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <CountUp to={7000} prefix="$" delay={2} duration={40} group />
      </div>
      <div
        style={{
          width: interpolate(frame, [10, 40], [0, 1100], { ...clamp, easing: EASE }),
          height: 4,
          marginTop: 18,
          background: C.danger,
          boxShadow: `0 0 18px ${C.danger}`,
        }}
      />
      <div style={{ height: 40 }} />
      <div style={{ display: "flex", gap: 22 }}>
        {PARTS.map((p, i) => (
          <Reveal key={p} delay={14 + i * 6} y={16}>
            <div
              style={{
                padding: "12px 26px",
                borderRadius: 999,
                border: `1px solid ${C.qwen}66`,
                background: `${C.qwen}12`,
                fontFamily: F.mono,
                fontSize: 28,
                color: C.white,
              }}
            >
              {p}
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const COLS = 20;
const ROWS = 5;
/** The three that survive — spread out so they read as individuals, not a
 * cluster. They become the three cards of the next scene. */
const SURVIVORS = [26, 52, 77];

const order = (i: number) => {
  const s = Math.sin(i * 78.233 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * "Almost everyone" drawn as everyone: a crowd of would-be builders that goes
 * red one by one, with exactly three left lit. Those three are the film's
 * three scenarios — the next scene picks them up.
 */
export const AlmostEveryone: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);
  const flip = interpolate(frame, [at(15.6), at(19.2)], [0, 1], clamp);
  const lightUp = interpolate(frame, [at(19.0), at(19.8)], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(14.3)}>Who a home lab pays off for</Kicker>
      <div style={{ height: 50 }} />
      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${COLS}, 62px)`,
          gap: 12,
        }}
      >
        {Array.from({ length: COLS * ROWS }).map((_, i) => {
          const survivor = SURVIVORS.includes(i);
          const flipped = !survivor && flip > order(i) * 0.92;
          const enter = interpolate(frame, [at(14.4) + (i % COLS) * 1.2, at(14.4) + (i % COLS) * 1.2 + 10], [0, 1], clamp);
          const color = survivor ? C.neon : flipped ? C.danger : C.gray;
          return (
            <div
              key={i}
              style={{
                width: 62,
                height: 62,
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: survivor
                  ? `${C.neon}${lightUp > 0.5 ? "30" : "14"}`
                  : flipped
                    ? `${C.danger}24`
                    : `${C.panel}aa`,
                border: `1px solid ${color}${survivor && lightUp > 0.5 ? "ff" : "55"}`,
                boxShadow: survivor && lightUp > 0.5 ? glow(C.neon, 0.9) : undefined,
                opacity: enter * (flipped ? 0.75 : 1),
              }}
            >
              <Icon name="user" size={34} color={color} />
            </div>
          );
        })}
      </div>
      <div style={{ height: 70 }} />
      <Reveal delay={at(19.6)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 40,
            fontFamily: F.display,
            fontSize: 84,
            letterSpacing: 2,
          }}
        >
          <span style={{ color: C.qwen, textShadow: textGlow(C.qwen, 0.6) }}>COST</span>
          <span style={{ color: C.danger, fontSize: 110 }}>&gt;</span>
          <span style={{ color: C.gray }}>RETURN</span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The hook that holds the viewer to the end: the three survivors from the
 * crowd become three sealed cards. Nothing is named yet — each act opens one.
 */
export const ThreeExceptions: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(23.3)}>The exceptions</Kicker>
      <div style={{ height: 30 }} />
      <Reveal delay={at(23.4)} y={20}>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 150,
            lineHeight: 1,
            color: C.neon,
            textShadow: textGlow(C.neon, 1),
            textAlign: "center",
          }}
        >
          3
        </div>
      </Reveal>
      <div style={{ height: 50 }} />
      <ScenarioTracker delay={at(24.4)} stagger={10} />
    </AbsoluteFill>
  );
};
