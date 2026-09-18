import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { ChapterCard } from "../../shared/ChapterCard";
import { ExpertGrid } from "../../shared/ExpertGrid";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon } from "../../shared/Icons";
import { MemoryStack } from "../../shared/MemoryStack";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow } from "../../shared/theme";
import { RouteMosaic } from "../components/RouteMosaic";
import { rel, type SceneComponent } from "../timeline";

/** The two numbers that make the rest of the act inevitable. */
export const Paradox: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 100 }}>
        <ExpertGrid
          cols={24}
          rows={12}
          mode="moe"
          active={16}
          cell={22}
          gap={5}
          delay={t(639.0)}
          stagger={0.12}
          label="DeepSeek-V3"
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
          <Reveal delay={t(645.4)} y={18}>
            <StatCard value="671B" label="parameters held" accent={C.gray} delay={0} />
          </Reveal>
          <Reveal delay={t(647.8)} y={18}>
            <StatCard
              value="37B"
              label="parameters run per token"
              accent={C.neon}
              delay={0}
            />
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The half of the problem that is not a problem. */
export const ComputeIsEasy: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <GpuBoard
          delay={t(653.0)}
          width={680}
          label="one consumer card"
          sub="the machine already under your desk"
          tags={["24 GB", "330 TFLOPs", "450 W"]}
          mem={8}
          power
          accent={C.neon}
        />
        <div style={{ width: 620 }}>
          <Title delay={t(653.4)} size={50} align="left">
            The arithmetic is <Highlight delay={t(659.8)}>easy</Highlight>
          </Title>
          <div style={{ height: 40 }} />
          <Reveal delay={t(660.4)} duration={13} x={-24} y={0}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <Icon name="check" size={42} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>
                37B of maths per token
              </span>
            </div>
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Why the parked experts cannot be parked anywhere far away. */
export const NoCache: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <RouteMosaic
        delay={t(666.4)}
        startAt={t(667.0)}
        every={20}
        cols={16}
        rows={16}
        active={8}
        cell={24}
        gap={5}
        label="which experts the next word needs"
        tokens={["It", "de", "pends", "on", "the", "word", "before", "it", "."]}
      />

      <div style={{ height: 50 }} />

      <Reveal delay={t(674.0)} y={18}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "18px 38px",
            borderRadius: 999,
            border: `1px solid ${C.danger}88`,
            background: `${C.danger}12`,
          }}
        >
          <Icon name="cross" size={32} color={C.danger} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 36,
              color: C.danger,
              textShadow: textGlow(C.danger, 0.5),
            }}
          >
            nothing to predict, nothing to swap out
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The other half of the problem, drawn to scale. */
export const Terabyte: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(680.3)} to={t(692.8)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={t(680.6)}>Every weight, resident, all the time</Kicker>
          <div style={{ height: 54 }} />
          <MemoryStack
            delay={t(681.2)}
            width={1340}
            height={92}
            capacity={24}
            capacityLabel="24 GB"
            scaleMax={1420}
            segments={[{ label: "671B weights · 16-bit", gb: 1342 }]}
            style={{ gap: 70 }}
          />
          <div style={{ height: 56 }} />
          <Reveal delay={t(687.6)} y={18}>
            <Sub delay={0} size={34} color={C.gray}>
              The card's entire memory is the sliver on the left.
            </Sub>
          </Reveal>
        </div>
      </Phase>

      <Phase from={t(692.8)} to={t(699.06)}>
        <div style={{ display: "flex", gap: 70 }}>
          <Reveal delay={t(693.3)} y={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <Icon name="check" size={44} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>
                the maths
              </span>
            </div>
          </Reveal>
          <Reveal delay={t(694.6)} y={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
              <Icon name="cross" size={44} color={C.danger} />
              <span
                style={{
                  fontFamily: F.bold,
                  fontSize: 44,
                  color: C.danger,
                  textShadow: textGlow(C.danger, 0.6),
                }}
              >
                the room to hold it
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The hierarchy this produced, in the only unit that decides it. */
export const Ceiling: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={t(699.4)}>Memory you can actually address</Kicker>

      <div style={{ height: 56 }} />

      <BarCompare
        delay={t(700.0)}
        stagger={20}
        width={1180}
        barHeight={70}
        max={1420}
        items={[
          { label: "one gaming card", value: 24, display: "24 GB", accent: C.gray },
          {
            label: "four of them, in one box",
            value: 96,
            display: "96 GB",
            accent: C.gray,
          },
          {
            label: "what the model needs",
            value: 1342,
            display: "1.34 TB",
            accent: C.danger,
          },
        ]}
      />

      <div style={{ height: 56 }} />

      <Reveal delay={t(706.3)} y={18}>
        <Sub delay={0} size={36} color={C.white}>
          Adding cards does not close a gap that size.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Who won, and why it was not the fastest hardware. */
export const Unified: SceneComponent = ({ start }) => {
  const t = rel(start);

  const pool = (
    title: string,
    parts: { label: string; gb: string; w: number; tone: string; usable: boolean }[],
    tone: string,
    delay: number,
  ) => (
    <Reveal delay={delay} duration={14} y={22}>
      <div
        style={{
          width: 700,
          padding: 36,
          borderRadius: 18,
          background: `${C.panel}44`,
          border: `1px solid ${tone}55`,
        }}
      >
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 38,
            color: C.white,
            marginBottom: 28,
          }}
        >
          {title}
        </div>
        <div style={{ display: "flex", gap: 14, alignItems: "flex-end", height: 150 }}>
          {parts.map((p) => (
            <div key={p.label} style={{ width: p.w }}>
              <div
                style={{
                  height: 92,
                  borderRadius: 10,
                  background: p.usable ? `${p.tone}2a` : `${C.panel}66`,
                  border: `1px solid ${p.usable ? p.tone : C.panel}`,
                  boxShadow: p.usable ? glow(p.tone, 0.35) : "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.mono,
                  fontSize: 30,
                  color: p.usable ? p.tone : C.gray,
                }}
              >
                {p.gb}
              </div>
              <div
                style={{
                  marginTop: 14,
                  textAlign: "center",
                  fontFamily: F.regular,
                  fontSize: 22,
                  color: C.gray,
                }}
              >
                {p.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Reveal>
  );

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <div style={{ display: "flex", gap: 50 }}>
        {pool(
          "discrete graphics card",
          [
            {
              label: "VRAM · weights go here",
              gb: "24 GB",
              w: 150,
              tone: C.neon,
              usable: true,
            },
            {
              label: "system RAM · too far away",
              gb: "128 GB",
              w: 420,
              tone: C.gray,
              usable: false,
            },
          ],
          C.gray,
          t(713.5),
        )}
        {pool(
          "unified memory workstation",
          [
            {
              label: "one pool · the processor addresses all of it",
              gb: "512 GB",
              w: 590,
              tone: C.neon,
              usable: true,
            },
          ],
          C.neon,
          t(720.7),
        )}
      </div>

      <Reveal delay={t(726.3)} y={18}>
        <Sub delay={0} size={34} color={C.gray}>
          Slower arithmetic, and the only machine in the room where the model loads.
        </Sub>
      </Reveal>
    </AbsoluteFill>
  );
};

export const ActNineCard: SceneComponent = () => (
  <ChapterCard
    index="09"
    showKicker={false}
    title="Compression"
    subtitle="under one bit per weight"
  />
);
