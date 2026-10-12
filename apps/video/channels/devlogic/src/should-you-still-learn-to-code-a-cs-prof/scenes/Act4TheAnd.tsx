import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { LevelGauges } from "../../shared/LevelGauges";
import { PhoneFrame } from "../../shared/PhoneFrame";
import { QuoteBlock } from "../../shared/QuoteBlock";
import { Reveal } from "../../shared/Reveal";
import { Terminal } from "../../shared/Terminal";
import { Kicker } from "../../shared/Type";
import { C, EASE, F, glow, useEnter } from "../../shared/theme";
import { YesAndMark } from "../components/YesAnd";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GEN = C.qwen;

const ChangeBar: React.FC<{ label: string; tag: string; width: number; thick: number; color: string; dashed?: boolean; at: number }> = ({
  label,
  tag,
  width,
  thick,
  color,
  dashed,
  at,
}) => {
  const frame = useCurrentFrame();
  const grow = interpolate(frame, [at, at + 24], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 30, opacity: interpolate(grow, [0, 0.1], [0, 1], clamp) }}>
      <span style={{ width: 300, textAlign: "right", fontFamily: F.bold, fontSize: 38, color: C.white }}>{label}</span>
      <div
        style={{
          width: width * grow,
          height: thick,
          borderRadius: 10,
          border: dashed ? `3px dashed ${color}` : "none",
          background: dashed ? "transparent" : `linear-gradient(90deg, ${C.teal}, ${color})`,
          boxShadow: dashed ? "none" : glow(color, 0.8),
        }}
      />
      <span style={{ fontFamily: F.mono, fontSize: 28, color, opacity: interpolate(grow, [0.7, 1], [0, 1], clamp) }}>{tag}</span>
    </div>
  );
};

/**
 * The turn to AND, and how big he thinks the change is: shorter than the
 * hype, but drawn thicker — less dramatic, more fundamental.
 */
export const WillChange: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 80 }}>
      <YesAndMark slotsAt={0} yesAt={0} andAt={0} lockAt={0} dimYesAt={0} openAt={r(214.7)} size={110} />
      <div style={{ display: "flex", flexDirection: "column", gap: 40, alignItems: "flex-start" }}>
        <Reveal delay={r(216.0)} y={12}>
          <div style={{ marginLeft: 330, fontFamily: F.mono, fontSize: 24, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
            change to programming
          </div>
        </Reveal>
        <ChangeBar label="Some claim" tag="dramatic" width={1000} thick={30} color={C.gray} dashed at={r(218.5)} />
        <ChangeBar label="His view" tag="fundamental" width={620} thick={64} color={C.neon} at={r(220.0)} />
      </div>
    </AbsoluteFill>
  );
};

const Badge: React.FC<{ n: string; at: number }> = ({ n, at }) => {
  const e = useEnter(at, 12);
  return (
    <div
      style={{
        width: 64,
        height: 64,
        borderRadius: 32,
        background: C.neon,
        color: C.bgDeep,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.display,
        fontSize: 40,
        boxShadow: glow(C.neon, 1),
        opacity: e,
      }}
    >
      {n}
    </div>
  );
};

/**
 * The skill board. Raw coding slips — relative, never to zero — and the three
 * skills it hands value to rise. "Too bad" is his own two words, pinned to
 * the gauge that dropped.
 */
export const SkillBoard: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <div style={{ width: 300, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 12 }}>
          <Reveal delay={r(225.7)} y={12}>
            <div
              style={{
                padding: "16px 24px",
                borderRadius: "18px 18px 4px 18px",
                background: C.panelSoft,
                border: `1px solid ${C.gray}66`,
                fontFamily: F.bold,
                fontSize: 40,
                color: C.white,
              }}
            >
              “Too bad.”
            </div>
          </Reveal>
          <Reveal delay={r(227.1)} y={10}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: F.mono, fontSize: 22, color: C.gray }}>
              <Icon name="keyboard" size={30} color={C.gray} />
              he enjoys the craft
            </div>
          </Reveal>
        </div>
        <LevelGauges
          delay={r(222.9)}
          title="relative value"
          width={1100}
          height={560}
          gauges={[
            { label: "Writing code", icon: "keyboard", accent: C.gray },
            { label: "Clear writing", icon: "file" },
            { label: "Business", icon: "dollar" },
            { label: "Architecture", icon: "layers" },
          ]}
          states={[
            [0.82, 0.48, 0.48, 0.48],
            [0.62, 0.48, 0.48, 0.48],
            [0.62, 0.64, 0.62, 0.64],
            [0.62, 0.8, 0.62, 0.64],
          ]}
          at={[r(223.4), r(228.9), r(232.8)]}
        />
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <Badge n="1" at={r(232.6)} />
        <Reveal delay={r(232.9)} y={10}>
          <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>Clear writing & thinking</span>
        </Reveal>
        {[
          { icon: "cpu" as IconName, label: "for models", at: r(234.0) },
          { icon: "users" as IconName, label: "for people", at: r(234.7) },
        ].map((c) => (
          <Reveal key={c.label} delay={c.at} y={10}>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 20px",
                borderRadius: 999,
                border: `1px solid ${C.neon}88`,
                background: `${C.neon}12`,
                fontFamily: F.mono,
                fontSize: 24,
                color: C.neon,
              }}
            >
              <Icon name={c.icon} size={28} color={C.neon} />
              {c.label}
            </span>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Claim: React.FC<{ who: string; icon: IconName; text: string; at: number; strikeAt: number; flip?: boolean }> = ({
  who,
  icon,
  text,
  at,
  strikeAt,
  flip,
}) => {
  const frame = useCurrentFrame();
  const enter = useEnter(at, 14);
  const strike = interpolate(frame, [strikeAt, strikeAt + 12], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        width: 680,
        display: "flex",
        flexDirection: "column",
        alignItems: flip ? "flex-end" : "flex-start",
        gap: 22,
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16, flexDirection: flip ? "row-reverse" : "row" }}>
        <div
          style={{
            width: 84,
            height: 84,
            borderRadius: 42,
            background: C.panel,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name={icon} size={46} color={C.white} />
        </div>
        <span style={{ fontFamily: F.bold, fontSize: 36, color: C.gray }}>{who}</span>
      </div>
      <div
        style={{
          position: "relative",
          padding: "28px 36px",
          borderRadius: flip ? "24px 4px 24px 24px" : "4px 24px 24px 24px",
          background: C.panelSoft,
          border: `1px solid ${strike > 0.5 ? C.danger : C.gray}66`,
          fontFamily: F.bold,
          fontSize: 48,
          color: C.white,
          opacity: 1 - strike * 0.45,
        }}
      >
        “Great, {text}”
        <div
          style={{
            position: "absolute",
            left: 20,
            right: 20,
            top: "50%",
            height: 6,
            borderRadius: 3,
            background: C.danger,
            boxShadow: glow(C.danger, 0.8),
            scale: `${strike} 1`,
            transformOrigin: flip ? "right center" : "left center",
          }}
        />
      </div>
    </div>
  );
};

/**
 * Two mirrored claims, each wishing the other side away, both struck — and
 * what AI frees you to do instead: get closer to the problem itself.
 */
export const Business: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const real = useEnter(r(248.6), 16);
  const wire = interpolate(frame, [r(248.6), r(249.6)], [0, 1], { ...clamp, easing: EASE });
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 120, top: 110, display: "flex", alignItems: "center", gap: 20 }}>
        <Badge n="2" at={r(236.0)} />
        <Kicker delay={r(236.2)}>Understand the business</Kicker>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, top: 250, display: "flex", justifyContent: "space-between" }}>
        <Claim who="Business side" icon="dollar" text="no more programmers." at={r(238.8)} strikeAt={r(246.7)} />
        <Claim who="Programmer" icon="code" text="no more business people." at={r(242.7)} strikeAt={r(247.1)} flip />
      </div>
      <Reveal delay={r(247.4)} y={10} style={{ position: "absolute", left: 0, right: 0, top: 560, textAlign: "center" }}>
        <span style={{ fontFamily: F.mono, fontSize: 30, letterSpacing: 4, color: C.danger, textTransform: "uppercase" }}>
          both short-sighted
        </span>
      </Reveal>
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {[400, 1520].map((x) => (
          <path
            key={x}
            d={`M ${x} 640 C ${x} 760, 960 700, 960 790`}
            fill="none"
            stroke={C.neon}
            strokeWidth={3}
            strokeDasharray={700}
            strokeDashoffset={700 * (1 - wire)}
          />
        ))}
      </svg>
      <div
        style={{
          position: "absolute",
          left: 960,
          top: 870,
          translate: "-50% -50%",
          display: "flex",
          alignItems: "center",
          gap: 20,
          padding: "22px 40px",
          borderRadius: 18,
          background: `${C.bgDeep}EE`,
          border: `2px solid ${C.neon}`,
          boxShadow: glow(C.neon, 0.9),
          opacity: real,
        }}
      >
        <Icon name="target" size={56} color={C.neon} />
        <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>the real problem</span>
      </div>
    </AbsoluteFill>
  );
};

const BRICKS = 16;
const BRICK_W = 70;
const BRICK_GAP = 10;
const ROW_W = BRICKS * BRICK_W + (BRICKS - 1) * BRICK_GAP;
const TIERS = [
  { y: 330, blocks: 1, w: 460, label: "system" },
  { y: 470, blocks: 2, w: 380, label: "services" },
  { y: 610, blocks: 4, w: 260, label: "modules" },
];

const Brick: React.FC<{ i: number; r: (t: number) => number }> = ({ i, r }) => {
  const frame = useCurrentFrame();
  const enter = useEnter(r(257.9) + i * 2, 10);
  const better = interpolate(frame, [r(259.8) + i * 2, r(259.8) + i * 2 + 12], [0, 1], { ...clamp, easing: EASE });
  const handed = interpolate(frame, [r(267.6) + i * 1.5, r(267.6) + i * 1.5 + 10], [0, 1], clamp);
  const tilt = (((i * 37) % 11) - 5) * 1.6 * (1 - better);
  const color = handed > 0.5 ? GEN : better > 0.5 ? C.neon : C.danger;
  return (
    <div
      style={{
        width: BRICK_W,
        height: 46,
        boxSizing: "border-box",
        borderRadius: 6,
        border: `2px ${handed > 0.5 ? "dashed" : "solid"} ${color}`,
        background: handed > 0.5 ? "transparent" : `${color}33`,
        rotate: `${tilt}deg`,
        translate: `0px ${(1 - enter) * 20 + (1 - better) * ((i * 13) % 7)}px`,
        opacity: enter,
      }}
    />
  );
};

/**
 * Architecture as what stands on small parts. The bricks are built badly, then
 * better; handed to AI, they turn hollow and the structure above them loses
 * its footing — the "instincts" have nothing to grow from.
 */
export const Architecture: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const hollow = interpolate(frame, [r(268.4), r(269.6)], [0, 1], { ...clamp, easing: EASE });
  const ask = useEnter(r(269.8), 14);
  const handed = frame >= r(267.6);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 120, top: 110, display: "flex", alignItems: "center", gap: 20 }}>
        <Badge n="3" at={r(252.1)} />
        <Kicker delay={r(252.3)}>Architecture</Kicker>
      </div>

      {TIERS.map((t, ti) => {
        const total = t.blocks * t.w + (t.blocks - 1) * 20;
        return (
          <div key={t.label} style={{ position: "absolute", left: 960 - total / 2, top: t.y, display: "flex", gap: 20 }}>
            {Array.from({ length: t.blocks }).map((_, bi) => (
              <Reveal key={bi} delay={r(253.8) + ti * 10 + bi * 3} y={-14}>
                <div
                  style={{
                    width: t.w,
                    height: 110,
                    boxSizing: "border-box",
                    borderRadius: 12,
                    border: `2px ${hollow > 0.5 ? "dashed" : "solid"} ${C.teal}`,
                    background: `${C.teal}${hollow > 0.5 ? "08" : "33"}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: F.mono,
                    fontSize: 26,
                    color: C.white,
                    opacity: 1 - hollow * 0.65,
                  }}
                >
                  {t.label}
                </div>
              </Reveal>
            ))}
          </div>
        );
      })}

      <div style={{ position: "absolute", left: 960 - ROW_W / 2, top: 760, display: "flex", gap: BRICK_GAP }}>
        {Array.from({ length: BRICKS }).map((_, i) => (
          <Brick key={i} i={i} r={r} />
        ))}
      </div>
      <Reveal delay={r(258.4)} y={8} style={{ position: "absolute", left: 0, right: 0, top: 840, textAlign: "center" }}>
        <span style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 2, color: handed ? GEN : C.gray }}>
          {handed ? "small parts · handed to AI" : "small parts · built by hand"}
        </span>
      </Reveal>

      <Reveal delay={r(262.6)} y={10} style={{ position: "absolute", right: 120, top: 120 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {["bad coder", "bad architect"].map((l, i) => (
            <React.Fragment key={l}>
              {i === 1 ? <span style={{ fontFamily: F.bold, fontSize: 34, color: C.danger }}>→</span> : null}
              <span
                style={{
                  padding: "10px 20px",
                  borderRadius: 10,
                  border: `1px solid ${C.danger}88`,
                  background: `${C.danger}14`,
                  fontFamily: F.mono,
                  fontSize: 26,
                  color: C.white,
                }}
              >
                {l}
              </span>
            </React.Fragment>
          ))}
        </div>
      </Reveal>

      <div
        style={{
          position: "absolute",
          left: 960 + TIERS[0].w / 2 + 40,
          top: TIERS[0].y + 55,
          translate: "0px -50%",
          display: "flex",
          alignItems: "center",
          gap: 14,
          opacity: ask,
        }}
      >
        <div
          style={{
            width: 70,
            height: 70,
            borderRadius: 35,
            border: `2px solid ${GEN}`,
            background: `${GEN}1A`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: F.bold,
            fontSize: 44,
            color: GEN,
          }}
        >
          ?
        </div>
        <span style={{ fontFamily: F.mono, fontSize: 28, color: GEN }}>instincts</span>
      </div>
    </AbsoluteFill>
  );
};

const FEED = [C.teal, GEN, C.danger, C.neon, C.gray, C.teal, GEN, C.neon];

const Feed: React.FC<{ from: number }> = ({ from }) => {
  const frame = useCurrentFrame();
  const scroll = Math.max(0, frame - from) * 7;
  const cardH = 230;
  const loop = FEED.length * cardH;
  return (
    <div style={{ position: "relative", width: "100%", height: 560, overflow: "hidden", borderRadius: 18 }}>
      <div style={{ translate: `0px ${-(scroll % loop)}px` }}>
        {[...FEED, ...FEED, ...FEED].map((c, i) => (
          <div key={i} style={{ height: cardH - 16, marginBottom: 16, borderRadius: 14, background: `${c}33`, padding: 14, boxSizing: "border-box" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 34, height: 34, borderRadius: 17, background: c }} />
              <div style={{ width: 110, height: 10, borderRadius: 5, background: `${C.white}55` }} />
            </div>
            <div style={{ marginTop: 14, height: 130, borderRadius: 10, background: `${c}55` }} />
          </div>
        ))}
      </div>
    </div>
  );
};

/**
 * Seniors: good spot, one danger. A prompt goes out, and the wait becomes an
 * endless feed. His own line closes it — said against himself.
 */
export const BrainRot: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const phone = useEnter(r(276.4), 16);
  const elapsed = Math.max(0, Math.floor((frame - r(276.0)) / 30));
  const rot = useEnter(r(277.4), 14);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 120, right: 120, top: 150, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <Reveal delay={r(271.7)} y={18}>
          <div
            style={{
              width: 440,
              padding: 40,
              boxSizing: "border-box",
              borderRadius: 20,
              background: C.panelSoft,
              border: `1px solid ${C.neon}66`,
              display: "flex",
              flexDirection: "column",
              gap: 20,
            }}
          >
            <Icon name="user" size={70} color={C.neon} />
            <span style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>Senior</span>
            <span style={{ display: "flex", alignItems: "center", gap: 12, fontFamily: F.regular, fontSize: 28, color: C.gray }}>
              <Icon name="eye" size={34} color={C.neon} />
              knows good code
            </span>
          </div>
        </Reveal>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <Terminal title="agent" lines={["refactor the auth module"]} delay={r(275.2)} typeAt={r(275.4)} cps={30} width={620} fontSize={26} />
          <Reveal delay={r(276.0)} y={10}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: F.mono, fontSize: 28, color: GEN }}>
              <Icon name="clock" size={34} color={GEN} />
              agent running · {String(Math.floor(elapsed / 60)).padStart(2, "0")}:{String(elapsed % 60).padStart(2, "0")}
            </div>
          </Reveal>
          <div
            style={{
              alignSelf: "flex-start",
              padding: "10px 22px",
              borderRadius: 999,
              border: `1px solid ${C.danger}`,
              background: `${C.danger}18`,
              fontFamily: F.bold,
              fontSize: 32,
              color: C.danger,
              opacity: rot,
            }}
          >
            brain rot
          </div>
        </div>

        <div style={{ opacity: phone, translate: `0px ${(1 - phone) * 30}px` }}>
          <PhoneFrame width={320} accent={C.danger} lit={0.5}>
            <Feed from={r(276.8)} />
          </PhoneFrame>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 110, display: "flex", justifyContent: "center" }}>
        <QuoteBlock delay={r(283.5)} source="Carson Gross" size={48}>
          Ask me how I know.
        </QuoteBlock>
      </div>
    </AbsoluteFill>
  );
};

const USES = [
  { label: "Regular expressions", at: 286.5 },
  { label: "CSS", at: 287.5 },
  { label: "Throwaway demos", at: 288.4 },
  { label: "Test suggestions", at: 289.4 },
];

/** His own split: four bounded jobs he hands to a model, and the one he never does. */
export const HisSplit: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 120 }}>
      <div style={{ width: 720, display: "flex", flexDirection: "column", gap: 24 }}>
        <Reveal delay={r(285.7)} y={12}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 10 }}>
            <Icon name="check" size={46} color={C.neon} />
            <span style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 3, color: C.neon, textTransform: "uppercase" }}>
              models for
            </span>
          </div>
        </Reveal>
        {USES.map((u) => (
          <Reveal key={u.label} delay={r(u.at)} y={14}>
            <div
              style={{
                padding: "22px 32px",
                borderRadius: 14,
                background: C.panelSoft,
                border: `1px solid ${C.neon}55`,
                fontFamily: F.bold,
                fontSize: 44,
                color: C.white,
              }}
            >
              {u.label}
            </div>
          </Reveal>
        ))}
      </div>
      <div style={{ width: 2, height: 620, background: `${C.gray}33` }} />
      <div style={{ width: 760, display: "flex", flexDirection: "column", gap: 40 }}>
        <Reveal delay={r(291.8)} y={12}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <Icon name="cross" size={46} color={C.danger} />
            <span style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 3, color: C.danger, textTransform: "uppercase" }}>
              never
            </span>
          </div>
        </Reveal>
        <QuoteBlock delay={r(292.0)} source="Carson Gross" size={50} maxWidth={760}>
          I never let LLMs design the APIs to the systems I am building.
        </QuoteBlock>
      </div>
    </AbsoluteFill>
  );
};
