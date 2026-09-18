import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { ChipRow } from "../../shared/Chip";
import { Icon } from "../../shared/Icons";
import { MemoryStack } from "../../shared/MemoryStack";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";
import {
  CLASS_Q4,
  CONTEXT_LONG,
  CONTEXT_SHORT,
  Q4_GB_HIGH,
  Q4_GB_LOW,
} from "../numbers";

/**
 * Act 4 · The KV cache trap.
 *
 * Act 3 taught the viewer to read a `MemoryStack`: a fixed ceiling, a bar
 * against it, hatched red past it. This act does nothing but put a second
 * segment on that same track — which is why it needs no new vocabulary and why
 * the overflow reads instantly.
 *
 * The KV cache has no number anywhere in this act, because the narration never
 * gives one and because "it has no fixed size" is the actual point. Its
 * segments carry a `display` override and the track carries a `schematic`
 * caption, the same honesty device the drift curve uses in `tts-drift`. The one
 * quantity that *is* stated — "can easily double its total memory footprint" —
 * gets drawn at exactly 1:1 against the weights in `DoubleFootprint`.
 */

export const HalfTheBattle: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();
  const B2 = R(4.3);
  const B3 = R(9.88);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={B2}>
        <ChapterCard index="03" title="The hidden trap" kicker="Part" />
      </Beat>

      <Beat from={B2} duration={B3 - B2}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 46,
          }}
        >
          <Title delay={2} size={62}>
            Weights are only <span style={{ color: C.neon }}>half</span> the
            battle
          </Title>
          <div
            style={{
              display: "flex",
              width: 1200,
              height: 96,
              borderRadius: 14,
              overflow: "hidden",
              border: `1px solid ${C.teal}44`,
            }}
          >
            <div
              style={{
                width: `${interpolate(frame, [10, 28], [0, 50], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: EASE,
                })}%`,
                background: `linear-gradient(90deg, ${C.neon}55, ${C.neon})`,
                display: "flex",
                alignItems: "center",
                paddingLeft: 30,
                fontFamily: F.bold,
                fontSize: 34,
                color: C.bg,
                whiteSpace: "nowrap",
              }}
            >
              What you calculated
            </div>
            <div
              style={{
                flex: 1,
                background: `repeating-linear-gradient(135deg, ${C.gray}22 0 10px, transparent 10px 20px)`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.bold,
                fontSize: 44,
                color: C.gray,
                opacity: interpolate(frame, [30, 44], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                }),
              }}
            >
              ?
            </div>
          </div>
        </div>
      </Beat>

      <Beat from={B3} duration={off(16.42) - B3}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 44,
          }}
        >
          <Kicker delay={2} accent={C.neon}>
            The floor, and what stacks on it
          </Kicker>
          <MemoryStack
            segments={[
              { label: "Weights", gb: Q4_GB_LOW, accent: C.neon },
              {
                label: "KV cache",
                gb: 7,
                accent: C.qwen,
                display: "no fixed size",
              },
            ]}
            capacity={CLASS_Q4}
            capacityLabel={`${CLASS_Q4} GB card`}
            scaleMax={26}
            delay={8}
            stagger={26}
            schematic="shape, not a measurement"
            width={1280}
          />
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** Two inputs, one output. Neither dial has a scale, because the narration
 * gives neither a value — only the fact that both of them move. */
export const TwoDials: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 46,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.qwen}>
        The KV cache scales with two things
      </Kicker>

      <div style={{ display: "flex", alignItems: "center", gap: 46 }}>
        {[
          { icon: "clock" as const, label: "Context length", at: R(2.3) },
          { icon: "users" as const, label: "User concurrency", at: R(3.9) },
        ].map((d) => (
          <Panel
            key={d.label}
            delay={d.at}
            accent={C.qwen}
            active
            width={430}
            padding={44}
            style={{ alignItems: "center", gap: 22 }}
          >
            <Icon name={d.icon} size={72} color={C.qwen} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 40,
                color: C.white,
                textAlign: "center",
              }}
            >
              {d.label}
            </div>
            <div
              style={{
                width: 300,
                height: 10,
                borderRadius: 999,
                background: `${C.panel}`,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${interpolate(frame, [d.at + 14, d.at + 40], [12, 88], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: EASE,
                  })}%`,
                  background: C.qwen,
                  boxShadow: `0 0 16px ${C.qwen}`,
                }}
              />
            </div>
          </Panel>
        ))}

        <div
          style={{
            fontFamily: F.bold,
            fontSize: 64,
            color: C.qwen,
            opacity: interpolate(frame, [R(5.0), R(5.5)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          →
        </div>

        <Panel
          delay={R(5.1)}
          accent={C.qwen}
          active
          width={330}
          padding={44}
          style={{ alignItems: "center", gap: 16 }}
        >
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 42,
              color: C.qwen,
              textShadow: textGlow(C.qwen),
            }}
          >
            KV cache
          </div>
          <Mono size={22} color={C.gray}>
            dynamic
          </Mono>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

/** The window, at scale. The extension is drawn dashed because "extensible up
 * to" is a ceiling the narration quotes, not a configuration it demonstrates. */
export const ContextWindow: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();
  const SPAN = 1420;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 54,
      }}
    >
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 168,
          lineHeight: 1,
          color: C.neon,
          textShadow: textGlow(C.neon, 2),
        }}
      >
        <CountUp to={262000} delay={R(0.7)} duration={R(3.8) - R(0.7)} group />
      </div>
      <Mono delay={R(3.6)} size={28} color={C.gray} style={{ letterSpacing: 8 }}>
        TOKENS OF NATIVE CONTEXT
      </Mono>

      <div style={{ position: "relative", width: SPAN, height: 120 }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 40,
            width: interpolate(frame, [R(4.4), R(5.4)], [0, SPAN * 0.262], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
            height: 52,
            borderRadius: 10,
            background: `linear-gradient(90deg, ${C.neon}55, ${C.neon})`,
            boxShadow: glow(C.neon, 1.2),
          }}
        />
        <div
          style={{
            position: "absolute",
            left: SPAN * 0.262,
            top: 40,
            width: interpolate(
              frame,
              [R(7.6), R(8.8)],
              [0, SPAN * 0.738],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              },
            ),
            height: 52,
            borderRadius: "0 10px 10px 0",
            border: `2px dashed ${C.qwen}aa`,
            background: `${C.qwen}12`,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: SPAN * 0.262 + 20,
            top: 4,
            fontFamily: F.mono,
            fontSize: 24,
            color: C.qwen,
            opacity: interpolate(frame, [R(8.2), R(9.0)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          extensible to 1,000,000
        </div>
        <div
          style={{
            position: "absolute",
            left: 4,
            top: 102,
            fontFamily: F.mono,
            fontSize: 21,
            color: C.gray,
          }}
        >
          {CONTEXT_SHORT} native
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Danger, the second of three. Same track the viewer learned in act 3, with a
 * second segment on it — that is the entire edit. */
export const ContextExplodes: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "80px 110px",
        gap: 50,
      }}
    >
      <ChipRow
        items={[
          `a quarter-million tokens`,
          "an entire repository of code",
          "dozens of technical manuals",
        ]}
        accent={C.qwen}
        delay={R(0.6)}
        stagger={16}
        size={26}
      />

      <MemoryStack
        segments={[
          { label: "4-bit weights", gb: Q4_GB_LOW, accent: C.neon },
          {
            label: "KV cache at full context",
            gb: 22,
            accent: C.qwen,
            display: "explodes",
          },
        ]}
        capacity={CLASS_Q4}
        capacityLabel={`${CLASS_Q4} GB card`}
        scaleMax={38}
        delay={R(4.4)}
        stagger={40}
        growth={30}
        schematic="shape, not a measurement"
        width={1320}
      />

      <Reveal delay={R(9.6)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontFamily: F.bold,
            fontSize: 42,
            color: C.danger,
          }}
        >
          <Icon name="bolt" size={40} color={C.danger} />
          Out of memory, with the weights still fitting fine
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The one KV quantity the narration actually states: "can easily double its
 * total memory footprint". Drawn at exactly 1:1 against the weights, so the
 * geometry is the claim rather than an illustration of it. */
export const DoubleFootprint: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "80px 110px",
        gap: 52,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.qwen}>
        Just a few simultaneous users
      </Kicker>

      <MemoryStack
        segments={[
          { label: "Weights", gb: Q4_GB_LOW, accent: C.neon },
          {
            label: "KV cache",
            gb: Q4_GB_LOW,
            accent: C.qwen,
            display: "the same again",
          },
        ]}
        capacity={CLASS_Q4}
        capacityLabel={`${CLASS_Q4} GB card`}
        scaleMax={32}
        delay={R(1.4)}
        stagger={30}
        width={1320}
      />

      <Reveal delay={R(5.8)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            padding: "20px 46px",
            borderRadius: 14,
            border: `1px solid ${C.qwen}`,
            background: `${C.qwen}12`,
          }}
        >
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 62,
              color: C.qwen,
              textShadow: textGlow(C.qwen),
            }}
          >
            ×2
          </div>
          <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>
            total memory footprint
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The narration quotes two phrases out loud, so both go on screen verbatim —
 * the one case where a full sentence of text is not duplicated narration but
 * the subject of it. The gap between the panels is real width, not a divider.
 */
export const LoadsVsServes: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        <Panel
          delay={R(0.8)}
          accent={C.neon}
          active
          width={600}
          padding={52}
          style={{ alignItems: "center", gap: 22 }}
        >
          <Icon name="check" size={62} color={C.neon} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 42,
              color: C.neon,
              textAlign: "center",
              lineHeight: 1.2,
            }}
          >
            “The model loads on my GPU”
          </div>
        </Panel>

        <div
          style={{
            width: 300,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
            opacity: interpolate(frame, [R(3.0), R(3.8)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        >
          <div
            style={{
              width: "100%",
              height: 2,
              background: `repeating-linear-gradient(90deg, ${C.gray}88 0 12px, transparent 12px 24px)`,
            }}
          />
          <Mono size={22} color={C.gray} style={{ letterSpacing: 5 }}>
            THE GAP
          </Mono>
        </div>

        <Panel
          delay={R(4.2)}
          accent={C.danger}
          active
          width={600}
          padding={52}
          style={{ alignItems: "center", gap: 22 }}
        >
          <Icon name="cross" size={62} color={C.danger} />
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 42,
              color: C.danger,
              textAlign: "center",
              lineHeight: 1.2,
            }}
          >
            “…serves my workload without crashing”
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

export const BudgetOverhead: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "80px 110px",
        gap: 50,
      }}
    >
      <ChipRow
        items={["heavy document analysis", "long-form coding agents"]}
        accent={C.qwen}
        delay={R(0.6)}
        size={27}
      />

      <MemoryStack
        segments={[
          {
            label: "4-bit weights",
            gb: Q4_GB_LOW,
            accent: C.neon,
            display: `${Q4_GB_LOW}–${Q4_GB_HIGH} GB`,
          },
          {
            label: "What you also have to budget",
            gb: 15,
            accent: C.qwen,
            display: "significantly more",
          },
        ]}
        capacity={CLASS_Q4}
        capacityLabel={`${CLASS_Q4} GB card`}
        scaleMax={34}
        delay={R(4.2)}
        stagger={32}
        schematic="shape, not a measurement"
        width={1320}
      />

      <Reveal delay={R(9.4)} y={20}>
        <Sub size={32} style={{ maxWidth: 1240 }}>
          The base weight figure is where the budget starts, not where it ends
        </Sub>
      </Reveal>

      <Mono delay={R(10.6)} size={22} color={C.gray}>
        {CONTEXT_LONG} tokens is a capability, and a bill
      </Mono>
    </AbsoluteFill>
  );
};
