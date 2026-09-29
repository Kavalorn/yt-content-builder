import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Contention } from "../../shared/Contention";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { Icon } from "../../shared/Icons";
import { MemoryStack } from "../../shared/MemoryStack";
import { Reveal } from "../../shared/Reveal";
import { Terminal } from "../../shared/Terminal";
import { Waveform } from "../../shared/Waveform";
import { Kicker, Mono, Sub } from "../../shared/Type";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** Two bars that swap height: what the cache costs less of, and more of. */
const Tradeoff: React.FC<{ swapAt: number; delay: number }> = ({ swapAt, delay }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [swapAt, swapAt + 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const born = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const bars = [
    { label: "compute", icon: "cpu" as const, from: 1, to: 0.22, color: C.neon },
    { label: "memory", icon: "server" as const, from: 0.22, to: 1, color: C.danger },
  ];

  return (
    <div style={{ display: "flex", gap: 90, alignItems: "flex-end", opacity: born }}>
      {bars.map((b) => {
        const h = (b.from + (b.to - b.from) * t) * 320;
        return (
          <div key={b.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
            <div
              style={{
                width: 190,
                height: h,
                borderRadius: 12,
                background: `linear-gradient(180deg, ${b.color}77, ${b.color}18)`,
                border: `1px solid ${b.color}88`,
                boxShadow: glow(b.color, 0.5),
              }}
            />
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Icon name={b.icon} size={30} color={b.color} />
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>{b.label}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

/** The bill arrives: one bottleneck swapped for another. */
export const NoFreeLunch: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 120px" }}>
      <Reveal delay={r(228.7)} y={18}>
        <Kicker delay={0} accent={C.danger}>
          No free lunch
        </Kicker>
      </Reveal>
      <div style={{ height: 44 }} />
      <Tradeoff delay={r(229.1)} swapAt={r(233)} />
    </AbsoluteFill>
  );
};

/** What one cached token actually is: K and V in every layer, in every head. */
export const CostPerToken: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 110px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 80 }}>
        <Reveal delay={r(238.2)} y={20}>
          <div
            style={{
              width: 250,
              padding: "36px 30px",
              borderRadius: 14,
              border: `1px solid ${C.neon}`,
              background: `${C.neon}1C`,
              boxShadow: glow(C.neon, 0.5),
              textAlign: "center",
            }}
          >
            <div style={{ fontFamily: F.mono, fontSize: 40, color: C.white }}>1 token</div>
          </div>
        </Reveal>

        <div style={{ fontFamily: F.mono, fontSize: 54, color: C.teal }}>→</div>

        <ExpertGrid
          cols={16}
          rows={8}
          mode="dense"
          accent={C.qwen}
          label="every layer · every head"
          sub="K and V, stored as floats"
          cell={30}
          gap={6}
          delay={r(243)}
          stagger={0.5}
        />
      </div>

      <div style={{ height: 54 }} />

      <Reveal delay={r(250.1)} y={18}>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 34,
            color: C.white,
            padding: "22px 30px",
            borderRadius: 12,
            border: `1px solid ${C.qwen}66`,
            background: "rgba(42,50,58,0.5)",
            textShadow: textGlow(C.qwen, 0.4),
          }}
        >
          2 × layers × heads × head_dim × bytes
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Per token is nothing. Per context, times batch, is the whole card. */
export const MultiplyItOut: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();

  const batch = interpolate(frame, [r(261.4), r(262.4)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: "0 150px" }}>
      <Reveal delay={r(255.2)} y={18}>
        <Sub delay={0} size={30} color={C.gray} align="left">
          Cache size by context window
        </Sub>
      </Reveal>

      <div style={{ height: 34 }} />

      <BarCompare
        items={[
          { label: "8K context", value: 8, display: "8,000 tokens" },
          { label: "32K context", value: 32, display: "32,000 tokens", accent: C.qwen },
          { label: "100K context", value: 100, display: "100,000 tokens", accent: C.danger },
        ]}
        max={100}
        delays={[r(255.6), r(257.4), r(259.1)]}
        width={1240}
        barHeight={62}
      />

      <div style={{ height: 46 }} />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 22,
          opacity: batch,
          transform: `translateY(${(1 - batch) * 18}px)`,
        }}
      >
        <Icon name="users" size={40} color={C.danger} />
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 46,
            color: C.white,
            textShadow: textGlow(C.danger, 0.7),
          }}
        >
          × every user in the batch
        </span>
      </div>
    </AbsoluteFill>
  );
};

/** The cache overruns the card, and the batch size pays for it. */
export const BiggerThanWeights: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 110px" }}>
      <MemoryStack
        segments={[
          { label: "Model weights", gb: 15, accent: C.teal },
          { label: "KV cache", gb: 14, accent: C.danger, display: "context × batch" },
        ]}
        capacity={24}
        capacityLabel="24 GB card"
        scaleMax={30}
        delay={r(266.1)}
        stagger={20}
        width={1400}
        schematic="proportions illustrative"
      />

      <div style={{ height: 44 }} />

      <Contention
        demand={12}
        capacity={4}
        busy={4}
        demandLabel="requests"
        capacityLabel="slots the cache leaves"
        queueLabel="waiting"
        idleLabel=""
        delay={r(271.7)}
        queueAt={r(275)}
        width={1180}
        height={260}
      />
    </AbsoluteFill>
  );
};

/** The one ask in the film, kept to its own beat so it interrupts nothing. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const pulse = interpolate(frame % 60, [0, 30, 60], [0.5, 1, 0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 140px" }}>
      <Reveal delay={r(280.6)} y={22}>
        <Kicker delay={0}>More deep dives like this</Kicker>
      </Reveal>

      <div style={{ height: 34 }} />

      <Reveal delay={r(281.4)} y={24}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "26px 56px",
            borderRadius: 999,
            background: `${C.neon}18`,
            border: `1px solid ${C.neon}`,
            boxShadow: glow(C.neon, 0.4 + pulse * 0.6),
          }}
        >
          <Icon name="check" size={42} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 58, color: C.neon, letterSpacing: 1 }}>
            Subscribe
          </span>
        </div>
      </Reveal>

      <div style={{ height: 46 }} />

      <Reveal delay={r(287)} y={18}>
        <Waveform width={820} height={64} bars={52} color={C.neon} amplitude={0.4} speed={0.9} seed="sub" />
      </Reveal>
    </AbsoluteFill>
  );
};

/** What running out actually looks like on the machine. */
export const MemoryIsTheProblem: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: "0 160px" }}>
      <Terminal
        title="serving"
        lines={[
          "serve --model 13b --ctx 128000 --batch 32",
          "allocating kv cache …",
          "torch.OutOfMemoryError: CUDA out of memory",
        ]}
        delay={r(291.1)}
        typeAt={r(291.3)}
        cps={26}
        accent={C.danger}
        width={1200}
        fontSize={30}
      />

      <div style={{ height: 44 }} />

      <Reveal delay={r(296.9)} y={18}>
        <Mono delay={0} size={28} color={C.gray}>
          the cache is now the constraint
        </Mono>
      </Reveal>
    </AbsoluteFill>
  );
};
