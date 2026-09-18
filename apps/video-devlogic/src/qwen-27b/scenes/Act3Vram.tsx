import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { ChapterCard } from "../../shared/ChapterCard";
import { Chip, ChipRow } from "../../shared/Chip";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { FeatureCard } from "../../shared/FeatureCard";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Logo } from "../../shared/Logo";
import { MemoryStack } from "../../shared/MemoryStack";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Beat } from "../../shared/Scene";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { VramFormula } from "../../shared/VramFormula";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";
import {
  BF16_GB,
  CLASS_BF16,
  CLASS_FP8,
  CLASS_Q4,
  FLOOR_HIGH,
  FLOOR_LOW,
  FP8_GB,
  PARAMS,
  Q4_GB_HIGH,
  Q4_GB_LOW,
} from "../numbers";

const DIR = "yt-video-qwen-3.8";

/**
 * Act 3 · The VRAM math.
 *
 * The one act in this film where the screen is doing something stronger than
 * repeating the voice: `bytes per parameter × 28B` is arithmetic the viewer can
 * check while watching, so all three precisions are *shown as a multiplication*
 * rather than asserted as a figure. Identical layout each time, only the
 * numbers moving — that repetition is what teaches the operation.
 *
 * The colour rule for the whole act, learned in the first two scenes and never
 * restated: **neon when the hardware in your hands can hold it, amber when it
 * needs enterprise hardware, `C.danger` when it physically cannot.** The third
 * state appears exactly once here, in `RealityCheck`.
 */

export const HardwareOpen: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();
  const CUT = R(4.1);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={CUT}>
        <ChapterCard index="02" title="The VRAM math" kicker="Part" />
      </Beat>

      <Beat from={CUT} duration={off(8.04) - CUT}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 60,
          }}
        >
          <Panel delay={2} accent={C.gray} width={470} padding={44} style={{ gap: 14 }}>
            <Mono size={20} color={C.gray} style={{ letterSpacing: 5 }}>
              ON A PAGE
            </Mono>
            <div style={{ fontFamily: F.bold, fontSize: 92, color: C.gray }}>
              {PARAMS}
            </div>
          </Panel>

          <div
            style={{
              fontFamily: F.bold,
              fontSize: 64,
              color: C.neon,
              opacity: interpolate(frame, [16, 24], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            →
          </div>

          <Panel
            delay={18}
            accent={C.neon}
            active
            width={470}
            padding={44}
            style={{ gap: 14 }}
          >
            <Mono size={20} color={C.neon} style={{ letterSpacing: 5 }}>
              IN MEMORY
            </Mono>
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 92,
                color: C.neon,
                textShadow: textGlow(C.neon),
              }}
            >
              ? GB
            </div>
          </Panel>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** Callback to `DenseVsMoE`: the same grid, all of it lit, and the escape
 * hatch an MoE would have had explicitly struck out. */
export const AllResident: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "80px 110px",
        gap: 46,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.neon}>
        Dense · every parameter resident
      </Kicker>

      <ExpertGrid
        mode="dense"
        cols={14}
        rows={6}
        cell={40}
        accent={C.neon}
        label={`All ${PARAMS} in VRAM, simultaneously`}
        delay={R(0.8)}
        stagger={0.45}
      />

      <Reveal delay={R(8.2)} y={20}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "18px 40px",
            borderRadius: 999,
            border: `1px solid ${C.gray}44`,
            background: `${C.panel}66`,
          }}
        >
          <Icon name="cross" size={32} color={C.gray} />
          <div
            style={{
              fontFamily: F.regular,
              fontSize: 32,
              color: C.gray,
              textDecoration: "line-through",
              textDecorationThickness: 2,
            }}
          >
            Offloading inactive experts
          </div>
          <Mono size={20} color={C.gray}>
            (that is an MoE trick)
          </Mono>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

export const Bf16Math: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 60,
      }}
    >
      <VramFormula
        caption="BF16 · full precision, unquantised"
        params={PARAMS}
        bytes="2 bytes"
        result={`${BF16_GB} GB`}
        note="weights only — nothing else is loaded yet"
        accent={C.qwen}
        delay={R(1.4)}
        bytesAt={R(3.6)}
        resultAt={R(10.1)}
        noteAt={R(11.4)}
      />
      <Reveal delay={R(4.6)} y={18}>
        <Sub size={30}>Maximum fidelity, maximum reasoning, maximum bill</Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const EightyGigClass: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "80px 110px",
        gap: 58,
      }}
    >
      <MemoryStack
        segments={[{ label: "BF16 weights", gb: BF16_GB, accent: C.qwen }]}
        capacity={CLASS_BF16}
        capacityLabel={`${CLASS_BF16} GB card`}
        delay={R(0.3)}
        width={1300}
      />

      <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
        <Logo name="nvidia" dir={DIR} size={78} delay={R(5.4)} />
        {["H100", "H200", "RTX Pro 6000"].map((card, i) => (
          <Panel
            key={card}
            delay={R(5.6) + i * 12}
            accent={C.qwen}
            width={340}
            padding={34}
            style={{ alignItems: "center", gap: 12 }}
          >
            <Icon name="gpu" size={44} color={C.qwen} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 36,
                color: C.qwen,
                whiteSpace: "nowrap",
              }}
            >
              {card}
            </div>
          </Panel>
        ))}
      </div>

      <Mono delay={R(2.0)} size={26} color={C.gray} style={{ letterSpacing: 6 }}>
        ENTERPRISE CLASS · NOT WHAT IS IN YOUR DESK
      </Mono>
    </AbsoluteFill>
  );
};

export const Fp8Math: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 60,
      }}
    >
      <VramFormula
        caption="FP8 · the realistic sweet spot"
        params={PARAMS}
        bytes="1 byte"
        result={`${FP8_GB} GB`}
        note="half the memory, for most teams the right trade"
        accent={C.neon}
        delay={R(0.6)}
        bytesAt={R(2.4)}
        resultAt={R(7.4)}
        noteAt={R(8.6)}
      />
    </AbsoluteFill>
  );
};

/**
 * Two cards, same weights. The L40S has room to spare; the 5090 does not, and
 * the narration's caveat — "as long as you keep your context window relatively
 * short" — is visible as the sliver of track left over. That sliver is the
 * whole of act 4, planted 100 seconds early.
 */
export const FortyEightClass: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "80px 110px",
        gap: 66,
      }}
    >
      <MemoryStack
        segments={[{ label: "FP8 weights", gb: FP8_GB, accent: C.neon }]}
        capacity={CLASS_FP8}
        capacityLabel={`L40S · ${CLASS_FP8} GB`}
        scaleMax={54}
        delay={R(0.4)}
        width={1240}
      />

      <MemoryStack
        segments={[{ label: "FP8 weights", gb: FP8_GB, accent: C.neon }]}
        capacity={32}
        capacityLabel="RTX 5090 · 32 GB"
        scaleMax={54}
        delay={R(6.6)}
        width={1240}
      />

      <Reveal delay={R(11.6)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "16px 34px",
            borderRadius: 999,
            border: `1px solid ${C.qwen}66`,
            background: `${C.qwen}12`,
          }}
        >
          <Icon name="clock" size={30} color={C.qwen} />
          <div style={{ fontFamily: F.bold, fontSize: 30, color: C.qwen }}>
            …as long as the context window stays short
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

export const Fp8Sweet: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 46,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.neon}>
        FP8 in production
      </Kicker>
      <div style={{ display: "flex", gap: 32 }}>
        <FeatureCard
          icon={<Icon name="bolt" size={50} />}
          title="Speed"
          accent={C.neon}
          delay={R(1.4)}
          width={400}
          sub="Throughput that holds under load"
        />
        <FeatureCard
          icon={<Icon name="dollar" size={50} />}
          title="Cost"
          accent={C.neon}
          delay={R(2.2)}
          width={400}
          sub="One card, not a rack of them"
        />
        <FeatureCard
          icon={<Icon name="target" size={50} />}
          title="Quality"
          accent={C.neon}
          delay={R(3.0)}
          width={400}
          sub="Close enough to full precision to ship"
        />
      </div>
      <Reveal delay={R(6.4)} y={18}>
        <ChipRow
          items={["multiple concurrent users", "without a rack of GPUs"]}
          accent={C.neon}
          delay={R(6.4)}
          size={26}
        />
      </Reveal>
    </AbsoluteFill>
  );
};

/** The question, then the answer as a compression ladder — the same weights at
 * three byte-widths, which is the only thing quantisation actually changes. */
export const HomeLab: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();

  const steps = [
    { label: "2 bytes", gb: BF16_GB, accent: C.qwen, at: R(5.4) },
    { label: "1 byte", gb: FP8_GB, accent: C.neon, at: R(6.4) },
    { label: "½ byte", gb: Q4_GB_LOW, accent: C.neon, at: R(7.4) },
  ];

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 52,
      }}
    >
      <div style={{ display: "flex", gap: 26 }}>
        <Chip delay={R(0.4)} accent={C.neon} size={28}>
          Home lab
        </Chip>
        <Chip delay={R(1.1)} accent={C.neon} size={28}>
          Dedicated local server
        </Chip>
      </div>

      <Title delay={R(4.0)} size={76} accent={C.neon}>
        Quantisation
      </Title>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {steps.map((s) => {
          const p = interpolate(frame, [s.at, s.at + 20], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          return (
            <div
              key={s.label}
              style={{ display: "flex", alignItems: "center", gap: 26 }}
            >
              <div
                style={{
                  width: 150,
                  textAlign: "right",
                  fontFamily: F.mono,
                  fontSize: 28,
                  color: s.accent,
                  opacity: p > 0 ? 1 : 0,
                }}
              >
                {s.label}
              </div>
              <div
                style={{
                  width: (s.gb / BF16_GB) * 900 * p,
                  height: 54,
                  borderRadius: 10,
                  background: `linear-gradient(90deg, ${s.accent}55, ${s.accent})`,
                  boxShadow: `0 0 26px ${s.accent}44`,
                }}
              />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 34,
                  color: s.accent,
                  opacity: interpolate(p, [0.7, 1], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }}
              >
                {s.gb} GB
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const FourBitMath: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 56,
      }}
    >
      <VramFormula
        caption="4-bit · GGUF or AWQ"
        params={PARAMS}
        bytes="½ byte"
        result={`${Q4_GB_LOW} GB`}
        note={`${Q4_GB_LOW}–${Q4_GB_HIGH} GB in practice, once the quantisation format's own overhead is counted`}
        accent={C.neon}
        delay={R(0.8)}
        bytesAt={R(2.6)}
        resultAt={R(7.6)}
        noteAt={R(8.6)}
      />
      <Reveal delay={R(2.6)} y={18}>
        <ChipRow items={["GGUF", "AWQ"]} accent={C.neon} delay={R(2.6)} size={26} />
      </Reveal>
    </AbsoluteFill>
  );
};

export const TwentyFourClass: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "80px 110px",
        gap: 62,
      }}
    >
      <MemoryStack
        segments={[{ label: "4-bit weights", gb: Q4_GB_LOW, accent: C.neon }]}
        capacity={CLASS_Q4}
        capacityLabel={`${CLASS_Q4} GB consumer card`}
        scaleMax={28}
        delay={R(0.3)}
        width={1300}
      />
      <div style={{ display: "flex", gap: 34 }}>
        {["RTX 4090", "RTX 3090"].map((card, i) => (
          <Panel
            key={card}
            delay={R(3.9) + i * 12}
            accent={C.neon}
            active
            width={380}
            padding={38}
            style={{ alignItems: "center", gap: 14 }}
          >
            <Icon name="gpu" size={54} color={C.neon} />
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 46,
                color: C.neon,
                textShadow: textGlow(C.neon),
              }}
            >
              {card}
            </div>
          </Panel>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const ProxmoxRig: SceneComponent = () => {
  const R = off;
  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 56,
      }}
    >
      <Kicker delay={R(0.3)} accent={C.neon}>
        The target home-lab configuration
      </Kicker>

      <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
        <Logo name="proxmox" dir={DIR} size={92} delay={R(0.9)} label="host" />
        <FlowChain
          nodes={[
            { label: "Proxmox VE", sub: "bare-metal host" },
            { label: "GPU passthrough", sub: "the whole card, not a slice" },
            { label: "Linux container", sub: "where the model runs" },
          ]}
          accent={C.neon}
          delay={R(1.2)}
          stagger={R(3.1) - R(1.2)}
          nodeWidth={370}
          compact
        />
        <Logo name="linux" dir={DIR} size={92} delay={R(6.6)} label="LXC" />
      </div>

      <Reveal delay={R(8.4)} y={18}>
        <Mono size={26} color={C.gray} style={{ letterSpacing: 4 }}>
          one high-end card, passed through, doing nothing else
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};

/**
 * The only place in the entire film where `C.danger` appears in act 3, and the
 * reason `MemoryStack` splits a segment at the ceiling: 14 GB of weights
 * against a 4 GB card is not a bar that is "too long", it is 10 GB of hatched
 * overflow hanging off the end of the card. The failure is geometry, not a
 * caption claiming failure.
 */
export const RealityCheck: SceneComponent = () => {
  const R = off;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Beat from={0} duration={R(6.2)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 44,
          }}
        >
          <Kicker delay={4} accent={C.gray}>
            Being realistic about older hardware
          </Kicker>
          <Panel
            delay={12}
            accent={C.gray}
            width={720}
            padding={52}
            style={{ alignItems: "center", gap: 20 }}
          >
            <Icon name="gpu" size={86} color={C.gray} />
            <div style={{ fontFamily: F.bold, fontSize: 62, color: C.white }}>
              GTX 1050 Ti
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 34, color: C.gray }}>
              4 GB VRAM
            </div>
          </Panel>
        </div>
      </Beat>

      <Beat from={R(6.2)} duration={R(13.4) - R(6.2)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 40,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 20,
              fontFamily: F.bold,
              fontSize: 52,
              color: C.neon,
            }}
          >
            <Icon name="check" size={48} color={C.neon} />
            Fantastic for 7B – 8B models
          </div>
          <div style={{ display: "flex", gap: 34, alignItems: "center" }}>
            <Logo name="ollama" dir={DIR} size={76} delay={14} label="Ollama" />
            <Panel
              delay={22}
              accent={C.neon}
              width={330}
              padding={30}
              style={{ alignItems: "center" }}
            >
              <div style={{ fontFamily: F.mono, fontSize: 34, color: C.neon }}>
                llama.cpp
              </div>
            </Panel>
          </div>
          <Sub delay={30} size={28}>
            Light duty, and genuinely useful at it
          </Sub>
        </div>
      </Beat>

      <Beat from={R(13.4)} duration={off(22.6) - R(13.4)}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 52,
          }}
        >
          <MemoryStack
            segments={[
              { label: "27B at 4-bit", gb: Q4_GB_LOW, accent: C.neon },
            ]}
            capacity={4}
            capacityLabel="GTX 1050 Ti · 4 GB"
            scaleMax={17}
            delay={2}
            width={1280}
          />
          <Reveal delay={40} y={20}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                padding: "22px 46px",
                borderRadius: 14,
                border: `1px solid ${C.danger}`,
                background: `${C.danger}14`,
                boxShadow: glow(C.danger, 1.2),
              }}
            >
              <Icon name="cross" size={40} color={C.danger} />
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 46,
                  color: C.danger,
                }}
              >
                Will not physically hold it — at any quantisation
              </div>
            </div>
          </Reveal>
        </div>
      </Beat>
    </AbsoluteFill>
  );
};

/** The floor, as a region rather than a number: everything under 16 GB is dead
 * ground, and the band above it is where a 4-bit build has clearance. */
export const MinimumBar: SceneComponent = () => {
  const R = off;
  const frame = useCurrentFrame();
  const SPAN = 1360;
  const MAX = 32;
  const px = (gb: number) => (gb / MAX) * SPAN;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "90px 110px",
        gap: 58,
      }}
    >
      <Title delay={R(0.3)} size={58}>
        The floor for a 4-bit build
      </Title>

      <div style={{ position: "relative", width: SPAN, height: 200 }}>
        {/* dead ground */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 60,
            width: px(FLOOR_LOW),
            height: 84,
            borderRadius: "12px 0 0 12px",
            background: `repeating-linear-gradient(135deg, ${C.gray}22 0 9px, transparent 9px 18px)`,
            border: `1px solid ${C.gray}33`,
            opacity: interpolate(frame, [R(0.8), R(1.6)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        />
        {/* the band that works */}
        <div
          style={{
            position: "absolute",
            left: px(FLOOR_LOW),
            top: 60,
            width: interpolate(
              frame,
              [R(2.4), R(3.6)],
              [0, px(FLOOR_HIGH) - px(FLOOR_LOW)],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              },
            ),
            height: 84,
            background: `linear-gradient(90deg, ${C.neon}44, ${C.neon}aa)`,
            border: `1px solid ${C.neon}`,
            boxShadow: glow(C.neon, 1.2),
          }}
        />
        {/* headroom above the band stays open-ended */}
        <div
          style={{
            position: "absolute",
            left: px(FLOOR_HIGH),
            top: 60,
            right: 0,
            height: 84,
            borderTop: `1px dashed ${C.neon}55`,
            borderBottom: `1px dashed ${C.neon}55`,
            borderRight: `1px dashed ${C.neon}55`,
            borderRadius: "0 12px 12px 0",
            opacity: interpolate(frame, [R(3.6), R(4.4)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            }),
          }}
        />

        <Tick x={px(FLOOR_LOW)} label={`${FLOOR_LOW} GB`} at={R(2.4)} accent={C.neon} />
        <Tick
          x={px(FLOOR_HIGH)}
          label={`${FLOOR_HIGH} GB`}
          at={R(3.4)}
          accent={C.neon}
        />

        <div
          style={{
            position: "absolute",
            left: 10,
            top: 158,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.gray,
            opacity: interpolate(frame, [R(1.4), R(2.2)], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          not enough clearance
        </div>
      </div>

      <Reveal delay={R(6.6)} y={18}>
        <Sub size={32} style={{ maxWidth: 1220 }}>
          Enough headroom to generate tokens at a readable speed — not just to
          load
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

const Tick: React.FC<{
  x: number;
  label: string;
  at: number;
  accent: string;
}> = ({ x, label, at, accent }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [at, at + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: 10,
        translate: "-50% 0px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 8,
        opacity: e,
      }}
    >
      <div style={{ fontFamily: F.bold, fontSize: 38, color: accent }}>
        {label}
      </div>
      <div
        style={{
          width: 2,
          height: 40,
          background: accent,
          boxShadow: `0 0 10px ${accent}`,
        }}
      />
    </div>
  );
};
