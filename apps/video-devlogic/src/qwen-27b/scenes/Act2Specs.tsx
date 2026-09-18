import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip } from "../../shared/Chip";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { CountUp } from "../../shared/Stat";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";
import {
  CONTEXT_SHORT,
  FLAGSHIP_PARAMS,
  LICENSE,
  MODEL,
  PARAMS,
  PREDECESSOR,
  SWE_BENCH,
} from "../numbers";

const DIR = "yt-video-qwen-3.8";

/**
 * Act 2 · What is actually confirmed.
 *
 * Everything on screen in this act is a figure the narration speaks — there is
 * no second source anywhere in this film, and `FACT-CHECK.md` explains why the
 * visuals are built to make that obvious rather than to paper over it. No
 * benchmark comparison is drawn next to 61.7, because no competitor's score was
 * ever read.
 */

/**
 * The act opens on a chapter beat rather than a chapter *scene*: the first
 * sentence runs 6.5 s, and a card held that long is 6.5 s of a still frame.
 * The second beat answers "why this size" with the only three parameter counts
 * the film ever states.
 */
export const SpecsOpen: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();
  const CUT = R(4.2);

  const marks = [
    { label: "7–8B", x: 0.1, accent: C.gray, note: "runs on anything" },
    { label: PARAMS, x: 0.46, accent: C.neon, note: "one card" },
    { label: FLAGSHIP_PARAMS, x: 0.9, accent: C.qwen, note: "a cluster" },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={CUT}>
        <ChapterCard index="01" title="Confirmed specs" kicker="Part" />
      </Beat>

      <Beat from={CUT} duration={off(7.8) - CUT}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 66,
          }}
        >
          <Title delay={2} size={62}>
            Why <span style={{ color: C.neon }}>this</span> size is the sweet
            spot
          </Title>

          <div style={{ position: "relative", width: 1320, height: 150 }}>
            <div
              style={{
                position: "absolute",
                top: 74,
                left: 0,
                height: 3,
                width: 1320,
                background: `linear-gradient(90deg, ${C.gray}33, ${C.gray}66)`,
              }}
            />
            {marks.map((m, i) => {
              const d = 10 + i * 8;
              const e = interpolate(frame, [d, d + 14], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              });
              const lit = m.accent === C.neon;
              return (
                <div
                  key={m.label}
                  style={{
                    position: "absolute",
                    left: m.x * 1320,
                    top: 0,
                    translate: "-50% 0px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 10,
                    opacity: e,
                  }}
                >
                  <div
                    style={{
                      fontFamily: F.bold,
                      fontSize: lit ? 62 : 42,
                      color: m.accent,
                      textShadow: lit ? textGlow(m.accent, 1.6) : undefined,
                      lineHeight: 1,
                    }}
                  >
                    {m.label}
                  </div>
                  <div
                    style={{
                      width: lit ? 4 : 2,
                      height: lit ? 34 : 22,
                      background: m.accent,
                      boxShadow: lit ? `0 0 14px ${m.accent}` : undefined,
                    }}
                  />
                  <Mono size={21} color={m.accent === C.neon ? C.white : C.gray}>
                    {m.note}
                  </Mono>
                </div>
              );
            })}
          </div>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/**
 * The name says 27B and the parameter count says 28 billion. Both are on the
 * card, unreconciled, because both are what the narration says — and because
 * the arithmetic two acts later runs on 28, not on 27.
 */
export const SpecSheet: SceneComponent = () => {
  const R = off;

  /**
   * `at` fills the sheet during the first sentence — the narration says the
   * spec sheet *arrived*, so an empty card sitting there for six seconds would
   * be contradicting the voice. `hi` is when a row lights neon, and those three
   * land on the words "28 billion", "dense" and "hybrid attention" in the
   * second sentence. Filling and emphasising are two different events here.
   */
  const rows: { k: string; v: string; at: number; hi?: number }[] = [
    { k: "Parameters", v: `${PARAMS} (28 billion)`, at: R(1.3), hi: R(6.0) },
    { k: "Architecture", v: "Dense", at: R(1.9), hi: R(7.4) },
    { k: "Attention", v: "Hybrid", at: R(2.5), hi: R(8.5) },
    { k: "Context", v: `${CONTEXT_SHORT} tokens, native`, at: R(3.1) },
    { k: "Licence", v: LICENSE, at: R(3.7) },
  ];

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
      }}
    >
      <Panel delay={R(0.3)} accent={C.neon} active width={1400} padding={56}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            paddingBottom: 26,
            borderBottom: `1px solid ${C.teal}44`,
          }}
        >
          <Logo name="qwen" dir={DIR} size={64} delay={R(0.5)} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: F.bold, fontSize: 48, color: C.white }}>
              {MODEL}
            </div>
            <Mono size={22} color={C.gray} delay={R(0.9)}>
              spec sheet · shipped with the weights
            </Mono>
          </div>
          <Chip delay={R(3.2)} accent={C.qwen} size={24}>
            over-delivered
          </Chip>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          {rows.map((row) => (
            <SpecRow key={row.k} k={row.k} v={row.v} at={row.at} hi={row.hi} />
          ))}
        </div>
      </Panel>
    </AbsoluteFill>
  );
};

const SpecRow: React.FC<{
  k: string;
  v: string;
  at: number;
  hi?: number;
}> = ({ k, v, at, hi }) => {
  const frame = useCurrentFrame();
  const lit =
    hi === undefined
      ? 0
      : interpolate(frame, [hi, hi + 10], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  return (
    <Reveal delay={at} y={14} duration={12}>
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          padding: "22px 18px",
          borderRadius: 10,
          borderBottom: `1px solid ${C.panel}`,
          background: `rgba(21,242,214,${0.07 * lit})`,
        }}
      >
        <span
          style={{
            fontFamily: F.regular,
            fontSize: 30,
            letterSpacing: 5,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          {k}
        </span>
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 42,
            color: lit > 0 ? C.neon : C.white,
            opacity: lit > 0 ? 0.55 + lit * 0.45 : 1,
            textShadow: lit > 0.5 ? textGlow(C.neon) : undefined,
          }}
        >
          {v}
        </span>
      </div>
    </Reveal>
  );
};

/**
 * The picture the entire VRAM act depends on. Dense: every cell lit, every one
 * of them resident. MoE: a scattered few lit and the rest hollow, free to sit
 * somewhere that is not your GPU. Nothing here is a failure, so nothing here is
 * red — the amber is "someone else's residency rule", the same amber the
 * flagship wears.
 */
export const DenseVsMoE: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 54,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.neon}>
        Why the architecture decides your VRAM bill
      </Kicker>
      <SplitCompare
        delay={R(0.6)}
        gap={120}
        left={
          <ExpertGrid
            mode="dense"
            cols={9}
            rows={5}
            cell={50}
            gap={10}
            accent={C.neon}
            label="Dense · 28B"
            sub="Every parameter resident, all the time"
            delay={R(1.0)}
            stagger={0.5}
          />
        }
        right={
          <ExpertGrid
            mode="moe"
            cols={9}
            rows={5}
            cell={50}
            gap={10}
            active={12}
            accent={C.qwen}
            label="Mixture of Experts"
            sub="Inactive experts can sit off-card"
            delay={R(3.4)}
            stagger={0.5}
          />
        }
      />
    </AbsoluteFill>
  );
};

/** Lineage. The predecessor stays on screen but dimmed — it is the reason the
 * community already trusts this size, not a thing being replaced. */
export const Predecessor: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 56,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
        <Panel
          delay={R(0.4)}
          accent={C.gray}
          width={520}
          padding={44}
          style={{ gap: 18, opacity: 0.8 }}
        >
          <Mono size={21} color={C.gray} delay={R(0.5)} style={{ letterSpacing: 5 }}>
            PREDECESSOR
          </Mono>
          <div style={{ fontFamily: F.bold, fontSize: 52, color: C.white }}>
            {PREDECESSOR}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            <Chip delay={R(4.2)} accent={C.gray} size={22}>
              local coding
            </Chip>
            <Chip delay={R(5.6)} accent={C.gray} size={22}>
              autonomous agents
            </Chip>
          </div>
          <Sub delay={R(2.4)} size={24} align="left" style={{ maxWidth: 430 }}>
            Already a community favourite — punching above its weight class
          </Sub>
        </Panel>

        <div
          style={{
            fontFamily: F.bold,
            fontSize: 70,
            color: C.neon,
            opacity: interpolate(frame, [R(9.4), R(9.9)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
            textShadow: textGlow(C.neon),
          }}
        >
          →
        </div>

        <Panel
          delay={R(9.6)}
          accent={C.neon}
          active
          width={520}
          padding={44}
          style={{ gap: 18 }}
        >
          <Mono size={21} color={C.neon} delay={R(9.7)} style={{ letterSpacing: 5 }}>
            NOW
          </Mono>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 52,
              color: C.neon,
              textShadow: textGlow(C.neon),
            }}
          >
            {MODEL}
          </div>
          <Sub delay={R(10.0)} size={24} align="left" style={{ maxWidth: 430 }}>
            Same weight class, new senses
          </Sub>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/**
 * Two input lanes converging on one model. `FlowChain` is linear and cannot
 * merge, and the merge *is* the news here: the image lane is new, and it lands
 * in the same model rather than beside it.
 */
export const VisionEncoder: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();

  const lane = (y: number, accent: string, at: number) => {
    const draw = interpolate(frame, [at, at + 20], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    return (
      <path
        d={`M 300 ${y} C 400 ${y}, 420 130, 520 130`}
        fill="none"
        stroke={accent}
        strokeWidth={7}
        strokeLinecap="round"
        strokeDasharray={340}
        strokeDashoffset={340 * (1 - draw)}
        style={{ filter: `drop-shadow(0 0 9px ${accent}99)` }}
      />
    );
  };

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 44,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.neon}>
        Native multimodal, out of the box
      </Kicker>

      <div style={{ position: "relative", width: 1400, height: 260 }}>
        <svg width={1400} height={260} style={{ position: "absolute", inset: 0 }}>
          {lane(60, C.gray, R(1.2))}
          {lane(200, C.neon, R(6.4))}
          <path
            d="M 900 130 L 1040 130"
            fill="none"
            stroke={C.neon}
            strokeWidth={7}
            strokeLinecap="round"
            strokeDasharray={140}
            strokeDashoffset={
              140 *
              (1 -
                interpolate(frame, [R(9.6), R(10.4)], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                }))
            }
            style={{ filter: `drop-shadow(0 0 9px ${C.neon}99)` }}
          />
        </svg>

        <InputPill
          x={0}
          y={20}
          icon="cpu"
          label="Text"
          accent={C.gray}
          delay={R(0.8)}
        />
        <InputPill
          x={0}
          y={160}
          icon="target"
          label="Images"
          accent={C.neon}
          delay={R(6.0)}
          badge="new"
        />

        <div
          style={{
            position: "absolute",
            left: 520,
            top: 62,
            width: 380,
            padding: "26px 30px",
            borderRadius: 18,
            border: `1px solid ${C.neon}`,
            background: `linear-gradient(160deg, rgba(42,50,58,0.96), rgba(26,30,35,0.94))`,
            boxShadow: glow(C.neon, 1.2),
            textAlign: "center",
            opacity: interpolate(frame, [R(0.4), R(1.2)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 36, color: C.neon }}>
            {MODEL}
          </div>
          <Mono size={20} color={C.gray} delay={R(0.6)}>
            one model · one process
          </Mono>
        </div>

        <div
          style={{
            position: "absolute",
            left: 1060,
            top: 84,
            opacity: interpolate(frame, [R(10.2), R(10.9)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>
            Reasoning
          </div>
          <Mono size={20} color={C.gray}>
            over both
          </Mono>
        </div>
      </div>

      <Reveal delay={R(13.4)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "18px 38px",
            borderRadius: 999,
            border: `1px solid ${C.neon}`,
            background: `${C.neon}12`,
          }}
        >
          <Icon name="lock" size={34} color={C.neon} />
          <div style={{ fontFamily: F.bold, fontSize: 36, color: C.neon }}>
            Still entirely self-hostable
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

const InputPill: React.FC<{
  x: number;
  y: number;
  icon: "cpu" | "target";
  label: string;
  accent: string;
  delay: number;
  badge?: string;
}> = ({ x, y, icon, label, accent, delay, badge }) => (
  <div style={{ position: "absolute", left: x, top: y }}>
    <Reveal delay={delay} x={-18} y={0}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          padding: "18px 30px",
          borderRadius: 14,
          border: `1px solid ${accent}66`,
          background: `${accent}12`,
          width: 260,
        }}
      >
        <Icon name={icon} size={38} color={accent} />
        <span style={{ fontFamily: F.bold, fontSize: 32, color: accent }}>
          {label}
        </span>
        {badge ? (
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 16,
              letterSpacing: 2,
              padding: "4px 10px",
              borderRadius: 999,
              background: accent,
              color: C.bg,
            }}
          >
            {badge}
          </span>
        ) : null}
      </div>
    </Reveal>
  </div>
);

/**
 * One number, no comparison bar. The narration attributes it to the model card
 * and so does the caption — echoing the voice's own sourcing is allowed;
 * inventing a leaderboard next to it is not.
 */
export const SweBench: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 22,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.neon}>
        SWE-bench Pro
      </Kicker>
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 300,
          lineHeight: 1,
          color: C.neon,
          textShadow: textGlow(C.neon, 2.2),
        }}
      >
        {/* A long climb rather than a late snap: the figure is on screen and
            moving from the first second, and lands on the word "61.7". A
            `CountUp` that has not started yet renders a static 0, which is four
            dead seconds in the middle of the act's payoff. */}
        <CountUp to={SWE_BENCH} decimals={1} delay={R(0.9)} duration={R(5.3) - R(0.9)} />
      </div>
      <Mono delay={R(5.0)} size={26} color={C.gray} style={{ letterSpacing: 6 }}>
        AS PUBLISHED ON THE MODEL CARD
      </Mono>
      <Reveal delay={R(7.0)} y={20}>
        <Sub size={34} style={{ maxWidth: 1180 }}>
          Software-engineering tasks, at a footprint that fits on one card
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Near-frontier capability, minus the building it usually needs. */
export const NearFrontier: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
      }}
    >
      <SplitCompare
        delay={R(0.3)}
        gap={90}
        left={
          <Panel
            delay={R(0.4)}
            accent={C.neon}
            active
            width={560}
            padding={52}
            style={{ alignItems: "center", gap: 24 }}
          >
            <Icon name="sparkle" size={80} color={C.neon} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 46,
                color: C.neon,
                textAlign: "center",
                lineHeight: 1.15,
                textShadow: textGlow(C.neon),
              }}
            >
              Near-frontier reasoning
            </div>
          </Panel>
        }
        right={
          <Panel
            delay={R(2.6)}
            accent={C.gray}
            width={560}
            padding={52}
            style={{ alignItems: "center", gap: 24, opacity: 0.75 }}
          >
            <Icon name="server" size={80} color={C.gray} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 46,
                color: C.gray,
                textAlign: "center",
                lineHeight: 1.15,
                textDecoration: "line-through",
                textDecorationThickness: 3,
              }}
            >
              A data centre
            </div>
          </Panel>
        }
      />
    </AbsoluteFill>
  );
};

/** The licence as three rights, each landing on its own clause. */
export const ApacheTwo: SceneComponent = () => {
  const R = off;
  const rights = [
    { label: "Modify it", at: R(6.9) },
    { label: "Fine-tune on private code", at: R(8.3) },
    { label: "Redistribute it", at: R(10.4) },
  ];

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 58,
      }}
    >
      <Reveal delay={R(0.3)} y={22}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            padding: "24px 52px",
            borderRadius: 18,
            border: `1px solid ${C.neon}`,
            background: `${C.neon}10`,
            boxShadow: glow(C.neon, 1.3),
          }}
        >
          <Logo name="apache" dir={DIR} size={62} delay={R(0.4)} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 66,
              color: C.neon,
              textShadow: textGlow(C.neon),
            }}
          >
            {LICENSE}
          </div>
        </div>
      </Reveal>

      <Mono delay={R(2.4)} size={30} color={C.gray} style={{ letterSpacing: 6 }}>
        NO COMMERCIAL TRAPS DOWN THE LINE
      </Mono>

      <div style={{ display: "flex", gap: 30 }}>
        {rights.map((r) => (
          <Panel
            key={r.label}
            delay={r.at}
            accent={C.neon}
            active
            width={400}
            padding={40}
            style={{ alignItems: "center", gap: 20 }}
          >
            <Icon name="check" size={54} color={C.neon} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 34,
                color: C.white,
                textAlign: "center",
                lineHeight: 1.2,
              }}
            >
              {r.label}
            </div>
          </Panel>
        ))}
      </div>
    </AbsoluteFill>
  );
};
