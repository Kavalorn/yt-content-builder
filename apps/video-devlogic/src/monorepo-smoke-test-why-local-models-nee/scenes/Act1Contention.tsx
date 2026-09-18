import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CostSheet } from "../../shared/CostSheet";
import { Icon } from "../../shared/Icons";
import { MemoryStack } from "../../shared/MemoryStack";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { ServerRack } from "../../shared/ServerRack";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, glow, textGlow, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * The retention gate. One GPU, three services all wanting it at once — drawn
 * before a word of explanation, because the picture is the whole claim.
 */
export const GpuMagnet: SceneComponent = ({ start }) => {
  const t = rel(start);
  const enter = useEnter(t(0.58), 14);

  const models = [
    { icon: "mic" as const, label: "voice" },
    { icon: "layers" as const, label: "music" },
    { icon: "sparkle" as const, label: "image" },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Reveal delay={t(0.0)} y={-10}>
        <Kicker delay={0}>Monorepo smoke test</Kicker>
      </Reveal>

      <div style={{ height: 30 }} />

      <div
        style={{
          display: "flex",
          gap: 60,
          opacity: enter,
          transform: `translateY(${(1 - enter) * 18}px)`,
        }}
      >
        {models.map((m) => (
          <div
            key={m.label}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 10,
            }}
          >
            <Icon name={m.icon} size={40} color={C.gray} />
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 20,
                color: C.gray,
                letterSpacing: 1,
              }}
            >
              {m.label}
            </span>
          </div>
        ))}
      </div>

      <div style={{ height: 26 }} />
      <Icon name="download" size={30} color={C.neon} style={{ opacity: enter }} />
      <div style={{ height: 26 }} />

      <div
        style={{
          padding: 34,
          borderRadius: 24,
          background: `${C.neon}14`,
          border: `1px solid ${C.neon}66`,
          boxShadow: glow(C.neon, 0.8),
          opacity: enter,
        }}
      >
        <Icon name="gpu" size={90} color={C.neon} />
      </div>

      <div style={{ height: 46 }} />
      <Title delay={t(0.58)} size={54} align="center">
        Every local AI tool wants{" "}
        <Highlight delay={t(1.3)}>your graphics card</Highlight>
      </Title>
    </AbsoluteFill>
  );
};

/** Each model fits the card alone — three honest bars, none of them touching the ceiling. */
export const ThreeModels: SceneComponent = ({ start }) => {
  const t = rel(start);

  const rows = [
    { label: "voice", gb: 6, accent: C.neon, delay: t(4.78) },
    { label: "music", gb: 6.4, accent: C.teal, delay: t(6.3) },
    { label: "image", gb: 6.8, accent: C.qwen, delay: t(7.8) },
  ];

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={t(4.78)}>Alone, each one fits</Kicker>
      <div style={{ height: 40 }} />
      {rows.map((r) => (
        <div key={r.label} style={{ marginBottom: 30 }}>
          <MemoryStack
            segments={[{ label: r.label, gb: r.gb, accent: r.accent }]}
            capacity={8}
            capacityLabel="8 GB card"
            width={1100}
            height={54}
            delay={r.delay}
          />
        </div>
      ))}
    </AbsoluteFill>
  );
};

/** Stack the same three loads at once and the same ceiling turns them red. */
export const TogetherCannot: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const question = frame >= t(12.5);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      {!question ? (
        <Reveal delay={t(10.86)}>
          <Title delay={t(10.86)} size={54} align="left">
            Together, they <Highlight accent={C.danger} delay={t(11.3)}>cannot</Highlight>.
          </Title>
          <div style={{ height: 50 }} />
          <MemoryStack
            segments={[
              { label: "voice", gb: 6, accent: C.neon },
              { label: "music", gb: 6.4, accent: C.teal },
              { label: "image", gb: 6.8, accent: C.qwen },
            ]}
            capacity={8}
            capacityLabel="8 GB card"
            width={1100}
            height={90}
            delay={t(10.86)}
          />
        </Reveal>
      ) : (
        <Reveal delay={t(12.5)} key="q">
          <Title delay={t(12.5)} size={58} align="center">
            What happens when two start at once?
          </Title>
        </Reveal>
      )}
    </AbsoluteFill>
  );
};

/** The crash, named plainly, with the detail that makes it sting. */
export const OutOfMemory: SceneComponent = ({ start }) => {
  const t = rel(start);
  const enter = useEnter(t(15.2), 12);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Panel
        delay={t(15.2)}
        accent={C.danger}
        padding={54}
        width={1000}
        style={{ textAlign: "center" }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 20,
            opacity: enter,
          }}
        >
          <Icon name="cross" size={54} color={C.danger} />
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 68,
              color: C.danger,
              textShadow: textGlow(C.danger, 1),
              letterSpacing: 1,
            }}
          >
            OUT OF MEMORY
          </span>
        </div>

        <div style={{ height: 30 }} />

        <Reveal delay={t(17.4)}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 16,
            }}
          >
            <Icon name="clock" size={30} color={C.gray} />
            <span style={{ fontFamily: F.regular, fontSize: 32, color: C.gray }}>
              usually the one that's been running for an hour
            </span>
          </div>
        </Reveal>
      </Panel>
    </AbsoluteFill>
  );
};

/** A held breath before the fix — no imagery, just the claim. */
export const BoringFix: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Title delay={t(19.82)} size={62} align="center">
        The fix is <Highlight delay={t(20.6)}>boring</Highlight>.
      </Title>
      <div style={{ height: 26 }} />
      <Sub delay={t(21.3)} size={38} color={C.gray}>
        That is why it works.
      </Sub>
    </AbsoluteFill>
  );
};

/** Each model gets its own service, and the first load is the only one that pays. */
export const LongLived: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const phase2 = frame >= t(25.32);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", padding: 100 }}>
      {!phase2 ? (
        <>
          <Kicker delay={t(22.54)}>Long-lived services</Kicker>
          <div style={{ height: 34 }} />
          <ServerRack
            title="ONE PROCESS PER MODEL"
            units={[
              { label: "voice service", sub: "resident", accent: C.neon },
              { label: "music service", sub: "resident", accent: C.teal },
              { label: "image service", sub: "resident", accent: C.qwen },
            ]}
            width={420}
            height={340}
            delay={t(22.54)}
          />
        </>
      ) : (
        <Reveal delay={t(25.32)} key="cost">
          <CostSheet
            title="loading the weights"
            lines={[
              {
                label: "first job",
                price: "full load",
                weight: 1,
                accent: C.qwen,
              },
              {
                label: "every job after",
                price: "already resident",
                weight: 0.15,
                accent: C.neon,
                at: 0,
                zeroAt: 6,
                zeroPrice: "free",
              },
            ]}
            width={980}
            delay={t(25.32)}
          />
          <div style={{ height: 30 }} />
          <Sub delay={t(27.4)} size={34} color={C.gray}>
            weights stay resident between jobs — nobody pays the loading cost twice.
          </Sub>
        </Reveal>
      )}
    </AbsoluteFill>
  );
};
