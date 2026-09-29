import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Icon } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

export const CloudValue: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Icon name="dollar" size={64} color={C.neon} />
      <Reveal delay={r(407.46)}>
        <Title size={52} align="center">
          PiSSA's real-world value: cloud economics
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const HourlyBilling: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Reveal delay={r(413.08)}>
        <Sub size={36} align="center">
          Cloud GPUs are billed by the hour.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const SlashingBills: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <BarCompare
        delay={r(419)}
        width={1300}
        items={[
          { label: "standard LoRA · time to target accuracy", value: 100, display: "baseline", accent: C.gray },
          { label: "PiSSA · time to target accuracy", value: 60, display: "−30 to −50%", accent: C.neon },
        ]}
      />
      <div style={{ height: 50 }} />
      <Reveal delay={r(426.06)}>
        <Sub size={30} align="left">
          The optimal choice under tight time or budget constraints.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const QLoRASynergy: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={r(434.42)}>
        <Kicker>Synergy with quantization</Kicker>
      </Reveal>
      <div style={{ height: 30 }} />
      <Reveal delay={r(438.64)}>
        <Title size={44} align="left">
          Standard QLoRA compresses the entire matrix to 4-bit NF4
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const QuantizationError: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 30 }}>
      <Icon name="alert" size={56} color={C.danger} />
      <Reveal delay={r(445.06)}>
        <Sub size={34} align="center">
          That compression introduces quantization error — it can damage reasoning.
        </Sub>
      </Reveal>
      <div style={{ height: 20 }} />
      <Reveal delay={r(450.6)}>
        <Title size={44} align="center">
          QPiSSA keeps the principal components in <Highlight delay={r(453)}>high precision</Highlight>
        </Title>
      </Reveal>
    </AbsoluteFill>
  );
};

export const ResidualPrecision: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Reveal delay={r(456.68)}>
        <Sub size={32} align="left">
          Only the residual, less important weights get compressed.
        </Sub>
      </Reveal>
      <div style={{ height: 56 }} />
      <StatCard
        value="lower variance"
        label="residual weights → less quantization error → higher accuracy"
        accent={C.neon}
        delay={r(459.58)}
        size={60}
        align="flex-start"
      />
    </AbsoluteFill>
  );
};
