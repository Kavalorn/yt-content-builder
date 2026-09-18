import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BulletList } from "../../shared/BulletList";
import { FlowChain } from "../../shared/FlowChain";
import { Icon } from "../../shared/Icons";
import { LimitCurve } from "../../shared/LimitCurve";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { ServerRack } from "../../shared/ServerRack";
import { SplitCompare } from "../../shared/SplitCompare";
import { CountUp, StatCard } from "../../shared/Stat";
import { TokenStream } from "../../shared/TokenStream";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/**
 * Act 7 has to keep one shape in view: inference is a one-way pipeline, so
 * every diagram here is `FlowChain` or a rack and never `ForwardBackward` —
 * the return rail belongs to act 6 and drawing it again, even greyed out,
 * would quietly reintroduce the thing light cannot do.
 */

/** What inference is, and the direction it runs in. */
export const WhatInferenceIs: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(467.6)} to={r(476.4)}>
        <div style={{ width: 1420 }}>
          <Kicker delay={r(467.7)}>Inference</Kicker>
          <div style={{ height: 26 }} />
          <Sub delay={r(468.2)} size={38} align="left">
            Using a model that has already been built.
          </Sub>
          <div style={{ height: 56 }} />
          <TokenStream
            tokens={[
              "Why",
              "does",
              "light",
              "use",
              "less",
              "power",
              "?",
              "Because",
              "photons",
              "carry",
              "no",
              "charge",
              ".",
            ]}
            prompt={7}
            emitAt={r(472.3)}
            emitEvery={9}
            label="your prompt goes in · the answer comes back out"
            width={1420}
            size={32}
            delay={r(471.7)}
          />
        </div>
      </Phase>

      <Phase from={r(476.35)} to={r(485.63)}>
        <div style={{ width: 1700 }}>
          <Kicker delay={r(476.45)}>A one-way street</Kicker>
          <div style={{ height: 46 }} />
          <FlowChain
            nodes={[
              { label: "your prompt" },
              { label: "layer 1" },
              { label: "layer 2" },
              { label: "layer 3" },
              { label: "the answer", accent: C.neon },
            ]}
            delays={[r(476.6), r(477.4), r(478.2), r(479.0), r(479.8)]}
            nodeWidth={240}
          />
          <div style={{ height: 54 }} />
          <BulletList
            items={[
              {
                text: "the weights are read, never written",
                icon: <Icon name="check" size={26} color={C.neon} />,
              },
              {
                text: "no gradients, no optimiser state, almost nothing to store",
                icon: <Icon name="check" size={26} color={C.neon} />,
              },
            ]}
            delays={[r(481.2), r(482.7)]}
            size={31}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The optical chip, laid out as the forward pass it already was. */
export const BuiltForForward: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(485.75)} to={r(495.3)}>
        <div style={{ width: 1700 }}>
          <Kicker delay={r(485.85)}>Which is what an optical circuit already is</Kicker>
          <div style={{ height: 52 }} />
          <FlowChain
            nodes={[
              { label: "laser", sub: "the source" },
              { label: "waveguide", sub: "the path" },
              { label: "interferometer", sub: "multiply and add" },
              { label: "Fresnel lens", sub: "convolve" },
              { label: "photodetector", sub: "read the answer" },
            ]}
            delays={[r(486.0), r(487.1), r(490.2), r(491.5), r(492.8)]}
            nodeWidth={240}
          />
          <div style={{ height: 50 }} />
          <Reveal delay={r(493.9)} y={14}>
            <Mono size={30} color={C.gray}>
              the whole forward pass, laid out as one optical path
            </Mono>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(495.25)} to={r(500.13)}>
        <div style={{ width: 960 }}>
          <Kicker delay={r(495.35)}>Who is building it</Kicker>
          <div style={{ height: 34 }} />
          <Panel delay={r(495.45)} width={960} padding={52}>
            <Title delay={r(495.6)} size={84} align="left" accent={C.neon}>
              Lightmatter
            </Title>
            <div style={{ height: 22 }} />
            <Sub delay={r(496.7)} size={32} align="left">
              Photonic compute and interconnect, aimed at inference rather than training.
            </Sub>
          </Panel>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The number, and the energy it actually stands for. */
export const TenTimes: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1360 }}>
        <Kicker delay={r(500.3)}>Optical processors, in test</Kicker>
        <div style={{ height: 40 }} />
        <StatCard
          value={<CountUp to={10} delay={r(500.9)} duration={26} suffix="×" />}
          label="energy efficiency versus an NVIDIA A100"
          accent={C.neon}
          delay={r(500.8)}
          size={176}
          align="flex-start"
        />
        <div style={{ height: 56 }} />
        <BarCompare
          items={[
            { label: "NVIDIA A100", value: 10, display: "the energy it takes today", accent: C.qwen },
            { label: "optical processor", value: 1, display: "one tenth of it", accent: C.neon },
          ]}
          max={10}
          delays={[r(503.6), r(504.7)]}
          width={1360}
          barHeight={72}
        />
        <div style={{ height: 38 }} />
        <Reveal delay={r(506.7)} y={14}>
          <Mono size={28} color={C.gray}>
            test silicon, not a shipping product — but it is the figure the industry is watching
          </Mono>
        </Reveal>
      </div>
    </AbsoluteFill>
  );
};

/** Public money arriving, and what it is buying. */
export const PublicMoney: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 1400 }}>
        <Kicker delay={r(510.9)}>Optical manufacturing · strategic</Kicker>
        <div style={{ height: 26 }} />
        <Sub delay={r(511.6)} size={36} align="left">
          Governments have started funding the production line, not the product.
        </Sub>
        <div style={{ height: 62 }} />
        <StatCard
          value="€4.5M"
          label="POET initiative · Germany"
          accent={C.neon}
          delay={r(515.6)}
          size={156}
          align="flex-start"
        />
        <div style={{ height: 54 }} />
        <BulletList
          items={[
            "new production methods for optical components",
            "aimed at the fab line, so anyone can build on it",
          ]}
          delays={[r(520.6), r(521.9)]}
          size={31}
        />
      </div>
    </AbsoluteFill>
  );
};

/** The same chart as act 1, with a different ceiling on it. */
export const GridLimit: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(525.1)} to={r(534.2)}>
        <div style={{ width: 1320 }}>
          <Kicker delay={r(525.2)} accent={C.danger}>
            The bill for inference
          </Kicker>
          <div style={{ height: 22 }} />
          <LimitCurve
            paths={[
              { label: "energy inference will ask for", color: C.gray, dashed: true },
              { label: "what the grid can add", color: C.qwen, capped: true, delay: 18 },
            ]}
            ceiling={0.55}
            ceilingLabel="grid capacity"
            xLabel="as AI becomes a daily tool"
            yLabel="energy per day"
            gapLabel="shortfall"
            gapAt={r(530.6)}
            width={1320}
            height={520}
            delay={r(525.3)}
            drawDuration={44}
          />
        </div>
      </Phase>

      <Phase from={r(534.15)} to={r(537.27)}>
        <div style={{ textAlign: "center" }}>
          <Kicker delay={r(534.3)}>The likely answer</Kicker>
          <div style={{ height: 34 }} />
          <Title delay={r(534.6)} size={120} accent={C.neon}>
            A hybrid data centre
          </Title>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Both racks, side by side, and the question to leave on. */
export const HybridDataCenter: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(537.4)} to={r(542.35)}>
        <div style={{ width: 1500 }}>
          <SplitCompare
            delay={r(537.5)}
            centerGlyph="+"
            gap={90}
            left={
              <ServerRack
                units={[
                  { label: "8 × GPU", sub: "training node", u: 2 },
                  { label: "8 × GPU", sub: "training node", u: 2 },
                  { label: "8 × GPU", sub: "training node", u: 2 },
                  { label: "network", u: 1, empty: true },
                ]}
                title="electronic"
                caption="builds the models"
                captionAt={r(538.7)}
                accent={C.qwen}
                width={380}
                height={520}
                delay={r(537.5)}
                stagger={5}
              />
            }
            right={
              <ServerRack
                units={[
                  { label: "optical accelerator", sub: "inference", u: 1, accent: C.neon },
                  { label: "optical accelerator", sub: "inference", u: 1, accent: C.neon },
                  { label: "optical accelerator", sub: "inference", u: 1, accent: C.neon },
                  { label: "optical accelerator", sub: "inference", u: 1, accent: C.neon },
                  { label: "optical accelerator", sub: "inference", u: 1, accent: C.neon },
                  { label: "laser supply", u: 1, empty: true },
                ]}
                title="photonic"
                caption="runs them, cold"
                captionAt={r(540.5)}
                accent={C.neon}
                width={380}
                height={520}
                delay={r(539.3)}
                stagger={5}
              />
            }
          />
        </div>
      </Phase>

      <Phase from={r(542.3)} to={r(548.14)}>
        <div style={{ width: 1500, textAlign: "center" }}>
          <Title delay={r(542.5)} size={104} accent={C.neon}>
            Can light fix the power problem?
          </Title>
          <div style={{ height: 40 }} />
          <Sub delay={r(544.7)} size={40}>
            Tell me what you think in the comments.
          </Sub>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
