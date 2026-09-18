import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { CarrierLane } from "../../shared/CarrierLane";
import { LayerStack } from "../../shared/LayerStack";
import { LimitCurve } from "../../shared/LimitCurve";
import { Reveal } from "../../shared/Reveal";
import { RouteSplit } from "../../shared/RouteSplit";
import { Phase } from "../../shared/Scene";
import { ServerRack } from "../../shared/ServerRack";
import { CountUp, StatCard } from "../../shared/Stat";
import { TileField } from "../../shared/TileField";
import { Kicker, Mono, Sub, Title } from "../../shared/Type";
import { C, F } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

/** 700 watts on one card, and what that becomes at cluster scale. */
export const SevenHundredWatts: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(31.0)} to={r(39.75)}>
        <Kicker delay={r(31.2)}>Start with power</Kicker>
        <div style={{ height: 56 }} />
        <StatCard
          value={<CountUp to={700} delay={r(35.3)} duration={26} suffix=" W" />}
          label="one H100, board power"
          accent={C.qwen}
          delay={r(35.2)}
          size={170}
        />
      </Phase>

      <Phase from={r(39.7)} to={r(45.13)}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <ServerRack
            units={[
              { label: "8 × H100", sub: "5.6 kW", u: 2 },
              { label: "8 × H100", sub: "5.6 kW", u: 2 },
              { label: "8 × H100", sub: "5.6 kW", u: 2 },
              { label: "8 × H100", sub: "5.6 kW", u: 2 },
              { label: "8 × H100", sub: "5.6 kW", u: 2 },
              { label: "network", u: 1, empty: true },
            ]}
            title="one rack"
            caption="≈ 28 kW of GPU alone"
            captionAt={r(41.2)}
            accent={C.qwen}
            width={380}
            height={600}
            delay={r(39.9)}
            stagger={5}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 42 }}>
            <StatCard
              value={<CountUp to={25000} delay={r(41.6)} duration={30} group />}
              label="cards in one training cluster"
              accent={C.qwen}
              delay={r(41.5)}
              size={112}
              align="flex-start"
            />
            <StatCard
              value={<CountUp to={17.5} decimals={1} delay={r(43.0)} duration={26} suffix=" MW" />}
              label="just to hold them at full load"
              accent={C.danger}
              delay={r(42.9)}
              size={112}
              align="flex-start"
            />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Resistance drawn as what it physically is, then multiplied out. */
export const Resistance: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(45.2)} to={r(54.75)}>
        <div style={{ width: 1420 }}>
          <Kicker delay={r(45.3)} accent={C.danger}>
            Electrical resistance
          </Kicker>
          <div style={{ height: 44 }} />
          <CarrierLane
            mode="electron"
            label="copper wire"
            sub="the grey dots are the metal's own atoms"
            width={1420}
            height={200}
            carriers={26}
            speed={0.62}
            heat={0.95}
            heatAt={r(52.1)}
            heatDuration={30}
            heatLabel="heat, one collision at a time"
            delay={r(45.4)}
          />
        </div>
      </Phase>

      <Phase from={r(54.7)} to={r(59.11)}>
        <div style={{ width: 1420 }}>
          <div style={{ display: "flex", gap: 70, marginBottom: 34 }}>
            <StatCard value="80B" label="transistors on one H100" accent={C.qwen} delay={r(54.9)} size={96} align="flex-start" />
            <StatCard value="1.7 GHz" label="switching, all of them" accent={C.qwen} delay={r(55.9)} size={96} align="flex-start" />
          </div>
          <TileField
            cols={58}
            rows={9}
            ratio={0.94}
            from={r(56.4)}
            to={r(58.9)}
            passColor={C.qwen}
            failColor={C.danger}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** What the heat costs: a water loop on every rack, and a share of the bill. */
export const ThermalTax: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(59.2)} to={r(64.4)}>
        <div style={{ display: "flex", alignItems: "center", gap: 96 }}>
          <ServerRack
            units={[
              { label: "8 × H100", u: 2 },
              { label: "8 × H100", u: 2 },
              { label: "8 × H100", u: 2 },
              { label: "8 × H100", u: 2 },
              { label: "coolant distribution", u: 2, accent: C.danger },
            ]}
            liquid
            liquidAt={r(60.4)}
            caption="the loop is no longer optional"
            captionAt={r(61.4)}
            accent={C.qwen}
            width={400}
            height={560}
            delay={r(59.3)}
          />
          <div style={{ width: 620 }}>
            <Title delay={r(59.5)} size={62} align="left">
              Air stopped being enough
            </Title>
            <div style={{ height: 30 }} />
            <Sub delay={r(60.8)} size={34} align="left">
              A dense rack now ships with plumbing, pumps and a heat exchanger
              before it ships with a single card.
            </Sub>
          </div>
        </div>
      </Phase>

      <Phase from={r(64.35)} to={r(73.77)}>
        <div style={{ width: 1500 }}>
          <Kicker delay={r(64.5)}>Where the electricity goes</Kicker>
          <div style={{ height: 30 }} />
          <RouteSplit
            source={{ label: "grid power in", sub: "one AI data centre" }}
            branches={[
              {
                label: "actual computation",
                sub: "the only part that produces anything",
                share: 0.72,
                shareLabel: "≈ 70%",
                accent: C.qwen,
              },
              {
                label: "cooling and conversion",
                sub: "keeping the copper below its limit",
                share: 0.28,
                shareLabel: "≈ 30%",
                accent: C.danger,
              },
            ]}
            width={1500}
            height={430}
            delay={r(64.6)}
          />
          <Reveal delay={r(69.5)} y={14}>
            <Mono size={26} color={C.gray}>
              typical PUE 1.2 – 1.5 · the overhead scales with the heat
            </Mono>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Adding pathways adds heat, until the answer has to be a different medium. */
export const NoRoomLeft: SceneComponent = ({ start }) => {
  const r = rel(start);
  const lanes = [0, 1, 2, 3];

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(73.8)} to={r(81.85)}>
        <div style={{ width: 1400 }}>
          <Kicker delay={r(73.9)} accent={C.danger}>
            More pathways, more heat
          </Kicker>
          <div style={{ height: 34 }} />
          {lanes.map((i) => (
            <div key={i} style={{ marginBottom: 16 }}>
              <CarrierLane
                mode="electron"
                width={1400}
                height={92}
                carriers={14}
                speed={0.55 + i * 0.08}
                heat={1}
                heatAt={r(74.4 + i * 0.9)}
                heatDuration={26}
                delay={r(73.95 + i * 0.9)}
              />
            </div>
          ))}
          <Reveal delay={r(78.9)} y={14}>
            <Mono size={28} color={C.danger}>
              same die area · every added lane lands on the same thermal budget
            </Mono>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(81.8)} to={r(84.77)}>
        <div style={{ width: 1400 }}>
          <Kicker delay={r(81.9)}>Optical computing</Kicker>
          <div style={{ height: 44 }} />
          <CarrierLane
            mode="photon"
            label="the same job, carried by light"
            width={1400}
            height={150}
            speed={0.8}
            delay={r(82.0)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The properties that make the swap work, then what they buy. */
export const PhotonsAreFree: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(84.85)} to={r(95.9)}>
        <div style={{ width: 1500 }}>
          <CarrierLane mode="photon" width={1500} height={110} speed={0.75} delay={r(84.9)} />
          <div style={{ height: 66 }} />
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <StatCard value="0" label="rest mass" accent={C.neon} delay={r(85.0)} size={130} />
            <StatCard value="0" label="electric charge" accent={C.neon} delay={r(86.4)} size={130} />
            <StatCard value="≈ 0" label="resistance in glass" accent={C.neon} delay={r(88.4)} size={130} />
            <StatCard value="≈ 0" label="heat, over kilometres" accent={C.neon} delay={r(92.7)} size={130} />
          </div>
        </div>
      </Phase>

      <Phase from={r(95.85)} to={r(100.67)}>
        <div style={{ width: 1240 }}>
          <Kicker delay={r(96.0)}>What one path can carry</Kicker>
          <div style={{ height: 40 }} />
          <BarCompare
            items={[
              { label: "electrical lane", value: 224, display: "224 Gb/s", accent: C.qwen },
              { label: "one optical fibre", value: 1600, display: "1.6 Tb/s", accent: C.neon },
            ]}
            max={1600}
            delays={[r(96.2), r(97.4)]}
            width={1240}
            barHeight={72}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The name, the fab it comes out of, and the ceiling it removes. */
export const SiliconPhotonics: SceneComponent = ({ start }) => {
  const r = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Phase from={r(100.75)} to={r(113.4)}>
        <div style={{ width: 1460 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 26 }}>
            <Title delay={r(100.9)} size={72} align="left" accent={C.neon}>
              Silicon photonics
            </Title>
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 26,
                color: C.gray,
                letterSpacing: 2,
              }}
            >
              light on a chip
            </span>
          </div>
          <div style={{ height: 40 }} />
          <LayerStack
            layers={[
              { label: "metal stack", sub: "copper routing, as before", accent: C.qwen },
              { label: "photonic layer", sub: "waveguides etched in glass", accent: C.neon, thickness: 1.35 },
              { label: "transistor layer", sub: "the logic that drives it", accent: C.qwen },
              { label: "silicon substrate", hatched: true },
            ]}
            highlight={[1]}
            highlightAt={r(108.1)}
            label="one die"
            note="printed on the same lithography line as any other chip"
            noteAt={r(104.1)}
            width={1460}
            height={430}
            delay={r(103.9)}
          />
        </div>
      </Phase>

      <Phase from={r(113.35)} to={r(121.31)}>
        <div style={{ width: 1300 }}>
          <Kicker delay={r(113.5)}>The same chart, one curve added</Kicker>
          <div style={{ height: 20 }} />
          <LimitCurve
            paths={[
              { label: "optical path", color: C.neon, delay: 22 },
              { label: "electronic path", color: C.qwen, capped: true },
            ]}
            ceiling={0.62}
            ceilingLabel="thermal wall"
            xLabel="each new generation"
            yLabel="compute per chip"
            gapLabel="headroom"
            gapAt={r(117.2)}
            width={1300}
            height={520}
            delay={r(113.6)}
            drawDuration={40}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
