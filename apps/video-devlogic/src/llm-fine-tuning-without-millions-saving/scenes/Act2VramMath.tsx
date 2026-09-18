import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BitWidth } from "../../shared/BitWidth";
import { Contention } from "../../shared/Contention";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

const parts: { label: string; icon: IconName; at: number }[] = [
  { label: "Weights", icon: "box", at: 4.4 },
  { label: "Gradients", icon: "chart", at: 5.4 },
  { label: "Activations", icon: "bolt", at: 6.4 },
  { label: "Optimizer states", icon: "database", at: 7.4 },
];

/** The footprint is bigger than the weights — four things share the card. */
export const TitleFootprint: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>The GPU memory math</Kicker>
    <div style={{ height: 24 }} />
    <Title delay={off(0.8)} size={50} align="left">
      VRAM is bigger than just the <Highlight delay={off(1.9)}>weights</Highlight>
    </Title>
    <div style={{ height: 70 }} />
    <div style={{ display: "flex", gap: 44 }}>
      {parts.map((p) => (
        <Reveal
          key={p.label}
          delay={off(p.at)}
          y={20}
          style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}
        >
          <Icon name={p.icon} size={48} color={C.neon} />
          <span style={{ fontFamily: F.regular, fontSize: 26, color: C.gray }}>{p.label}</span>
        </Reveal>
      ))}
    </div>
  </AbsoluteFill>
);

/** One parameter's storage cost, then what it means at 70 billion of them. */
export const Fp16Storage: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>Raw parameter storage</Kicker>
    <div style={{ height: 40 }} />
    <BitWidth
      delay={off(1.4)}
      fields={[{ label: "1 parameter · FP16 / BF16", bits: 16, accent: C.neon }]}
      total="2 bytes"
      cell={20}
    />
    <div style={{ height: 64 }} />
    <Reveal delay={off(9.8)} style={{ display: "flex", alignItems: "baseline", gap: 30 }}>
      <StatCard value="140 GB" label="to load a 70B model's weights alone" accent={C.danger} />
    </Reveal>
  </AbsoluteFill>
);

/** Same weights, three precisions — the bars are the argument. */
export const QuantizationBars: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>70B model · weights only</Kicker>
    <div style={{ height: 40 }} />
    <BarCompare
      delay={off(1)}
      stagger={12}
      max={140}
      items={[
        { label: "FP16 · 2 B/param", value: 140, display: "140 GB", accent: C.gray },
        { label: "INT8 · 1 B/param", value: 70, display: "70 GB", accent: C.teal },
        { label: "INT4 · ~0.5 B/param", value: 40, display: "36–43 GB", accent: C.neon },
      ]}
    />
  </AbsoluteFill>
);

/** The optimizer, not the weights, is where the real cost hides. */
export const OptimizerBottleneck: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Title delay={off(0.2)} size={48} align="left">
      The real bottleneck: the <Highlight delay={off(1.2)}>optimizer</Highlight>
    </Title>
    <div style={{ height: 56 }} />
    <Reveal delay={off(3.6)}>
      <Sub size={34} color={C.gray}>
        AdamW tracks three values for every single parameter:
      </Sub>
    </Reveal>
    <div style={{ height: 44 }} />
    <div style={{ display: "flex", gap: 50 }}>
      {["the parameter", "its momentum", "its variance"].map((t, i) => (
        <Reveal
          key={t}
          delay={off(5.4 + i * 0.6)}
          y={18}
          style={{
            padding: "20px 30px",
            borderRadius: 12,
            background: C.panelSoft,
            border: `1px solid ${C.neon}44`,
          }}
        >
          <span style={{ fontFamily: F.mono, fontSize: 28, color: C.white }}>{t}</span>
        </Reveal>
      ))}
    </div>
  </AbsoluteFill>
);

/** 12 bytes of optimizer overhead per parameter, and what it costs a 7B model. */
export const Fp32Overhead: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
    <Kicker delay={off(0.2)}>Full FP32 optimizer state</Kicker>
    <div style={{ height: 36 }} />
    <BitWidth
      delay={off(1)}
      stagger={5}
      fields={[
        { label: "parameter", bits: 32, accent: C.neon },
        { label: "momentum", bits: 32, accent: C.teal },
        { label: "variance", bits: 32, accent: C.qwen },
      ]}
      total="12 bytes / parameter"
      cell={14}
    />
    <div style={{ height: 60 }} />
    <Reveal delay={off(4.4)}>
      <StatCard
        value="84 GB"
        label="optimizer states for a modest 7B model"
        accent={C.danger}
      />
    </Reveal>
  </AbsoluteFill>
);

/** Demand outstrips a consumer card — full fine-tuning simply doesn't fit. */
export const Collapse: SceneComponent = () => (
  <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
    <Contention
      delay={off(0.2)}
      demand={84}
      capacity={24}
      demandLabel="optimizer states needed (GB)"
      capacityLabel="a consumer GPU (GB)"
      queueLabel="doesn't fit"
      accent={C.danger}
    />
    <div style={{ height: 40 }} />
    <Reveal delay={off(3.8)}>
      <Sub size={32} color={C.white} align="center">
        Full fine-tuning collapses consumer hardware.
      </Sub>
    </Reveal>
  </AbsoluteFill>
);
