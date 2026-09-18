import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { ControlLoop } from "../../shared/ControlLoop";
import { GroupMap } from "../../shared/GroupMap";
import { Icon } from "../../shared/Icons";
import { MemoryStack } from "../../shared/MemoryStack";
import { Reveal } from "../../shared/Reveal";
import { StageRail } from "../../shared/StageRail";
import { Highlight, Kicker, Sub, Title } from "../../shared/Type";
import { C, F, textGlow, useEnter } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** Three services, one gate. `GroupMap` draws the fan-in literally. */
export const SingleQueue: SceneComponent = ({ start }) => {
  const t = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={t(30.99)}>The fix</Kicker>
      <div style={{ height: 30 }} />
      <GroupMap
        sources={3}
        targets={1}
        sourceLabel="voice · music · image"
        targetLabel="one queue, one GPU"
        delay={t(31.55)}
        width={1000}
        height={300}
      />
      <div style={{ height: 20 }} />
      <Title delay={t(32.6)} size={46} align="center">
        A single queue in <Highlight delay={t(33.3)}>front of the card</Highlight>
      </Title>
    </AbsoluteFill>
  );
};

/** Before/after: idle services holding memory, then all but one letting go. */
export const UnloadFree: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const after = frame >= t(36.6);

  return (
    <AbsoluteFill style={{ justifyContent: "center", padding: 120 }}>
      <Kicker delay={t(34.37)}>Before a job starts</Kicker>
      <div style={{ height: 40 }} />
      {!after ? (
        <MemoryStack
          key="idle"
          segments={[
            { label: "voice", gb: 6, accent: C.neon },
            { label: "music", gb: 6.4, accent: C.teal },
            { label: "image", gb: 6.8, accent: C.qwen },
          ]}
          capacity={8}
          capacityLabel="8 GB card"
          width={1100}
          height={90}
          delay={t(34.37)}
          schematic="all resident, none running"
        />
      ) : (
        <MemoryStack
          key="running"
          segments={[{ label: "voice · running", gb: 6, accent: C.neon }]}
          capacity={8}
          capacityLabel="8 GB card"
          width={1100}
          height={90}
          delay={t(36.6)}
          schematic="music and image unloaded, memory freed"
        />
      )}
    </AbsoluteFill>
  );
};

/** One job at a time, then a hand-off — the rail advances past it. */
export const JobAlone: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const active = frame >= t(41.6) ? 1 : 0;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={t(39.19)}>One at a time</Kicker>
      <div style={{ height: 44 }} />
      <StageRail
        stages={[
          { label: "voice", sub: "runs, finishes" },
          { label: "music", sub: "next in line" },
          { label: "image", sub: "waiting" },
        ]}
        active={active}
        activeAt={t(41.6)}
        delay={t(39.19)}
        width={1100}
      />
    </AbsoluteFill>
  );
};

/** A one-line beat: cancellation is the same discipline, not a special case. */
export const CancelWorks: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 26,
          opacity: useEnter(t(43.77), 12),
        }}
      >
        <Icon name="cross" size={54} color={C.gray} />
        <span
          style={{
            fontFamily: F.bold,
            fontSize: 60,
            color: C.white,
          }}
        >
          Cancelling works the same way
        </span>
      </div>
    </AbsoluteFill>
  );
};

/** The health check as a closed loop with a hard deadline on the return rail. */
export const HealthCheck: SceneComponent = ({ start }) => {
  const t = rel(start);
  const frame = useCurrentFrame();
  const spentSec = interpolate(frame, [t(45.75), t(50.5)], [0, 15], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const restarted = frame >= t(50.5);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={t(45.75)}>Between chunks and frames</Kicker>
      <div style={{ height: 30 }} />
      <ControlLoop
        stages={[
          { label: "chunk" },
          { label: "frame" },
          { label: "check" },
        ]}
        rateLabel="15s deadline"
        returnAt={t(46.5)}
        budget={{
          total: 15,
          spent: spentSec,
          totalLabel: "15s",
          spentLabel: `${spentSec.toFixed(0)}s`,
          at: t(45.75),
        }}
        delay={t(45.75)}
        width={900}
      />
      {restarted ? (
        <Reveal delay={t(50.5)}>
          <div
            style={{
              marginTop: 20,
              fontFamily: F.bold,
              fontSize: 36,
              color: C.danger,
              textShadow: textGlow(C.danger, 0.9),
            }}
          >
            no answer → process restarted
          </div>
        </Reveal>
      ) : null}
    </AbsoluteFill>
  );
};

/** The closing summary — a callback to the GPU icon that opened the film. */
export const SimpleRules: SceneComponent = ({ start }) => {
  const t = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 24,
          opacity: useEnter(t(52.39), 14),
        }}
      >
        <Icon name="gpu" size={54} color={C.neon} />
        <Title delay={t(52.39)} size={54} align="left">
          Simple rules, one <Highlight delay={t(53.4)}>GPU</Highlight>
        </Title>
      </div>
      <div style={{ height: 46 }} />
      <BulletList
        items={["single queue", "exclusive access per job", "stall → restart, not a hang"]}
        delay={t(53.6)}
        stagger={10}
        size={30}
      />
      <div style={{ height: 30 }} />
      <Sub delay={t(54.6)} size={34} color={C.gray}>
        no surprises.
      </Sub>
    </AbsoluteFill>
  );
};
