import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { Panel } from "../../shared/Panel";
import { Phase } from "../../shared/Scene";
import { Reveal } from "../../shared/Reveal";
import { CountUp, StatCard } from "../../shared/Stat";
import { SplitCompare } from "../../shared/SplitCompare";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { Micrograph } from "../components/Micrograph";
import { NeuronArbor } from "../components/NeuronArbor";
import { off, type SceneComponent } from "../timeline";

const centred: React.CSSProperties = {
  justifyContent: "center",
  alignItems: "center",
  padding: 110,
};

/** Three requirements, each one waiting on the next. */
const CircularNeed: React.FC<{
  nodes: [string, string, string];
  delay: number;
  breakIndex?: number;
  breakAt?: number;
}> = ({ nodes, delay, breakIndex, breakAt }) => {
  const frame = useCurrentFrame();
  const W = 1120;
  const H = 470;
  const pts = [
    { x: W / 2, y: 62 },
    { x: 180, y: 360 },
    { x: W - 180, y: 360 },
  ];
  const broke =
    breakAt === undefined
      ? 0
      : interpolate(frame, [breakAt, breakAt + 16], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  const arrow = (a: number, b: number, key: string) => {
    const dx = pts[b].x - pts[a].x;
    const dy = pts[b].y - pts[a].y;
    const len = Math.hypot(dx, dy);
    const ux = dx / len;
    const uy = dy / len;
    const x1 = pts[a].x + ux * 175;
    const y1 = pts[a].y + uy * 95;
    const x2 = pts[b].x - ux * 185;
    const y2 = pts[b].y - uy * 105;
    const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    const p = interpolate(frame, [delay + 20, delay + 44], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    return (
      <g key={key} opacity={p}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={`${C.teal}cc`} strokeWidth={2.5} />
        <polygon
          points="0,-8 16,0 0,8"
          fill={C.teal}
          transform={`translate(${x2} ${y2}) rotate(${ang})`}
        />
      </g>
    );
  };

  return (
    <div style={{ position: "relative", width: W, height: H }}>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {arrow(0, 2, "a")}
        {arrow(2, 1, "b")}
        {arrow(1, 0, "c")}
      </svg>
      {nodes.map((label, i) => {
        const p = interpolate(frame, [delay + i * 12, delay + i * 12 + 16], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const dead = i === breakIndex ? broke : 0;
        const color = dead > 0.5 ? C.danger : C.white;
        return (
          <div
            key={label}
            style={{
              position: "absolute",
              left: pts[i].x - 190,
              top: pts[i].y - 52,
              width: 380,
              minHeight: 104,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              padding: "18px 24px",
              borderRadius: 16,
              background: "rgba(42,50,58,0.75)",
              border: `1px solid ${dead > 0.5 ? C.danger : C.teal}77`,
              opacity: p,
              fontFamily: F.bold,
              fontSize: 29,
              color,
              textDecoration: dead > 0.5 ? "line-through" : "none",
              textDecorationColor: `${C.danger}cc`,
            }}
          >
            {label}
          </div>
        );
      })}
    </div>
  );
};

/** The paradox stated, then the raw material it applies to. */
export const HallucinatedAnatomy: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(11.1)}>
        <Kicker delay={at(0.38)}>The paradox in the pipeline</Kicker>
        <div style={{ height: 38 }} />
        <Title delay={at(0.8)} size={92} align="center">
          Imaginary cells, used to read real ones
        </Title>
      </Phase>

      <Phase from={at(10.9)} to={at(17.16)}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <Micrograph
            size={400}
            seed={12}
            cells={30}
            tiles={5}
            tilesAt={at(12.0)}
            delay={at(11.1)}
            caption="one field of view, stitched from tiles"
          />
          <div>
            <Kicker delay={at(11.0)}>What the microscope hands over</Kicker>
            <div style={{ height: 36 }} />
            <StatCard
              value="millions"
              label="flat 2D tiles per animal"
              align="flex-start"
              size={112}
              delay={at(11.4)}
            />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The stitching software, and the two ways it gets a cell wrong. */
export const StitchAndFail: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(10.1)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(0.1)}>Flat pictures into branches</Kicker>
          <div style={{ height: 54 }} />
          <FlowChain
            nodes={[
              { label: "2D tiles", sub: "millions of them" },
              { label: "Flood-filling network", sub: "grows one cell at a time" },
              { label: "PATHFINDER", sub: "joins the pieces up" },
              { label: "3D arbors", sub: "a cell you can point at" },
            ]}
            delays={[at(0.5), at(2.6), at(5.0), at(7.0)]}
            nodeWidth={280}
          />
        </div>
      </Phase>

      <Phase from={at(9.9)} to={at(18.54)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(10.0)}>How automation gets it wrong</Kicker>
          <div style={{ height: 30 }} />
          <div style={{ display: "flex", gap: 160 }}>
            <NeuronArbor
              width={400}
              height={360}
              seed={3}
              fault="merge"
              faultAt={at(11.4)}
              delay={at(10.2)}
              label="Merge"
              sub="two cells fused into one"
            />
            <NeuronArbor
              width={400}
              height={360}
              seed={8}
              fault="split"
              faultAt={at(13.6)}
              delay={at(10.6)}
              label="Split"
              sub="one cell torn into two"
            />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The dependency that eats its own tail. */
export const NoGroundTruth: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "column" }}>
      <Kicker delay={at(0.1)}>Why they could not just train a checker</Kicker>
      <div style={{ height: 40 }} />
      <CircularNeed
        nodes={[
          "a model that catches the errors",
          "thousands of verified cell shapes",
          "a finished map to take them from",
        ]}
        delay={at(0.4)}
        breakIndex={1}
        breakAt={at(6.6)}
      />
      <div style={{ height: 16 }} />
      <Mono delay={at(8.0)} size={30}>
        the examples did not exist yet — anywhere
      </Mono>
    </AbsoluteFill>
  );
};

/** The way out: make the examples up, on purpose, in bulk. */
export const MoGen: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(7.3)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Reveal delay={at(0.3)} y={16}>
            <Chip size={30} solid>
              MoGen
            </Chip>
          </Reveal>
          <div style={{ height: 50 }} />
          <FlowChain
            nodes={[
              { label: "Point cloud", sub: "a cell as scattered points" },
              { label: "Flow matching", sub: "noise pushed into shape" },
              { label: "Synthetic arbor", sub: "plausible, and invented" },
            ]}
            delays={[at(0.8), at(2.4), at(4.0)]}
            nodeWidth={340}
          />
        </div>
      </Phase>

      <Phase from={at(7.1)} to={at(19.16)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={at(7.2)}>Millions of cells that never grew</Kicker>
          <div style={{ height: 20 }} />
          <div style={{ display: "flex", gap: 30 }}>
            {[4, 11, 17, 23].map((s, i) => (
              <NeuronArbor
                key={s}
                width={280}
                height={280}
                seed={s}
                depth={4}
                color={C.qwen}
                delay={at(7.4) + i * 14}
                growOver={26}
              />
            ))}
          </div>
          <div style={{ height: 30 }} />
          <Reveal delay={at(13.4)} y={18}>
            <Panel accent={C.neon} active padding={28} width={760}>
              <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, textAlign: "center" }}>
                fed into the shape-verification classifier
              </div>
            </Panel>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** A small percentage, converted into the unit that makes it land. */
export const FourPointFour: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred, flexDirection: "row", gap: 70 }}>
      <Reveal delay={at(0.4)} y={20}>
        <StatCard value="−4.4%" label="segmentation errors" size={128} accent={C.neon} />
      </Reveal>
      <div style={{ fontFamily: F.bold, fontSize: 60, color: C.gray }}>→</div>
      <div>
        <Reveal delay={at(8.5)} y={20}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 150,
              color: C.qwen,
              textShadow: textGlow(C.qwen, 0.9),
              lineHeight: 1,
            }}
          >
            <CountUp to={157} delay={at(8.7)} duration={44} /> years
          </div>
          <div style={{ fontFamily: F.regular, fontSize: 32, color: C.gray, marginTop: 14 }}>
            of human proofreading, never spent
          </div>
        </Reveal>
        <div style={{ height: 36 }} />
        <Reveal delay={at(10.4)} y={16}>
          <Chip size={25}>on a 25 PB mouse brain dataset</Chip>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** What generative models are actually for now, and the handover to act 9. */
export const TeachingTheEye: SceneComponent = () => {
  const at = off;

  return (
    <AbsoluteFill style={{ ...centred }}>
      <Phase from={at(0)} to={at(8.7)}>
        <SplitCompare
          delay={at(0.2)}
          gap={110}
          centerGlyph="→"
          left={
            <div style={{ textAlign: "center", maxWidth: 480 }}>
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: 42,
                  color: C.gray,
                  textDecoration: "line-through",
                  textDecorationColor: `${C.gray}aa`,
                }}
              >
                pictures for the feed
              </div>
            </div>
          }
          right={
            <div style={{ textAlign: "center", maxWidth: 620 }}>
              <div style={{ fontFamily: F.bold, fontSize: 48, color: C.neon }}>
                training the instruments
              </div>
              <div style={{ height: 18 }} />
              <div style={{ fontFamily: F.regular, fontSize: 28, color: C.gray }}>
                that read biology back out of the images
              </div>
            </div>
          }
        />
      </Phase>

      <Phase from={at(8.5)} to={at(17.79)}>
        <Kicker delay={at(8.7)}>And with the sharper map</Kicker>
        <div style={{ height: 38 }} />
        <Title delay={at(9.1)} size={88} align="center">
          Behaviour turns out to be soldered in
        </Title>
        <div style={{ height: 30 }} />
        <Sub delay={at(12.4)} size={34} align="center">
          Not learned. Wired.
        </Sub>
      </Phase>
    </AbsoluteFill>
  );
};
