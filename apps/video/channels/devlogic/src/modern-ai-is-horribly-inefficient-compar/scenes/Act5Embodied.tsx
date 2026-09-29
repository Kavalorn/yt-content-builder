import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { AppWindow } from "../../shared/AppWindow";
import { Chip } from "../../shared/Chip";
import { CircuitGraph } from "../../shared/CircuitGraph";
import { FlowChain } from "../../shared/FlowChain";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { ScheduleLanes } from "../../shared/ScheduleLanes";
import { SplitCompare } from "../../shared/SplitCompare";
import { Terminal } from "../../shared/Terminal";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { off, type SceneComponent } from "../timeline";

const centred: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/** A game viewport, drawn as geometry: a corridor, a floor and a crosshair. */
const Viewport: React.FC<{ width: number; height: number; hitAt?: number; tint?: string }> = ({
  width,
  height,
  hitAt,
  tint = C.neon,
}) => {
  const frame = useCurrentFrame();
  const hit =
    hitAt === undefined
      ? 0
      : interpolate(frame, [hitAt, hitAt + 6, hitAt + 26], [0, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  const cx = width / 2;
  const cy = height * 0.5;

  return (
    <svg width={width} height={height} style={{ display: "block" }}>
      <rect x={0} y={0} width={width} height={height} fill="#0b0e11" />
      {Array.from({ length: 9 }, (_, i) => {
        const t = (i + 1) / 10;
        return (
          <line
            key={`f${i}`}
            x1={-width * 0.6 + width * 2.2 * t}
            y1={height}
            x2={cx + (t - 0.5) * width * 0.34}
            y2={cy}
            stroke={`${tint}33`}
            strokeWidth={1}
          />
        );
      })}
      {Array.from({ length: 5 }, (_, i) => {
        const t = (i + 1) / 6;
        const y = cy + (height - cy) * t * t;
        return (
          <line key={`h${i}`} x1={0} y1={y} x2={width} y2={y} stroke={`${tint}22`} strokeWidth={1} />
        );
      })}
      <polygon
        points={`0,0 ${cx * 0.62},${cy * 0.72} ${cx * 0.62},${cy * 1.4} 0,${height}`}
        fill={`${tint}10`}
        stroke={`${tint}55`}
        strokeWidth={1.5}
      />
      <polygon
        points={`${width},0 ${width - cx * 0.62},${cy * 0.72} ${width - cx * 0.62},${cy * 1.4} ${width},${height}`}
        fill={`${tint}10`}
        stroke={`${tint}55`}
        strokeWidth={1.5}
      />
      <rect
        x={cx * 0.62}
        y={cy * 0.72}
        width={width - cx * 1.24}
        height={cy * 0.68}
        fill={`${tint}08`}
        stroke={`${tint}44`}
        strokeWidth={1.5}
      />
      <g stroke={tint} strokeWidth={2} opacity={0.8}>
        <line x1={cx - 16} y1={cy + 40} x2={cx - 5} y2={cy + 40} />
        <line x1={cx + 5} y1={cy + 40} x2={cx + 16} y2={cy + 40} />
        <line x1={cx} y1={cy + 24} x2={cx} y2={cy + 35} />
        <line x1={cx} y1={cy + 45} x2={cx} y2={cy + 56} />
      </g>
      {hit > 0 ? (
        <rect x={0} y={0} width={width} height={height} fill={C.danger} opacity={hit * 0.45} />
      ) : null}
    </svg>
  );
};

/** Four keys; one of them is being held. */
const DPad: React.FC<{ at: number; size?: number }> = ({ at, size = 150 }) => {
  const frame = useCurrentFrame();
  const on = interpolate(frame, [at, at + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const k = size / 3;
  const key = (x: number, y: number, lit: boolean) => (
    <rect
      x={x * k}
      y={y * k}
      width={k - 6}
      height={k - 6}
      rx={6}
      fill={lit ? `${C.neon}` : `${C.gray}18`}
      opacity={lit ? 0.35 + 0.65 * on : 1}
      stroke={lit ? C.neon : `${C.gray}55`}
      strokeWidth={1.5}
    />
  );
  return (
    <svg width={size} height={size}>
      {key(1, 0, false)}
      {key(0, 1, false)}
      {key(1, 1, false)}
      {key(2, 1, true)}
    </svg>
  );
};

/** The dataset comes out, and within days it is inside a game loop. */
export const IntoTheGame: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(8.4)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(0.74)}>Days after the release</Kicker>
          <div style={{ height: 40 }} />
          <Terminal
            title="fly-agent"
            lines={[
              "python run_agent.py --brain malecns-v1 --env game",
              "# 166,000 neurons · 125M synapses loaded",
              "# no reward model, no training loop",
            ]}
            typeAt={at(1.2)}
            cps={26}
            width={1040}
            fontSize={28}
          />
        </div>
      </Phase>

      <Phase from={at(8.2)} to={at(11.9)}>
        <div style={{ display: "flex", gap: 60, alignItems: "center" }}>
          <AppWindow title="doom · headless" width={660} height={400} delay={at(8.3)} dim={0.15}>
            <Viewport width={660} height={330} />
          </AppWindow>
          <AppWindow title="mario 64 · emulator" width={660} height={400} delay={at(9.5)} dim={0.15}>
            <Viewport width={660} height={330} tint={C.qwen} />
          </AppWindow>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Pixels into eyes, and pain into two named cells. */
export const EyesAndPain: SceneComponent = () => {
  const at = off;
  const frame = useCurrentFrame();
  const painOn = interpolate(frame, [at(5.5), at(6.3)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "row", gap: 70 }}>
      <AppWindow title="frame buffer" width={620} height={380} delay={at(0.2)} dim={0.1}>
        <Viewport width={620} height={310} hitAt={at(5.4)} />
      </AppWindow>

      <div style={{ display: "flex", flexDirection: "column", gap: 44 }}>
        <Reveal delay={at(0.8)} y={18}>
          <div>
            <Mono size={24}>pixels in</Mono>
            <div style={{ display: "flex", gap: 14, marginTop: 14 }}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  style={{
                    width: 62,
                    height: 62,
                    borderRadius: "50%",
                    border: `2px solid ${C.neon}`,
                    background: `${C.neon}1e`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: F.mono,
                    fontSize: 20,
                    color: C.neon,
                    opacity: interpolate(frame, [at(1.0) + i * 6, at(1.0) + i * 6 + 12], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: EASE,
                    }),
                  }}
                >
                  {`R${i + 1}`}
                </div>
              ))}
            </div>
            <div style={{ fontFamily: F.regular, fontSize: 22, color: C.gray, marginTop: 12 }}>
              virtual photoreceptors
            </div>
          </div>
        </Reveal>

        <div style={{ opacity: painOn }}>
          <Mono size={24}>damage in</Mono>
          <div style={{ display: "flex", gap: 18, marginTop: 14, alignItems: "center" }}>
            {[0, 1].map((i) => (
              <div
                key={i}
                style={{
                  width: 74,
                  height: 74,
                  borderRadius: "50%",
                  border: `2px solid ${C.danger}`,
                  background: `${C.danger}22`,
                  boxShadow: `0 0 ${18 + painOn * 16}px ${C.danger}66`,
                }}
              />
            ))}
            <div style={{ marginLeft: 14 }}>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 34,
                  color: C.danger,
                  textShadow: textGlow(C.danger, 0.8),
                }}
              >
                PPL101
              </div>
              <div style={{ fontFamily: F.regular, fontSize: 22, color: C.gray }}>
                two dopamine cells, negative signal
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** One named route, end to end — and what its last cell is wired to. */
export const ToTheMotorCell: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>One route through the animal</Kicker>
      <div style={{ height: 36 }} />
      <CircuitGraph
        layers={[
          { label: "photoreceptors", nodes: 6 },
          { nodes: 11 },
          { nodes: 9 },
          { label: "descending neuron", nodes: 5 },
        ]}
        path={[1, 5, 3, 2]}
        pathLabels={["R1–R6", null, null, "DNg13"]}
        pathAt={at(5.0)}
        pulseAt={at(6.0)}
        pulseEvery={44}
        width={1300}
        height={420}
        delay={at(0.3)}
        stagger={9}
      />
      {/* room for the column captions, which sit below the graph box */}
      <div style={{ height: 100 }} />
      <div style={{ display: "flex", gap: 90, alignItems: "center" }}>
        <Reveal delay={at(11.3)} y={18}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>in the insect</div>
            <div style={{ fontFamily: F.regular, fontSize: 25, color: C.gray, marginTop: 8 }}>
              the legs move
            </div>
          </div>
        </Reveal>
        <Reveal delay={at(11.5)} y={18}>
          <div style={{ width: 2, height: 90, background: `${C.gray}44` }} />
        </Reveal>
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          <DPad at={at(15.4)} />
          <div style={{ textAlign: "left" }}>
            <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>in the engine</div>
            <div style={{ fontFamily: F.regular, fontSize: 25, color: C.gray, marginTop: 8 }}>
              the key goes down
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** From novelty to method: anatomy as a graph, bolted to a physics body. */
export const GraphModel: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Reveal delay={at(0.5)} y={18}>
        <Chip size={26} solid>
          Fly connectomic Graph Model
        </Chip>
      </Reveal>
      <div style={{ height: 60 }} />
      <FlowChain
        nodes={[
          { label: "Connectome", sub: "static anatomy" },
          { label: "Directed graph", sub: "messages along real edges" },
          { label: "Simulated body", sub: "MuJoCo physics" },
        ]}
        delays={[at(1.2), at(5.8), at(11.0)]}
        nodeWidth={340}
      />
      <div style={{ height: 56 }} />
      <Sub delay={at(12.4)} size={31} align="center">
        Nothing in the graph was designed for walking
      </Sub>
    </AbsoluteFill>
  );
};

/** The comparison that matters: how long each one takes to stand up. */
export const NoTraining: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>Time to a body that stays upright</Kicker>
      <div style={{ height: 48 }} />
      <ScheduleLanes
        lanes={[
          {
            label: "Standard model",
            sub: "policy learned from scratch",
            spans: [
              { from: 0, to: 5, label: "trial and error", accent: C.danger, at: at(0.6) },
              { from: 5, to: 6, label: "walks", accent: C.qwen, at: at(4.2) },
            ],
          },
          {
            label: "Connectome graph",
            sub: "wiring taken as given",
            spans: [
              {
                from: 0,
                to: 6,
                label: "walks · turns · stabilises in flight",
                accent: C.neon,
                at: at(7.6),
              },
            ],
          },
        ]}
        span={6}
        ticks={["day 0", "", "", "", "", "day 5"]}
        width={1480}
        laneHeight={92}
        delay={at(0.4)}
      />
      <div style={{ height: 46 }} />
      <Sub delay={at(12.6)} size={31} align="center">
        No task-specific tuning on the second row
      </Sub>
    </AbsoluteFill>
  );
};

/** Why that works, and the question it hands to the next act. */
export const InductiveBias: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(12.6)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(0.1)}>Where the competence is stored</Kicker>
          <div style={{ height: 54 }} />
          <SplitCompare
            delay={at(0.5)}
            gap={110}
            centerGlyph="↔"
            left={
              <div style={{ textAlign: "center", maxWidth: 520 }}>
                <div style={{ fontFamily: F.bold, fontSize: 44, color: C.white }}>A trained model</div>
                <div style={{ height: 22 }} />
                <div
                  style={{
                    fontFamily: F.regular,
                    fontSize: 30,
                    color: C.gray,
                    textDecoration: "line-through",
                    textDecorationColor: `${C.danger}bb`,
                  }}
                >
                  millions of gradient updates
                </div>
              </div>
            }
            right={
              <div style={{ textAlign: "center", maxWidth: 520 }}>
                <div style={{ fontFamily: F.bold, fontSize: 44, color: C.neon }}>An inherited one</div>
                <div style={{ height: 22 }} />
                <div style={{ fontFamily: F.regular, fontSize: 30, color: C.gray }}>
                  the control law is the anatomy
                </div>
              </div>
            }
          />
          <div style={{ height: 60 }} />
          <Mono delay={at(4.7)} size={28}>
            evolution compiled it once, and shipped the binary
          </Mono>
        </div>
      </Phase>

      <Phase from={at(12.4)} to={at(19.63)}>
        <Kicker delay={at(12.6)}>The obvious next question</Kicker>
        <div style={{ height: 38 }} />
        <Title delay={at(13.0)} size={92} align="center">
          So why not scan a human brain?
        </Title>
      </Phase>
    </AbsoluteFill>
  );
};
