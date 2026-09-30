import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { Chip } from "../../shared/Chip";
import { CostSheet } from "../../shared/CostSheet";
import { Panel } from "../../shared/Panel";
import { ResendLadder } from "../../shared/ResendLadder";
import { Reveal } from "../../shared/Reveal";
import { Phase } from "../../shared/Scene";
import { SubscribeCard } from "../../shared/SubscribeCard";
import { Highlight, Kicker } from "../../shared/Type";
import { C, EASE, F, mixHex, useEnter } from "../../shared/theme";
import { ASTRA, Hero, MONEY, ModelTag, OLD, OpenAIMark, SOL } from "../components/kit";
import { rel, type SceneComponent } from "../timeline";

const col: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** One labelled track filled to `fill` of its length. */
const Meter: React.FC<{ label: string; fill: number; color: string; at: number; value?: string }> = ({
  label,
  fill,
  color,
  at,
  value,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 18], [0, 1], { ...clamp, easing: EASE });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
      <span
        style={{
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: C.gray,
          width: 110,
        }}
      >
        {label}
      </span>
      <div style={{ flex: 1, height: 30, borderRadius: 10, background: `${C.panel}aa`, overflow: "hidden" }}>
        <div
          style={{
            width: `${fill * 100}%`,
            height: "100%",
            borderRadius: 10,
            background: `linear-gradient(90deg, ${color}55, ${color})`,
            boxShadow: `0 0 20px ${color}66`,
            transformOrigin: "left center",
            scale: `${p} 1`,
          }}
        />
      </div>
      <span
        style={{
          fontFamily: F.bold,
          fontSize: 46,
          color,
          width: 90,
          textAlign: "right",
          opacity: value ? interpolate(p, [0.5, 1], [0, 1], clamp) : 0,
        }}
      >
        {value}
      </span>
    </div>
  );
};

const Side: React.FC<{
  name: string;
  sub: string;
  color: string;
  at: number;
  costAt: number;
  cost: number;
  costLabel: string;
}> = ({ name, sub, color, at, costAt, cost, costLabel }) => (
  <Panel delay={at} accent={color} width={720} padding={48}>
    <ModelTag name={name} sub={sub} color={color} delay={at} size={54} />
    <div style={{ height: 50 }} />
    <Meter label="score" fill={0.86} color={color} at={at + 8} />
    <div style={{ height: 30 }} />
    <Meter label="cost" fill={cost} color={MONEY} at={costAt} value={costLabel} />
  </Panel>
);

/** 140.22 — claim two, as two equal scores and two very unequal bills. */
export const SecondClaim: SceneComponent = ({ start }) => {
  const r = rel(start);
  const eq = useEnter(r(146.0), 12);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 60 }}>
      <Kicker delay={r(140.9)}>claim two · Deep SWE v1.1</Kicker>
      <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
        <Side
          name="GPT-6.1 Sol"
          sub="new"
          color={SOL}
          at={r(144.1)}
          costAt={r(148.7)}
          cost={0.2}
          costLabel="1×"
        />
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 120,
            color: C.white,
            opacity: eq,
            translate: `0 ${(1 - eq) * 20}px`,
          }}
        >
          =
        </div>
        <Side
          name="GPT-6 Astra"
          sub="flagship"
          color={ASTRA}
          at={r(146.5)}
          costAt={r(148.9)}
          cost={1}
          costLabel="5×"
        />
      </div>
    </AbsoluteFill>
  );
};

const Line: React.FC<{ label: string; delay: number; accent: string; children: React.ReactNode }> = ({
  label,
  delay,
  accent,
  children,
}) => (
  <Panel delay={delay} accent={accent} width={1560} padding={44}>
    <div style={{ display: "flex", alignItems: "center", gap: 50 }}>
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 26,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: C.gray,
          width: 320,
        }}
      >
        {label}
      </div>
      <div style={{ fontFamily: F.bold, fontSize: 76, color: C.white, whiteSpace: "nowrap" }}>{children}</div>
    </div>
  </Panel>
);

/** 150.52 — the headline says "nearly"; the coding result says "matches". */
export const CarefulHeadline: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 44 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
        <OpenAIMark size={60} delay={r(150.7)} />
        <Kicker delay={r(150.8)}>the headline is more careful</Kicker>
      </div>
      <Line label="headline" delay={r(153.7)} accent={MONEY}>
        Sol <Highlight delay={r(154.4)} accent={MONEY}>nearly matches</Highlight> Astra
      </Line>
      <div style={{ display: "flex", gap: 20, minHeight: 70 }}>
        <Chip delay={r(155.9)} accent={MONEY} size={30}>
          coding
        </Chip>
        <Chip delay={r(156.3)} accent={MONEY} size={30}>
          computer use
        </Chip>
        <Chip delay={r(157.3)} accent={MONEY} size={30}>
          professional work
        </Chip>
      </div>
      <Line label="Deep SWE v1.1" delay={r(158.8)} accent={SOL}>
        Sol <Highlight delay={r(161.7)}>matches</Highlight> Astra
      </Line>
    </AbsoluteFill>
  );
};

/** 162.54 — the list prices, side by side; Astra's are five times Sol's. */
export const PriceSheet: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 50 }}>
      <Kicker delay={r(162.7)}>one fifth, in money · API</Kicker>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 70 }}>
        <div style={{ ...col, alignItems: "flex-start", gap: 30 }}>
          <ModelTag name="GPT-6.1 Sol" color={SOL} delay={r(165.0)} size={50} />
          <CostSheet
            delay={r(165.3)}
            width={800}
            accent={SOL}
            title="API · list price"
            lines={[
              { label: "input", unit: "/ 1M tokens", price: "$2", weight: 0.04, accent: SOL, at: r(166.9) },
              { label: "output", unit: "/ 1M tokens", price: "$10", weight: 0.2, accent: SOL, at: r(169.2) },
            ]}
          />
        </div>
        <div style={{ ...col, alignItems: "flex-start", gap: 30 }}>
          <ModelTag name="GPT-6 Astra" color={ASTRA} delay={r(171.8)} size={50} />
          <CostSheet
            delay={r(172.0)}
            width={800}
            accent={ASTRA}
            title="API · standard price"
            lines={[
              { label: "input", unit: "/ 1M tokens", price: "$10", weight: 0.2, accent: ASTRA, at: r(172.3) },
              { label: "output", unit: "/ 1M tokens", price: "$50", weight: 1, accent: ASTRA, at: r(172.7) },
            ]}
            note="5× Sol’s prices"
            noteAt={r(173.2)}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** 174.54 — the cached-input price, against Sol's own list price and the old Sol's. */
export const CachedInput: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 50 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 70 }}>
        <div style={{ ...col, alignItems: "flex-start", gap: 20 }}>
          <Kicker delay={r(174.7)}>what matters most for agents</Kicker>
          <Chip delay={r(176.9)} accent={SOL} solid size={34}>
            cached input
          </Chip>
        </div>
        <Hero delay={r(179.7)} size={210} color={MONEY} unit="per 1M tokens">
          $0.10
        </Hero>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 60 }}>
        <BarCompare
          width={1180}
          max={2}
          barHeight={58}
          delays={[r(181.9), r(182.9), r(186.4)]}
          items={[
            { label: "GPT-6.1 Sol · standard input", value: 2, display: "$2.00", accent: SOL },
            { label: "GPT-6.1 Sol · cached input", value: 0.1, display: "$0.10", accent: MONEY },
            { label: "GPT-6 Sol · cached input", value: 0.2, display: "$0.20", accent: OLD },
          ]}
        />
        <div style={{ ...col, alignItems: "flex-start", gap: 26, paddingBottom: 10 }}>
          <Chip delay={r(183.3)} accent={MONEY} solid size={32}>
            −95% vs standard
          </Chip>
          <Chip delay={r(185.3)} accent={OLD} size={32}>
            ½ of GPT-6 Sol’s
          </Chip>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** 189.42 — every agent step resends the same context; caching reprices it. */
export const AgentResends: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ ...col, justifyContent: "center", gap: 34 }}>
      <Kicker delay={r(189.6)}>why it matters for coding agents</Kicker>
      <ResendLadder
        delay={r(191.6)}
        width={1680}
        height={660}
        blocks={[
          { label: "files", size: 3, accent: C.teal },
          { label: "instructions", size: 1.4, accent: mixHex(C.teal, C.white, 0.35) },
        ]}
        history={{ label: "history", per: 0.6 }}
        fresh={{ label: "new", size: 0.8, accent: SOL }}
        steps={8}
        stepAt={r(192.4)}
        stepEvery={14}
        cachedAt={r(198.8)}
        cachedLabel="cached · $0.10 / 1M"
        cacheRate={0.05}
        meterLabel="billed"
      />
      <Reveal delay={r(200.4)} y={14}>
        <Chip accent={MONEY} solid size={32}>
          long sessions, a lot cheaper
        </Chip>
      </Reveal>
    </AbsoluteFill>
  );
};

const BENCHES = ["computer use", "business workflows", "science", "factuality"];

/** 203.16 — the subscribe beat, then the bridge: so far, only coding. */
export const Subscribe: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill>
      <Phase from={0} to={r(210.8)}>
        <div style={{ ...col, gap: 50 }}>
          <SubscribeCard delay={r(203.3)} pressAt={r(205.4)} />
          <Reveal delay={r(207.2)} y={14}>
            <Chip accent={SOL} size={32}>
              every big release · number by number
            </Chip>
          </Reveal>
        </div>
      </Phase>

      <Phase from={r(210.8)} to={r(213.28) + 20}>
        <div style={{ ...col, gap: 50 }}>
          <Kicker delay={r(210.9)}>so far</Kicker>
          <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
            <Chip delay={r(211.4)} accent={SOL} solid size={44}>
              coding
            </Chip>
            {BENCHES.map((b, i) => (
              <Chip key={b} delay={r(211.8) + i * 4} accent={C.gray} size={36}>
                {b}
              </Chip>
            ))}
          </div>
        </div>
      </Phase>
    </AbsoluteFill>
  );
};
