import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BulletList } from "../../shared/BulletList";
import { ChipRow } from "../../shared/Chip";
import { ConvKernel } from "../../shared/ConvKernel";
import { FeatureCard } from "../../shared/FeatureCard";
import { Icon } from "../../shared/Icons";
import { LayerStack } from "../../shared/LayerStack";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SiliconDie } from "../../shared/SiliconDie";
import { SplitCompare } from "../../shared/SplitCompare";
import { CountUp, StatCard } from "../../shared/Stat";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C } from "../../shared/theme";
import { FresnelLens } from "../components/FresnelLens";
import { rel, type SceneComponent } from "../timeline";

/**
 * Act 5 is the only act where light stops being a *carrier* and becomes the
 * arithmetic itself, so the amber-versus-neon rule from act 1 does one extra
 * job here: the digital convolution is drawn in amber and the optical one in
 * neon, using the same `ConvKernel` picture, so the comparison is the walk
 * being deleted rather than a second diagram.
 */

/** The lab, and where on the die the lenses ended up. */
export const Florida: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(299.9)} to={r(304.95)}>
        <div style={{ width: 1400 }}>
          <Kicker delay={r(300.0)}>University of Florida</Kicker>
          <div style={{ height: 40 }} />
          <Title delay={r(300.4)} size={92} align="left">
            The lens moves onto the die
          </Title>
          <div style={{ height: 30 }} />
          <Sub delay={r(302.3)} size={38} align="left">
            Optics that used to sit on a bench, printed into the silicon itself.
          </Sub>
        </div>
      </Phase>

      <Phase from={r(304.9)} to={r(311.01)}>
        <div style={{ width: 1460 }}>
          <Kicker delay={r(305.0)}>Fresnel lenses, on chip</Kicker>
          <div style={{ height: 32 }} />
          <SiliconDie
            blocks={[
              { label: "laser", sub: "the source", span: 0.8, accent: C.neon },
              { label: "waveguides", sub: "the light path", span: 1.4 },
              { label: "Fresnel lens array", sub: "etched into the die", span: 2.4, accent: C.neon },
              { label: "photodetectors", sub: "back into numbers", span: 1, cells: true },
            ]}
            active={2}
            activeAt={r(306.6)}
            label="one chip"
            note="printed with the same lithography that draws the waveguides"
            noteAt={r(308.6)}
            width={1460}
            height={420}
            delay={r(305.1)}
            stagger={8}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What a Fresnel lens is: the curve, minus the glass that held it up. */
export const FresnelOnChip: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(311.1)} to={r(315.6)}>
        <div style={{ width: 1380 }}>
          <Kicker delay={r(311.15)}>Fresnel lens</Kicker>
          <div style={{ height: 20 }} />
          <FresnelLens
            collapseAt={r(312.6)}
            collapseDuration={34}
            rays={11}
            inLabel="parallel light in"
            focusLabel="same focus"
            note="the curve folded into zones — the glass that only held it up is gone"
            noteAt={r(313.8)}
            width={1380}
            height={440}
            delay={r(311.2)}
          />
        </div>
      </Phase>

      <Phase from={r(315.55)} to={r(320.97)}>
        <div style={{ width: 1420 }}>
          <Kicker delay={r(315.7)}>In cross-section</Kicker>
          <div style={{ height: 28 }} />
          <LayerStack
            layers={[
              { label: "cladding", sub: "oxide over the top", accent: C.teal },
              { label: "Fresnel zones", sub: "patterned glass, etched", accent: C.neon, thickness: 1.35 },
              { label: "waveguide layer", sub: "the light arrives along here", accent: C.neon },
              { label: "silicon substrate", hatched: true },
            ]}
            highlight={[1]}
            highlightAt={r(317.3)}
            label="one die"
            note="no separate component and no alignment step — it is part of the chip"
            noteAt={r(318.4)}
            width={1420}
            height={410}
            delay={r(315.8)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The light crosses the glass, and the crossing is the operation. */
export const LightDoesTheMath: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(321.05)} to={r(330.25)}>
        <div style={{ width: 1380 }}>
          <Kicker delay={r(321.1)}>What the glass is doing</Kicker>
          <div style={{ height: 20 }} />
          <FresnelLens
            mode="fresnel"
            rays={13}
            inLabel="the whole input, at once"
            focusLabel="one output value"
            note="every ray is weighted by where it hits the glass, and summed at the focus"
            noteAt={r(325.4)}
            width={1380}
            height={420}
            delay={r(321.15)}
          />
        </div>
      </Phase>

      <Phase from={r(330.2)} to={r(333.51)}>
        <div style={{ textAlign: "center" }}>
          <Title delay={r(330.5)} size={172} accent={C.neon}>
            Convolution
          </Title>
          <div style={{ height: 26 }} />
          <Reveal delay={r(331.6)} y={14}>
            <Mono size={32} color={C.gray}>
              performed by the shape of the glass
            </Mono>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The digital version of the same operation, and what it costs to run. */
export const ThousandsOfSteps: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
        <ConvKernel
          rows={10}
          cols={10}
          kernel={3}
          cell={32}
          stepAt={r(334.4)}
          stepEvery={5}
          inLabel="input"
          outLabel="feature map"
          note="one window, walked over every position"
          accent={C.qwen}
          delay={r(333.6)}
        />

        <div style={{ width: 580 }}>
          <Kicker delay={r(333.65)} accent={C.qwen}>
            On a GPU
          </Kicker>
          <div style={{ height: 26 }} />
          <Sub delay={r(334.6)} size={34} align="left">
            The heavy arithmetic behind almost every vision model.
          </Sub>
          <div style={{ height: 44 }} />
          <StatCard
            value={<CountUp to={576} delay={r(340.1)} duration={28} group />}
            label="multiplies · 3 × 3 window, 64 positions, one filter"
            accent={C.qwen}
            delay={r(340.0)}
            size={104}
            align="flex-start"
          />
          <div style={{ height: 40 }} />
          <BulletList
            items={[
              {
                text: "every one of them is a clocked step",
                icon: <Icon name="clock" size={26} color={C.qwen} />,
              },
              {
                text: "every one of them switches transistors",
                icon: <Icon name="bolt" size={26} color={C.danger} />,
              },
            ]}
            delays={[r(345.4), r(346.5)]}
            accent={C.qwen}
            size={30}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** The identical picture with the walk deleted, and the bill that goes with it. */
export const OneOpticalStep: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(349.25)} to={r(358.4)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <Kicker delay={r(349.35)}>The same convolution, optically</Kicker>
          <div style={{ height: 34 }} />
          <ConvKernel
            rows={10}
            cols={10}
            kernel={3}
            cell={32}
            instantAt={r(350.8)}
            inLabel="input"
            outLabel="feature map"
            note="one pass of light · no walk"
            accent={C.neon}
            delay={r(349.4)}
          />
          <div style={{ height: 40 }} />
          <Reveal delay={r(354.4)} y={14}>
            <Mono size={30} color={C.gray}>
              solved by the light crossing the lens — no clock, no steps
            </Mono>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(358.35)} to={r(363.07)}>
        <div style={{ width: 1300 }}>
          <Kicker delay={r(358.45)}>Steps for one convolution</Kicker>
          <div style={{ height: 34 }} />
          <BarCompare
            items={[
              { label: "electronic GPU", value: 576, display: "576 clocked steps", accent: C.qwen },
              { label: "optical lens", value: 1, display: "1 pass", accent: C.neon },
            ]}
            max={576}
            delays={[r(358.5), r(359.6)]}
            width={1300}
            barHeight={74}
          />
          <div style={{ height: 36 }} />
          <Reveal delay={r(360.9)} y={14}>
            <Mono size={28} color={C.gray}>
              the laser still costs power — the arithmetic itself does not
            </Mono>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The trade the act closes on: a circuit swapped for a shape. */
export const GeometryIsTheProcessor: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(363.2)} to={r(372.5)}>
        <div style={{ width: 1380 }}>
          <Kicker delay={r(363.3)}>Where the computation happens</Kicker>
          <div style={{ height: 18 }} />
          <FresnelLens
            mode="fresnel"
            rays={13}
            focusLabel="the result"
            width={1380}
            height={400}
            delay={r(363.35)}
          />
          <div style={{ height: 30 }} />
          <ChipRow
            items={["no clock", "nothing switching", "no memory round trip"]}
            delay={r(367.9)}
            stagger={9}
            accent={C.neon}
            size={30}
            justify="center"
          />
        </div>
      </Phase>

      <Phase from={r(372.45)} to={r(382.25)}>
        <div style={{ width: 1520 }}>
          <SplitCompare
            delay={r(372.6)}
            centerGlyph="→"
            left={
              <FeatureCard
                icon={<Icon name="cpu" size={38} color={C.qwen} />}
                title="Electronic circuit"
                value="billions"
                sub="gates, a clocked step for every multiply — and heat at every switch"
                accent={C.qwen}
                delay={r(372.7)}
                width={620}
              />
            }
            right={
              <FeatureCard
                icon={<Icon name="layers" size={38} color={C.neon} />}
                title="Optical geometry"
                value="one"
                sub="etched surface, crossed once — the shape performs the operation"
                accent={C.neon}
                delay={r(375.9)}
                width={620}
              />
            }
          />
        </div>
      </Phase>

      <Phase from={r(382.2)} to={r(387.72)}>
        <div style={{ width: 1400, textAlign: "center" }}>
          <Title delay={r(382.5)} size={104} accent={C.neon}>
            The shape is the processor
          </Title>
          <div style={{ height: 34 }} />
          <Sub delay={r(384.4)} size={38}>
            Nothing switches. The physics does the arithmetic.
          </Sub>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
