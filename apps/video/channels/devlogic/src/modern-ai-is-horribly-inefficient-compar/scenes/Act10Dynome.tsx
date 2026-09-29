import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BranchFork } from "../../shared/BranchFork";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { Ledger } from "../../shared/Ledger";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { SpikeRaster } from "../../shared/SpikeRaster";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, glow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

const centred: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 100,
};

/** Roads and junctions, and nothing at all about what is moving on them. */
const StreetMap: React.FC<{ delay: number }> = ({ delay }) => {
  const frame = useCurrentFrame();
  const W = 1080;
  const H = 400;
  const p = interpolate(frame, [delay, delay + 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const road = (x1: number, y1: number, x2: number, y2: number, w: number, i: number) => {
    const d = delay + i * 3;
    const q = interpolate(frame, [d, d + 22], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    return (
      <line
        key={`${x1}-${y1}-${x2}-${y2}`}
        x1={x1}
        y1={y1}
        x2={x1 + (x2 - x1) * q}
        y2={y1 + (y2 - y1) * q}
        stroke={`${C.gray}55`}
        strokeWidth={w}
        strokeLinecap="round"
      />
    );
  };

  return (
    <svg width={W} height={H} style={{ display: "block", opacity: p > 0 ? 1 : 0 }}>
      {road(30, 70, W - 30, 70, 16, 0)}
      {road(30, 200, W - 30, 200, 26, 1)}
      {road(30, 330, W - 30, 330, 16, 2)}
      {road(150, 20, 150, H - 20, 16, 3)}
      {road(420, 20, 420, H - 20, 24, 4)}
      {road(700, 20, 700, H - 20, 16, 5)}
      {road(920, 20, 920, H - 20, 20, 6)}
      {road(60, 370, W - 60, 40, 12, 7)}
      {[
        [150, 70],
        [420, 200],
        [700, 330],
        [920, 70],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={7} fill={`${C.neon}aa`} opacity={p} />
      ))}
    </svg>
  );
};

/** Four junctions, each with a strength the chemistry is free to move. */
const SynapseRow: React.FC<{
  gains: number[];
  after: number[];
  delay: number;
  washAt: number;
  changeAt: number;
}> = ({ gains, after, delay, washAt, changeAt }) => {
  const frame = useCurrentFrame();
  const W = 1180;
  const H = 300;
  const wash = interpolate(frame, [washAt, washAt + 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const shift = interpolate(frame, [changeAt, changeAt + 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ position: "relative", width: W, height: H }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 18,
          background: `radial-gradient(70% 120% at 50% 50%, ${C.minimax}44, transparent 70%)`,
          opacity: wash,
        }}
      />
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {gains.map((g, i) => {
          const x = 110 + i * 290;
          const y = 120;
          const level = g + (after[i] - g) * shift;
          const d = delay + i * 8;
          const q = interpolate(frame, [d, d + 16], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const up = after[i] >= g;
          return (
            <g key={i} opacity={q}>
              <line x1={x - 70} y1={y} x2={x - 16} y2={y} stroke={C.gray} strokeWidth={4} />
              <circle cx={x - 4} cy={y} r={20} fill={`${C.neon}33`} stroke={C.neon} strokeWidth={2} />
              {[0, 1, 2].map((k) => (
                <circle
                  key={k}
                  cx={x + 26 + k * 13}
                  cy={y - 6 + ((k * 7) % 13)}
                  r={3.4}
                  fill={C.neon}
                  opacity={0.4 + 0.6 * wash}
                />
              ))}
              <rect
                x={x + 74}
                y={y - 30}
                width={16}
                height={60}
                rx={5}
                fill={`${C.teal}44`}
                stroke={C.teal}
                strokeWidth={2}
              />
              <rect x={x - 62} y={y + 58} width={168} height={12} rx={6} fill="rgba(255,255,255,0.07)" />
              <rect
                x={x - 62}
                y={y + 58}
                width={168 * level}
                height={12}
                rx={6}
                fill={shift > 0.05 ? (up ? C.neon : C.qwen) : C.gray}
              />
              <text
                x={x - 62}
                y={y + 104}
                fill={C.gray}
                fontFamily={F.regular}
                fontSize={20}
              >
                synapse gain
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};

/** The word, then the thing the word is complaining about. */
export const StaticStreetMap: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(5.0)}>
        <Kicker delay={at(0.54)}>The missing layer</Kicker>
        <div style={{ height: 38 }} />
        <Title delay={at(0.9)} size={120} align="center">
          The Dynome
        </Title>
      </Phase>

      <Phase from={at(4.8)} to={at(16.02)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <StreetMap delay={at(4.9)} />
          <div style={{ height: 34 }} />
          <div style={{ display: "flex", gap: 26 }}>
            {["moving traffic", "roadblocks", "changing speed limits"].map((t, i) => (
              <Reveal key={t} delay={at(7.8) + i * 16} y={14}>
                <div
                  style={{
                    padding: "14px 30px",
                    borderRadius: 999,
                    border: `1px dashed ${C.gray}66`,
                    fontFamily: F.regular,
                    fontSize: 26,
                    color: C.gray,
                    textDecoration: "line-through",
                    textDecorationColor: `${C.danger}99`,
                  }}
                >
                  {t}
                </div>
              </Reveal>
            ))}
          </div>
          <div style={{ height: 24 }} />
          <Mono delay={at(12.4)} size={28}>
            a map of the roads is not a model of the city
          </Mono>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The chemistry that rewrites the network without touching a wire. */
export const ChemicalWash: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <div style={{ display: "flex", gap: 24 }}>
        <Chip delay={at(0.4)} size={26} accent={C.minimax}>
          dopamine
        </Chip>
        <Chip delay={at(1.4)} size={26} accent={C.minimax}>
          serotonin
        </Chip>
      </div>
      <div style={{ height: 34 }} />
      <SynapseRow
        gains={[0.55, 0.62, 0.48, 0.6]}
        after={[0.9, 0.3, 0.82, 0.25]}
        delay={at(0.6)}
        washAt={at(3.2)}
        changeAt={at(8.6)}
      />
      <div style={{ height: 20 }} />
      <Sub delay={at(10.4)} size={32} align="center">
        The wiring never moves. The behaviour does.
      </Sub>
    </AbsoluteFill>
  );
};

/** What the instruments cannot resolve, drawn as the smear it is. */
export const TimingProblem: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>What the instruments miss</Kicker>
      <div style={{ height: 40 }} />
      <SpikeRaster
        rows={17}
        cols={42}
        density={0.06}
        rowHeight={24}
        colWidth={28}
        label="exact firing times, across millions of cells at once"
        blur={5}
        blurAt={at(2.4)}
        axisLabel="time"
        delay={at(0.3)}
        revealOver={60}
      />
      <div style={{ height: 44 }} />
      <Sub delay={at(6.9)} size={32} align="center">
        Which is the whole debate about emulating a brain
      </Sub>
    </AbsoluteFill>
  );
};

/** What you are left holding if you only ever scan the anatomy. */
export const PhilosophicalZombie: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(14.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(0.1)}>Anatomy only</Kicker>
          <div style={{ height: 54 }} />
          <FlowChain
            nodes={[
              { label: "Static scan", sub: "every wire, none of the chemistry" },
              { label: "Petabytes", sub: "faithfully stored" },
              { label: "Statistical emulator", sub: "an impression of the animal" },
            ]}
            delays={[at(0.5), at(3.4), at(7.4)]}
            nodeWidth={350}
            lossy
          />
        </div>
      </Phase>

      <Phase from={at(14.4)} to={at(20.42)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Title delay={at(14.6)} size={82} align="center">
            The philosophical zombie
          </Title>
          <div style={{ height: 46 }} />
          <Ledger
            items={[
              { label: "Reproduces the behaviour", state: "have", at: at(15.6) },
              {
                label: "Anything it is like to be it",
                state: "missing",
                at: at(17.0),
                missAt: at(17.6),
              },
            ]}
            width={1000}
            size={34}
            numbered={false}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The two halves that have to arrive together. */
export const RealRevolution: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Reveal delay={at(0.4)} y={18}>
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 34,
            color: C.gray,
            textDecoration: "line-through",
            textDecorationColor: `${C.danger}bb`,
          }}
        >
          a larger transformer and another substation
        </div>
      </Reveal>
      <div style={{ height: 56 }} />
      <div style={{ display: "flex", gap: 40 }}>
        <Panel delay={at(7.7)} accent={C.neon} active padding={34} width={520}>
          <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, textAlign: "center" }}>
            Sparse spiking hardware
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, textAlign: "center" }}>
            physical, event-driven
          </div>
        </Panel>
        <Panel delay={at(9.4)} accent={C.minimax} active padding={34} width={520}>
          <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white, textAlign: "center" }}>
            Chemical modulation
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, textAlign: "center" }}>
            gain that moves at runtime
          </div>
        </Panel>
      </div>
      <div style={{ height: 26 }} />
      <Reveal delay={at(11.0)} y={14}>
        <div style={{ fontFamily: F.bold, fontSize: 48, color: C.gray }}>↓</div>
      </Reveal>
      <div style={{ height: 18 }} />
      <Reveal delay={at(11.6)} y={18}>
        <div
          style={{
            padding: "22px 56px",
            borderRadius: 16,
            border: `1px solid ${C.neon}88`,
            background: `${C.neon}12`,
            boxShadow: glow(C.neon, 0.5),
            fontFamily: F.bold,
            fontSize: 42,
            color: C.neon,
          }}
        >
          the machine worth building
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};

/** The fork is left open, because the video is asking, not answering. */
export const TheQuestion: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <BranchFork
        trunk={{ label: "The first real machine mind", sub: "whenever it shows up" }}
        branches={[
          { label: "Warehouse-scale silicon", sub: "clusters, megawatts", accent: C.danger },
          { label: "A chip the size of an insect brain", sub: "milliwatts", accent: C.neon },
        ]}
        active={null}
        width={1440}
        height={400}
        delay={at(0.3)}
      />
      <div style={{ height: 50 }} />
      <Reveal delay={at(7.8)} y={20}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <Icon name="users" size={40} color={C.neon} />
          <span style={{ fontFamily: F.bold, fontSize: 46, color: C.white }}>
            Your call — comments below
          </span>
        </div>
      </Reveal>
    </AbsoluteFill>
  );
};
