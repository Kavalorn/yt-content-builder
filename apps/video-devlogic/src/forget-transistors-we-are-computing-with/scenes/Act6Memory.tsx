import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BulletList } from "../../shared/BulletList";
import { CarrierLane } from "../../shared/CarrierLane";
import { FlowChain } from "../../shared/FlowChain";
import { ForwardBackward } from "../../shared/ForwardBackward";
import { Ledger } from "../../shared/Ledger";
import { MemoryStack } from "../../shared/MemoryStack";
import { MemoryWall } from "../../shared/MemoryWall";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { ServerRack } from "../../shared/ServerRack";
import { StageRail } from "../../shared/StageRail";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, EASE_IO, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * A memory cell drawn as a well, with one carrier arriving at it: an electron
 * drops in and stays, a photon crosses the same well and keeps going.
 *
 * Scene-local on purpose, in the same way `OpticalMaze` is local to act 3. The
 * claim only works if both halves are the identical drawing with one variable
 * changed, so it is one component with a `mode`, and it has no life outside
 * this act.
 */
const Trap: React.FC<{
  mode: "electron" | "photon";
  /** Frame the carrier sets off from the left. */
  arriveAt: number;
  cellLabel?: string;
  /** Verdict printed under the cell once the outcome is settled. */
  stateLabel?: string;
  width?: number;
  height?: number;
  delay?: number;
}> = ({ mode, arriveAt, cellLabel = "memory cell", stateLabel, width = 1120, height = 320, delay = 0 }) => {
  const frame = useCurrentFrame();
  const accent = mode === "electron" ? C.qwen : C.neon;

  const cx = width / 2;
  const laneY = height * 0.3;
  const wellW = 250;
  const wellTop = height * 0.34;
  const floorY = height * 0.7;
  const restY = floorY - 30;

  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const t = frame - arriveAt;

  // The electron makes one trip and then never moves again.
  const ex = interpolate(t, [0, 28], [-40, cx], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_IO,
  });
  const drop = interpolate(t, [22, 36], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_IO,
  });
  const ey = laneY + drop * (restY - laneY);
  const settled = interpolate(t, [36, 50], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // The photon crosses, and crosses again — there is no state where it stops.
  const pass = 44;
  const px = -140 + ((t < 0 ? 0 : t % pass) / pass) * (width + 280);
  const verdict = interpolate(t, [mode === "electron" ? 44 : 50, mode === "electron" ? 58 : 64], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ opacity: appear }}>
      {/* the path past the cell */}
      <line x1={0} y1={laneY} x2={width} y2={laneY} stroke={`${C.gray}44`} strokeWidth={2} strokeDasharray="7 11" />

      {/* the well: three walls and an open top */}
      <path
        d={`M ${cx - wellW / 2} ${wellTop} L ${cx - wellW / 2} ${floorY} L ${cx + wellW / 2} ${floorY} L ${cx + wellW / 2} ${wellTop}`}
        fill={C.panel}
        stroke={`${C.gray}88`}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      {mode === "electron" ? (
        <rect
          x={cx - wellW / 2 + 3}
          y={restY - 18}
          width={wellW - 6}
          height={floorY - restY + 15}
          fill={accent}
          opacity={settled * 0.16}
        />
      ) : null}

      {mode === "electron" ? (
        <circle
          cx={ex}
          cy={ey + (settled > 0.9 ? Math.sin(frame / 13) * 2.5 : 0)}
          r={16}
          fill={accent}
          opacity={t < 0 ? 0 : 1}
          style={{ filter: `drop-shadow(0 0 16px ${accent})` }}
        />
      ) : (
        <rect
          x={px}
          y={laneY - 6}
          width={140}
          height={12}
          rx={6}
          fill={accent}
          opacity={t < 0 ? 0 : 1}
          style={{ filter: `drop-shadow(0 0 18px ${accent})` }}
        />
      )}

      <text
        x={cx}
        y={floorY + 40}
        textAnchor="middle"
        fill={C.white}
        style={{ fontFamily: F.mono, fontSize: 26, letterSpacing: 1 }}
      >
        {cellLabel}
      </text>
      {stateLabel ? (
        <text
          x={cx}
          y={floorY + 76}
          textAnchor="middle"
          fill={mode === "electron" ? accent : C.gray}
          opacity={verdict}
          style={{ fontFamily: F.regular, fontSize: 26 }}
        >
          {stateLabel}
        </text>
      ) : null}
    </svg>
  );
};

/** The word the act turns on, and the two halves it splits a model into. */
export const MemoryIsTheCatch: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(388.0)} to={r(392.6)}>
        <div style={{ textAlign: "center" }}>
          <Kicker delay={r(388.1)} accent={C.qwen}>
            Why the GPU is not going anywhere
          </Kicker>
          <div style={{ height: 30 }} />
          <Title delay={r(388.5)} size={196} accent={C.qwen}>
            Memory
          </Title>
          <div style={{ height: 30 }} />
          <Reveal delay={r(390.6)} y={14}>
            <Mono size={32} color={C.gray}>
              the one thing light is bad at
            </Mono>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(392.55)} to={r(397.32)}>
        <div style={{ width: 1300 }}>
          <Kicker delay={r(392.7)}>A model&rsquo;s life, in two halves</Kicker>
          <div style={{ height: 44 }} />
          <StageRail
            stages={[
              { label: "Training", sub: "build the weights" },
              { label: "Inference", sub: "use them" },
            ]}
            active={0}
            activeAt={r(394.6)}
            width={1300}
            size={26}
            delay={r(392.8)}
            stagger={10}
          />
          <div style={{ height: 40 }} />
          <Reveal delay={r(395.6)} y={14}>
            <Mono size={28} color={C.gray}>
              and the two halves do not want the same hardware
            </Mono>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What a training step holds, and the round trip it makes to hold it. */
export const TrainingLoop: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(397.45)} to={r(406.2)}>
        <div style={{ width: 1500 }}>
          <Kicker delay={r(397.55)} accent={C.qwen}>
            What training has to keep on the card
          </Kicker>
          <div style={{ height: 44 }} />
          <MemoryStack
            segments={[
              { label: "weights", gb: 14, accent: C.qwen },
              { label: "gradients", gb: 14, accent: C.qwen },
              { label: "optimiser states", gb: 84, accent: C.danger },
              { label: "activations", gb: 10, accent: C.teal },
            ]}
            capacity={80}
            capacityLabel="one H100 · 80 GB"
            scaleMax={130}
            schematic="7B parameters · mixed precision · Adam — computed, not measured"
            width={1500}
            height={300}
            delay={r(397.6)}
            stagger={10}
          />
          <div style={{ height: 40 }} />
          <Reveal delay={r(402.4)} y={14}>
            <Mono size={28} color={C.gray}>
              and all of it has to sit where the chip can reach it in nanoseconds
            </Mono>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(406.15)} to={r(415.26)}>
        <div style={{ width: 1440 }}>
          <Kicker delay={r(406.2)} accent={C.qwen}>
            Every single step
          </Kicker>
          <div style={{ height: 26 }} />
          <MemoryWall
            computeLabel="compute"
            computeSub="one training step"
            memoryLabel="memory"
            memorySub="where the weights live"
            payload="updated weights"
            trafficAt={r(406.7)}
            travel={42}
            moveCost={0.8}
            computeCost={0.3}
            moveLabel="read them, then write them back"
            computeCostLabel="the arithmetic"
            costsAt={r(411.2)}
            accent={C.qwen}
            width={1440}
            delay={r(406.25)}
          />
          <Reveal delay={r(413.0)} y={14}>
            <Mono size={28} color={C.gray}>
              and it repeats for as long as the training run lasts
            </Mono>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The same cell, offered an electron and then a photon. */
export const TrappedElectron: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(415.4)} to={r(424.8)}>
        <div style={{ width: 1120 }}>
          <Kicker delay={r(415.5)} accent={C.qwen}>
            Silicon is good at exactly this
          </Kicker>
          <div style={{ height: 24 }} />
          <Trap
            mode="electron"
            arriveAt={r(420.6)}
            cellLabel="memory cell"
            stateLabel="charge held · the state stays put"
            width={1120}
            height={330}
            delay={r(415.6)}
          />
          <div style={{ height: 26 }} />
          <Reveal delay={r(422.9)} y={14}>
            <Mono size={28} color={C.gray}>
              a charge sitting still in a cell — that is what a stored bit is
            </Mono>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(424.75)} to={r(428.86)}>
        <div style={{ width: 1120 }}>
          <Kicker delay={r(424.9)}>The same cell, offered a photon</Kicker>
          <div style={{ height: 24 }} />
          <Trap
            mode="photon"
            arriveAt={r(425.2)}
            cellLabel="memory cell"
            stateLabel="it crosses, and it is gone"
            width={1120}
            height={330}
            delay={r(424.95)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Why there is no optical memory, and the list training fails because of it. */
export const NoBoxForLight: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(429.0)} to={r(437.0)}>
        <div style={{ width: 1200 }}>
          <Kicker delay={r(429.1)}>You cannot put light in a box</Kicker>
          <div style={{ height: 22 }} />
          <Trap
            mode="photon"
            arriveAt={r(429.6)}
            cellLabel="a closed cell"
            stateLabel="it leaves at the speed of light, or it is absorbed"
            width={1200}
            height={330}
            delay={r(429.2)}
          />
          <div style={{ height: 26 }} />
          <Reveal delay={r(432.6)} y={14}>
            <Mono size={27} color={C.gray}>
              the workarounds — delay lines, ring resonators — hold light for nanoseconds, not seconds
            </Mono>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(436.95)} to={r(441.4)}>
        <div style={{ width: 1240 }}>
          <Kicker delay={r(437.0)}>What a training chip has to do</Kicker>
          <div style={{ height: 30 }} />
          <Ledger
            items={[
              { label: "multiply and accumulate", sub: "the arithmetic itself", state: "have" },
              { label: "run at full speed", sub: "no queueing for a bus", state: "have" },
              { label: "hold a value between steps", state: "missing", missAt: r(438.7) },
              { label: "update that value in place", state: "missing", missAt: r(439.2) },
            ]}
            delay={r(437.1)}
            stagger={8}
            width={1240}
            size={30}
            gate="training needs all four"
            gateAt={r(439.9)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Where training lands, and the half of the story that is still open. */
export const TrainingStaysElectronic: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(441.5)} to={r(451.2)}>
        <div style={{ display: "flex", alignItems: "center", gap: 96 }}>
          <ServerRack
            units={[
              { label: "8 × GPU", sub: "training node", u: 2 },
              { label: "8 × GPU", sub: "training node", u: 2 },
              { label: "8 × GPU", sub: "training node", u: 2 },
              { label: "8 × GPU", sub: "training node", u: 2 },
              { label: "network", u: 1, empty: true },
            ]}
            title="electronic"
            caption="where models get built"
            captionAt={r(443.4)}
            accent={C.qwen}
            width={380}
            height={560}
            delay={r(441.6)}
            stagger={5}
          />
          <div style={{ width: 760 }}>
            <Title delay={r(441.8)} size={66} align="left" accent={C.qwen}>
              Training stays electronic
            </Title>
            <div style={{ height: 40 }} />
            <BulletList
              items={[
                "billions of weights, rewritten every step",
                "an optimiser state kept beside every one of them",
                "both need memory that light does not have",
              ]}
              delays={[r(444.5), r(446.0), r(447.8)]}
              accent={C.qwen}
              size={32}
            />
          </div>
        </div>
      </Phase>

      <Phase from={r(451.15)} to={r(455.14)}>
        <div style={{ textAlign: "center" }}>
          <Kicker delay={r(451.25)}>But a model&rsquo;s life does not end there</Kicker>
          <div style={{ height: 44 }} />
          <FlowChain
            nodes={[
              { label: "train", sub: "once", accent: C.qwen },
              { label: "deploy", sub: "the weights freeze" },
              { label: "answer questions", sub: "every day after that", accent: C.neon },
            ]}
            delays={[r(451.4), r(452.4), r(453.4)]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Both directions, then one — and the word for the one. */
export const SecondPhase: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(455.25)} to={r(459.3)}>
        <div style={{ width: 1440 }}>
          <Kicker delay={r(455.35)} accent={C.qwen}>
            Training · both directions
          </Kicker>
          <div style={{ height: 24 }} />
          <ForwardBackward
            stages={[
              { label: "input" },
              { label: "layer 1" },
              { label: "layer 2" },
              { label: "layer 3" },
              { label: "loss" },
            ]}
            forwardLabel="forward · compute the answer"
            backwardLabel="backward · update every weight"
            forwardAt={r(455.8)}
            backwardAt={r(457.3)}
            travel={38}
            accent={C.neon}
            backColor={C.qwen}
            width={1440}
            delay={r(455.4)}
            stagger={6}
          />
        </div>
      </Phase>

      <Phase from={r(459.25)} to={r(467.43)}>
        <div style={{ width: 1400, textAlign: "center" }}>
          <Title delay={r(459.5)} size={190} accent={C.neon}>
            Inference
          </Title>
          <div style={{ height: 24 }} />
          <Sub delay={r(461.2)} size={40}>
            The second half of a model&rsquo;s life.
          </Sub>
          <div style={{ height: 60 }} />
          <CarrierLane mode="photon" width={1400} height={110} speed={0.85} delay={r(463.7)} />
          <div style={{ height: 34 }} />
          <Reveal delay={r(465.2)} y={14}>
            <Mono size={30} color={C.gray}>
              one direction, never stopping — which is all light can do
            </Mono>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
