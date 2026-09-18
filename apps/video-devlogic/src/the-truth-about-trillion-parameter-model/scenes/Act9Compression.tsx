import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BitWidth } from "../../shared/BitWidth";
import { ChapterCard } from "../../shared/ChapterCard";
import { Icon } from "../../shared/Icons";
import { MemoryStack } from "../../shared/MemoryStack";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { StatCard } from "../../shared/Stat";
import { TernaryGrid } from "../../shared/TernaryGrid";
import { Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, mixHex, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** The size of one weight, before and after. */
export const SubOneBit: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 66 }}>
      <BitWidth
        delay={t(739.8)}
        cell={44}
        gap={7}
        labelWidth={300}
        label="one weight today"
        total="16 bits"
        accent={C.gray}
        dim
        fields={[{ label: "16-bit float", bits: 16 }]}
      />

      <BitWidth
        delay={t(747.0)}
        cell={44}
        gap={7}
        labelWidth={300}
        label="one weight, compressed"
        total="under 1 bit"
        accent={C.neon}
        note="QMoE · proven on a production-scale sparse model"
        fields={[{ label: "QMoE", bits: 0.8 }]}
      />
    </AbsoluteFill>
  );
};

/** The alphabet that makes it possible, and the symbol that does the work. */
export const Ternary: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <TernaryGrid
        delay={t(753.6)}
        rows={8}
        cols={16}
        cell={44}
        gap={7}
        zeros={0.58}
        seed={11}
        legend
        holes
        holesAt={t(757.0)}
        stagger={0.35}
        label="every weight is one of three values"
        note="the zeros are not stored at all — they are encoded away"
        noteAt={t(761.0)}
      />
    </AbsoluteFill>
  );
};

/** The headline result, in the unit that decides whether it runs. */
export const SwitchShrunk: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={t(767.7)} size={50}>
        Switch Transformer · 1.6T parameters
      </Title>

      <div style={{ height: 56 }} />

      <BarCompare
        delay={t(768.4)}
        stagger={22}
        width={1180}
        barHeight={76}
        max={3100}
        items={[
          { label: "as trained", value: 3000, display: "3 TB", accent: C.gray },
          { label: "compressed", value: 160, display: "160 GB", accent: C.neon },
        ]}
      />

      <div style={{ height: 60 }} />

      <Reveal delay={t(774.8)} y={18}>
        <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
          <StatCard value="0.8" label="bits per weight" accent={C.neon} delay={0} />
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <Icon name="check" size={38} color={C.neon} />
            <span style={{ fontFamily: F.regular, fontSize: 34, color: C.white }}>
              benchmark scores essentially unchanged
            </span>
          </div>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The same track as the act 8 failure, with the bar now inside the line. */
export const FitsWorkstation: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 22, marginBottom: 52 }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <Reveal key={i} delay={t(781.4 + i * 0.12)} duration={11} y={14}>
            <div
              style={{
                width: 128,
                padding: "22px 0",
                borderRadius: 12,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 10,
                background: `${C.panel}55`,
                border: `1px solid ${C.neon}66`,
              }}
            >
              <Icon name="gpu" size={34} color={C.neon} />
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>
                24 GB
              </span>
            </div>
          </Reveal>
        ))}
      </div>

      <MemoryStack
        delay={t(782.2)}
        width={1280}
        height={88}
        capacity={192}
        capacityLabel="8 desktop cards · 192 GB"
        scaleMax={230}
        segments={[{ label: "1.6T parameters, compressed", gb: 160, accent: C.neon }]}
      />

      <div style={{ height: 44 }} />

      <Reveal delay={t(783.9)} y={16}>
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 40,
            color: C.neon,
            textShadow: textGlow(C.neon, 0.8),
          }}
        >
          it fits
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** Where new experts come from when nobody has the budget to train them. */
export const Upcycling: SceneComponent = ({ start }) => {
  const t = rel(start);

  const copy = (i: number, noisy: boolean) => (
    <div
      style={{
        width: 128,
        height: 150,
        borderRadius: 12,
        background: noisy ? `${mixHex(C.neon, C.qwen, (i % 8) / 7)}22` : `${C.neon}1e`,
        border: `1px solid ${noisy ? mixHex(C.neon, C.qwen, (i % 8) / 7) : `${C.neon}88`}`,
        boxShadow: noisy ? glow(mixHex(C.neon, C.qwen, (i % 8) / 7), 0.3) : "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: F.mono,
        fontSize: 24,
        color: C.gray,
      }}
    >
      {`E${i + 1}`}
    </div>
  );

  return (
    <AbsoluteFill>
      <Phase from={t(786.81)} to={t(800.2)}>
        <div style={{ display: "flex", alignItems: "center", gap: 60 }}>
          <Reveal delay={t(787.2)} duration={14} y={18}>
            <div
              style={{
                width: 220,
                height: 320,
                borderRadius: 14,
                background: `${C.panel}77`,
                border: `1px solid ${C.gray}66`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 14,
              }}
            >
              <Icon name="database" size={44} color={C.gray} />
              <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>
                dense
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>
                a checkpoint
              </span>
              <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>
                you already paid for
              </span>
            </div>
          </Reveal>

          <span style={{ fontFamily: F.mono, fontSize: 44, color: C.gray }}>▸</span>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 128px)", gap: 18 }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <Reveal key={i} delay={t(794.0 + i * 0.22)} duration={12} y={14}>
                {copy(i, false)}
              </Reveal>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={t(800.2)} to={t(808.09)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={t(800.9)}>Drop-upcycling</Kicker>
          <div style={{ height: 44 }} />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 128px)", gap: 18 }}>
            {Array.from({ length: 8 }).map((_, i) => (
              <Reveal key={i} delay={t(801.4 + i * 0.18)} duration={12} y={14}>
                {copy(i, true)}
              </Reveal>
            ))}
          </div>
          <div style={{ height: 46 }} />
          <Reveal delay={t(804.4)} y={18}>
            <Sub delay={0} size={34} color={C.white}>
              Structured noise on the copies, so they cannot stay the same expert.
            </Sub>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What the trick costs, and where it leaves the hardware. */
export const CutCost: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={t(808.09)} to={t(820.5)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={t(808.4)}>Training compute to reach the same quality</Kicker>
          <div style={{ height: 54 }} />
          <BarCompare
            delay={t(809.0)}
            stagger={22}
            width={1120}
            barHeight={74}
            max={105}
            items={[
              { label: "from scratch", value: 100, display: "100%", accent: C.gray },
              { label: "upcycled", value: 25, display: "25%", accent: C.neon },
            ]}
          />
          <div style={{ height: 54 }} />
          <Reveal delay={t(815.1)} y={18}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <Icon name="check" size={36} color={C.neon} />
              <span style={{ fontFamily: F.regular, fontSize: 34, color: C.white }}>
                matching the dense model it was built from
              </span>
            </div>
          </Reveal>
        </div>
      </Phase>

      <Phase from={t(820.5)} to={t(829.19)}>
        <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
          {[
            { icon: "server" as const, label: "server farm", tone: C.gray, at: 821.2 },
            { icon: "cpu" as const, label: "one workstation", tone: C.neon, at: 822.6 },
          ].map((n, i) => (
            <Reveal key={n.label} delay={t(n.at)} duration={14} y={18}>
              <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
                {i === 1 ? (
                  <span style={{ fontFamily: F.mono, fontSize: 44, color: C.gray }}>
                    ▸
                  </span>
                ) : null}
                <div
                  style={{
                    width: 420,
                    padding: "40px 30px",
                    borderRadius: 16,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 20,
                    background: `${C.panel}55`,
                    border: `1px solid ${n.tone}66`,
                    boxShadow: i === 1 ? glow(C.neon, 0.4) : "none",
                  }}
                >
                  <Icon name={n.icon} size={54} color={n.tone} />
                  <span style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>
                    {n.label}
                  </span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

export const ActTenCard: SceneComponent = () => (
  <ChapterCard
    index="10"
    showKicker={false}
    title="What it actually means"
    subtitle="the end of the monolith"
  />
);
