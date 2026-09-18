import React from "react";
import { AbsoluteFill } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { CalendarStrip } from "../../shared/CalendarStrip";
import { Chip } from "../../shared/Chip";
import { FlowChain } from "../../shared/FlowChain";
import { GpuBoard } from "../../shared/GpuBoard";
import { GroupMap } from "../../shared/GroupMap";
import { Icon } from "../../shared/Icons";
import { MemoryStack } from "../../shared/MemoryStack";
import { Reveal } from "../../shared/Reveal";
import { RouteSplit } from "../../shared/RouteSplit";
import { Phase } from "../../shared/Scene";
import { SplitCompare } from "../../shared/SplitCompare";
import { Kicker, Sub } from "../../shared/Type";
import { C, F, textGlow } from "../../shared/theme";
import { CAL_FROM, CAL_MONTHS, END_2027, NOW } from "../components/calendar";
import { rel, type SceneComponent } from "../timeline";

const column: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: 46,
};

/** Where the price of a card is actually decided, and for how long. */
export const SuperCycle: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(118.96)}>
        <div style={column}>
          <Kicker delay={at(111.3)} accent={C.danger}>
            DRAM · the market under the card
          </Kicker>
          <CalendarStrip
            from={CAL_FROM}
            months={CAL_MONTHS}
            width={1480}
            delay={at(111.8)}
            filled={NOW}
            fillFrom={at(116.1)}
            fillTo={at(117.6)}
            spans={[
              {
                from: 8,
                to: END_2027,
                label: "memory super cycle",
                color: C.danger,
                delay: at(115.9),
              },
            ]}
            marks={[{ at: NOW, label: "now", strong: true, delay: at(116.8) }]}
          />
        </div>
      </Phase>

      <Phase from={at(118.96)} to={at(123.26)}>
        <div style={column}>
          <Kicker delay={at(119.2)}>Memory per accelerator</Kicker>
          <BarCompare
            width={1240}
            barHeight={62}
            delays={[at(119.6), at(121.0)]}
            items={[
              {
                label: "one enterprise accelerator · HBM",
                value: 80,
                display: "80 GB",
                accent: C.danger,
              },
              {
                label: "a consumer flagship · GDDR",
                value: 24,
                display: "24 GB",
                accent: C.neon,
              },
            ]}
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Where the wafers go. The thin lane is the shortage. */
export const SeventyPercent: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 40 }}>
      <RouteSplit
        width={1500}
        height={460}
        nodeWidth={400}
        delay={at(124.0)}
        source={{ label: "global memory output", sub: "every fab line there is" }}
        branches={[
          {
            label: "data centres",
            sub: "HBM · server modules",
            share: 0.7,
            shareLabel: "≈ 70%",
            accent: C.qwen,
          },
          {
            label: "consumer cards",
            sub: "GDDR modules",
            share: 0.3,
            shareLabel: "the remainder",
            accent: C.danger,
          },
        ]}
      />
      <Reveal delay={at(133.6)} y={18}>
        <Chip accent={C.danger} size={32}>
          the shortage is on the lane your card buys from
        </Chip>
      </Reveal>
    </AbsoluteFill>
  );
};

/** One module, then twelve of them, then the sticker. */
export const ChipPrice: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(146.62)}>
        <div style={column}>
          <Kicker delay={at(138.4)} accent={C.danger}>
            One memory module, at the factory gate
          </Kicker>
          <BarCompare
            width={1240}
            barHeight={68}
            delays={[at(138.9), at(142.8)]}
            items={[
              {
                label: "current generation",
                value: 70,
                display: "up to $70",
                accent: C.danger,
              },
              {
                label: "the generation before it",
                value: 20,
                display: "$20",
                accent: C.gray,
              },
            ]}
          />
        </div>
      </Phase>

      <Phase from={at(146.62)} to={at(150.62)}>
        <div style={{ ...column, gap: 34 }}>
          <GpuBoard
            width={760}
            mem={12}
            memAccent={C.danger}
            accent={C.gray}
            sub="12 modules on a flagship board"
            delay={at(146.8)}
          />
          <Reveal delay={at(148.2)} y={16}>
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 52,
                color: C.danger,
                letterSpacing: 3,
                textShadow: textGlow(C.danger, 0.8),
              }}
            >
              12 × $70 = $840 of memory, before anything else
            </div>
          </Reveal>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** Three suppliers, one complaint, and the mechanism it alleges. */
export const PriceFixing: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(160.6)}>
        <div style={{ ...column, gap: 30 }}>
          <GroupMap
            sources={14}
            targets={3}
            width={1360}
            height={330}
            delay={at(151.0)}
            sourceLabel="everyone who buys memory"
            targetLabel="three suppliers"
            sourceAccent={C.gray}
            targetAccent={C.qwen}
            note="there is no fourth"
            noteAt={at(153.6)}
          />
          <Reveal
            delay={at(156.3)}
            y={18}
            style={{ display: "flex", alignItems: "center", gap: 22 }}
          >
            <Icon name="alert" size={54} color={C.danger} />
            <span style={{ fontFamily: F.bold, fontSize: 46, color: C.danger }}>
              class action filed
            </span>
          </Reveal>
        </div>
      </Phase>

      <Phase from={at(160.6)} to={at(166.74)}>
        <div style={{ ...column, gap: 44 }}>
          <Kicker delay={at(160.9)} accent={C.qwen}>
            What the complaint alleges
          </Kicker>
          <FlowChain
            accent={C.qwen}
            nodeWidth={420}
            delays={[at(161.4), at(163.6)]}
            nodes={[
              { label: "hold back standard DRAM", sub: "the modules cards use" },
              { label: "the market price rises", sub: "for everyone" },
            ]}
          />
          <Chip delay={at(165.0)} size={30} accent={C.qwen}>
            an allegation, not a finding
          </Chip>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** How long the forecast runs — and the one ask in the whole film. */
export const SqueezeAndSupport: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(171.74)}>
        <div style={column}>
          <CalendarStrip
            from={CAL_FROM}
            months={CAL_MONTHS}
            width={1480}
            delay={at(167.0)}
            filled={NOW}
            spans={[
              {
                from: 8,
                to: END_2027,
                label: "price squeeze",
                color: C.danger,
                delay: at(167.2),
              },
            ]}
            marks={[
              { at: NOW, label: "now", strong: true, delay: at(167.4) },
              {
                at: END_2027,
                label: "end of 2027",
                color: C.qwen,
                below: true,
                delay: at(168.4),
              },
            ]}
          />
          <Chip delay={at(169.6)} size={32} accent={C.qwen}>
            a forecast, not a schedule
          </Chip>
        </div>
      </Phase>

      <Phase from={at(171.74)} to={at(179.0)}>
        <div style={{ ...column, gap: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
            <Chip delay={at(172.1)} size={46} solid>
              Subscribe
            </Chip>
            <Reveal
              delay={at(173.4)}
              y={0}
              x={-20}
              style={{ display: "flex", alignItems: "center", gap: 16 }}
            >
              <Icon name="check" size={44} color={C.neon} />
              <span style={{ fontFamily: F.bold, fontSize: 44, color: C.neon }}>
                Like
              </span>
            </Reveal>
          </div>
          <Sub delay={at(176.6)} size={36} color={C.white}>
            these prices move every month · one breakdown a week
          </Sub>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The card the used market actually hands you. */
export const Used3090: SceneComponent = ({ start }) => {
  const at = rel(start);

  const specs = [
    { text: "released 2020 · six years old", delay: at(187.8) },
    { text: "24 GB GDDR6X", delay: at(188.7) },
    { text: "936 GB/s on-card bandwidth", delay: at(189.6) },
  ];

  return (
    <AbsoluteFill>
      <Phase from={0} to={at(191.4)}>
        <div style={{ display: "flex", alignItems: "center", gap: 90 }}>
          <GpuBoard
            label="RTX 3090"
            sub="the used-market survivor"
            width={660}
            mem={12}
            accent={C.neon}
            delay={at(183.6)}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
            {specs.map((s) => (
              <Reveal key={s.text} delay={s.delay} x={-26} y={0}>
                <span
                  style={{
                    fontFamily: F.mono,
                    fontSize: 38,
                    letterSpacing: 2,
                    color: C.white,
                  }}
                >
                  {s.text}
                </span>
              </Reveal>
            ))}
          </div>
        </div>
      </Phase>

      <Phase from={at(191.4)} to={at(195.66)}>
        <div style={{ ...column, gap: 30 }}>
          <Kicker delay={at(191.7)}>The same money, used</Kicker>
          <SplitCompare
            delay={at(191.9)}
            centerGlyph="="
            left={
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {[0, 1, 2].map((i) => (
                  <GpuBoard
                    key={i}
                    width={330}
                    mem={8}
                    power={false}
                    accent={C.neon}
                    delay={at(192.1) + i * 6}
                  />
                ))}
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 30,
                    color: C.neon,
                    letterSpacing: 2,
                    textAlign: "center",
                  }}
                >
                  3 × used RTX 3090
                </div>
              </div>
            }
            right={
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <GpuBoard width={330} mem={8} power={false} accent={C.gray} delay={at(192.4)} />
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 30,
                    color: C.gray,
                    letterSpacing: 2,
                    textAlign: "center",
                  }}
                >
                  1 × used RTX 4090
                </div>
              </div>
            }
          />
        </div>
      </Phase>
    </AbsoluteFill>
  );
};

/** The prize, and the bill that comes with it. */
export const SeventyTwoGigabytes: SceneComponent = ({ start }) => {
  const at = rel(start);

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 70 }}>
      <MemoryStack
        width={1300}
        height={86}
        capacity={72}
        scaleMax={80}
        capacityLabel="three used cards"
        delay={at(195.9)}
        stagger={14}
        segments={[
          { label: "card 1", gb: 24 },
          { label: "card 2", gb: 24 },
          { label: "card 3", gb: 24 },
        ]}
      />
      <Reveal
        delay={at(199.9)}
        y={20}
        style={{ display: "flex", alignItems: "center", gap: 26 }}
      >
        <Icon name="bolt" size={64} color={C.danger} />
        <span style={{ fontFamily: F.bold, fontSize: 52, color: C.danger }}>
          and all three of them have to be fed
        </span>
      </Reveal>
    </AbsoluteFill>
  );
};
