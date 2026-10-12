import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BreakEven } from "../../shared/BreakEven";
import { CostSheet } from "../../shared/CostSheet";
import { FunctionPlot } from "../../shared/FunctionPlot";
import { GpuBoard } from "../../shared/GpuBoard";
import { Icon } from "../../shared/Icons";
import { MagnitudeScale } from "../../shared/MagnitudeScale";
import { MemoryStack } from "../../shared/MemoryStack";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { UnitGrid } from "../../shared/UnitGrid";
import { C, EASE, F, textGlow } from "../../shared/theme";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const PriceTag: React.FC<{ to: number; plus?: boolean; delay: number; source: string }> = ({
  to,
  plus,
  delay,
  source,
}) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
    <div
      style={{
        fontFamily: F.display,
        fontSize: 120,
        lineHeight: 1,
        color: C.qwen,
        textShadow: textGlow(C.qwen, 0.8),
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <CountUp to={to} prefix="$" suffix={plus ? "+" : ""} delay={delay} duration={30} group />
    </div>
    <div style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 2 }}>{source}</div>
  </div>
);

/**
 * The two cards anyone serious ends up choosing between, each with the price
 * it actually goes for. The boards are the product; the amber figure under
 * each is the only number the scene asks the viewer to hold.
 */
export const TwoCards: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(32.9)}>A capable machine, priced today</Kicker>
      <div style={{ height: 60 }} />
      <div style={{ display: "flex", gap: 120, alignItems: "flex-start" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <GpuBoard
            label="RTX 3090"
            tags={["24 GB", "used"]}
            width={700}
            mem={12}
            delay={at(36.6)}
          />
          <Reveal delay={at(38.8)}>
            <PriceTag to={1200} delay={at(38.8)} source="eBay · used" />
          </Reveal>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <GpuBoard
            label="RTX 4090"
            tags={["24 GB", "current gen"]}
            width={700}
            mem={12}
            delay={at(43.9)}
          />
          <Reveal delay={at(46.6)}>
            <PriceTag to={2500} plus delay={at(46.6)} source="one card" />
          </Reveal>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/**
 * A 70B model does not fit on one 24 GB card, and the picture should make
 * that physical: the same model on one card spills past the ceiling, on two
 * it sits inside. No adjective needed.
 */
export const OneIsNotEnough: SceneComponent = ({ start }) => {
  const at = rel(start);
  const model = [
    { label: "70B weights · 4-bit", gb: 38, accent: C.neon },
    { label: "context cache", gb: 5, accent: C.teal },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(54.77)}>
        <GpuBoard label="One card" tags={["24 GB VRAM"]} width={900} mem={12} delay={4} />
      </Phase>

      <Phase from={at(54.77)} to={at(63.87) + 30}>
        <div style={{ display: "flex", flexDirection: "column", gap: 90, alignItems: "flex-start" }}>
          <Kicker delay={at(55)}>A 70B model at a decent speed</Kicker>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Reveal delay={at(55.6)}>
              <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>
                1 × RTX 4090
              </div>
            </Reveal>
            <MemoryStack
              segments={model}
              capacity={24}
              capacityLabel="24 GB"
              scaleMax={52}
              width={1500}
              height={96}
              delay={at(56)}
            />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Reveal delay={at(59.2)}>
              <div style={{ fontFamily: F.bold, fontSize: 34, color: C.neon }}>2 × RTX 4090</div>
            </Reveal>
            <MemoryStack
              segments={model}
              capacity={48}
              capacityLabel="48 GB"
              scaleMax={52}
              width={1500}
              height={96}
              delay={at(59.6)}
            />
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * The budget as a bill with blanks in it: the two cards already add up to
 * five thousand and the rest of the machine has not been priced yet.
 */
export const TheBudget: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <CostSheet
        title="Hardware budget"
        width={1400}
        delay={at(64.0)}
        stagger={8}
        lines={[
          { label: "RTX 4090", unit: "× 2", price: "$5,000", weight: 1, accent: C.qwen },
          { label: "Processor", price: "—", weight: 0, accent: C.gray, note: "not yet", at: at(66.6) },
          { label: "Motherboard", price: "—", weight: 0, accent: C.gray, note: "not yet", at: at(67.4) },
          { label: "Power supply", price: "—", weight: 0, accent: C.gray, note: "not yet", at: at(68.2) },
        ]}
        total="$5,000+"
        totalLabel="So far"
        totalAt={at(65.6)}
      />
    </AbsoluteFill>
  );
};

/**
 * The other side of the ledger. First the absurd ratio — twenty dollars a
 * month against a nine-figure training bill — then the same card from the
 * last scene converted into months of that subscription, one cell each.
 */
export const RentTheFrontier: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(81.37)}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 40 }}>
          <Kicker delay={at(71.4)}>Renting the frontier</Kicker>
          <MagnitudeScale
            from={0}
            to={9}
            unit="$"
            width={1640}
            height={520}
            delay={at(71.8)}
            stagger={14}
            items={[
              { label: "Subscription", sub: "per month", value: 20, display: "$20", accent: C.white, at: at(75.5) },
              { label: "RTX 4090", sub: "one card", value: 2500, display: "$2,500", accent: C.neon, at: at(72.2) },
              { label: "Training one frontier model", sub: "reported", value: 1e8, display: "$100M+", accent: C.qwen, at: at(77.6) },
            ]}
            gap={{ from: 0, to: 2, label: "× 5,000,000", at: at(79.2) }}
          />
        </div>
      </Phase>

      <Phase from={at(81.37)} to={at(87.29) + 20}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
            <GpuBoard label="RTX 4090" tags={["$2,500"]} width={620} mem={12} delay={at(81.5)} />
            <Reveal delay={at(82.2)}>
              <div style={{ fontFamily: F.display, fontSize: 110, color: C.white }}>=</div>
            </Reveal>
          </div>
          <UnitGrid
            cols={12}
            rows={11}
            lit={125}
            litOver={at(86.4) - at(82.4)}
            cell={40}
            gap={8}
            unit="1 month of a $20 plan"
            label="125 months"
            sub="10 years and counting"
            accent={C.white}
            delay={at(82.4)}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/**
 * Cumulative spend over three years. The rig is a cliff on day one, casual
 * cloud use is a line that barely leaves the floor, and the dashed line is
 * how much text you would have to generate for the two to meet. The novels
 * figure is the voice's "hundreds of thousands of words" made countable.
 */
export const NeverBreaksEven: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <Kicker delay={at(87.4)}>Cumulative cost · 3 years</Kicker>
      <div style={{ height: 40 }} />
      <BreakEven
        periods={36}
        xTicks={["today", "year 1", "year 2", "year 3"]}
        max={7600}
        yTicks={[0, 2500, 5000, 7500]}
        width={1640}
        height={680}
        delay={at(87.8)}
        drawDuration={36}
        paths={[
          { label: "2× RTX 4090 rig", sub: "+ power", upfront: 5000, perPeriod: 25, color: C.neon },
          { label: "Cloud, casual use", sub: "$20 / month", upfront: 0, perPeriod: 20, color: C.white, at: at(89.6) },
          {
            label: "≈ 5 novels a day",
            sub: "at $10 per 1M tokens",
            upfront: 0,
            perPeriod: 192,
            color: C.qwen,
            dashed: true,
            at: at(95.4),
          },
        ]}
        cross={{ a: 0, b: 1, label: "", missLabel: "never pays back", at: at(92.6) }}
      />
    </AbsoluteFill>
  );
};

/**
 * Return on investment turned literally upside down, then the second half of
 * the same loss: the card's resale value falling from the moment it is
 * switched on. The closing question sits over both.
 */
export const LosingValue: SceneComponent = ({ start }) => {
  const frame = useCurrentFrame();
  const at = rel(start);
  const flip = interpolate(frame, [at(102.4), at(103.6)], [0, 1], { ...clamp, easing: EASE });
  const dim = interpolate(frame, [at(110.99), at(111.6)], [1, 0.22], clamp);
  const arrow = flip > 0.5 ? C.danger : C.neon;

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 110, alignItems: "center", opacity: dim }}>
        <Reveal delay={at(101.5)} y={30}>
          <div
            style={{
              width: 520,
              height: 560,
              borderRadius: 26,
              background: `${C.panel}88`,
              border: `1px solid ${arrow}66`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 20,
            }}
          >
            <div
              style={{
                fontSize: 230,
                lineHeight: 1,
                color: arrow,
                fontFamily: F.display,
                rotate: `${flip * 180}deg`,
                textShadow: textGlow(arrow, 0.9),
              }}
            >
              ↑
            </div>
            <div style={{ fontFamily: F.display, fontSize: 96, color: C.white, letterSpacing: 4 }}>ROI</div>
            <div style={{ fontFamily: F.mono, fontSize: 26, color: C.gray, letterSpacing: 2 }}>casual user</div>
          </div>
        </Reveal>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <Reveal delay={at(106.1)}>
            <div style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>Resale value</div>
          </Reveal>
          <FunctionPlot
            width={900}
            height={480}
            xRange={[0, 4]}
            yRange={[0, 1.1]}
            xLabel="years in use"
            delay={at(106.3)}
            drawDuration={70}
            curves={[{ label: "your card", color: C.qwen, f: (x) => 0.32 + 0.68 * Math.exp(-0.9 * x) }]}
            marks={[{ x: 0.05, label: "plugged in", color: C.danger, at: at(107.0) }]}
          />
        </div>
      </div>

      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <Reveal delay={at(111.1)} y={30}>
          <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
            <Icon name="dollar" size={140} color={C.qwen} />
            <div
              style={{
                fontFamily: F.display,
                fontSize: 260,
                lineHeight: 1,
                color: C.white,
                textShadow: textGlow(C.qwen, 0.8),
              }}
            >
              ?
            </div>
          </div>
        </Reveal>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
