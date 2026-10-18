import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarCompare } from "../../shared/BarCompare";
import { BulletList } from "../../shared/BulletList";
import { ChipRow } from "../../shared/Chip";
import { Icon, type IconName } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { Reveal } from "../../shared/Reveal";
import { CountUp } from "../../shared/Stat";
import { Kicker } from "../../shared/Type";
import { C, EASE, EASE_IO, F, glow, textGlow } from "../../shared/theme";
import { FLASH, Mark, PRO } from "../components/Brand";
import { Failover } from "../components/Failover";
import { VerdictBoard } from "../components/VerdictBoard";
import { rel, type SceneComponent } from "../timeline";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const TileHead: React.FC<{ icon: IconName; label: string; sub: string }> = ({ icon, label, sub }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
    <Icon name={icon} size={42} color={FLASH} />
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white }}>{label}</span>
      <span style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
        {sub}
      </span>
    </div>
  </div>
);

const Big: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = FLASH }) => (
  <span style={{ fontFamily: F.bold, fontSize: 104, lineHeight: 1, color, textShadow: textGlow(color, 1) }}>{children}</span>
);

/** Tokens streaming past — the throughput tile's moving ground. */
const Stream: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const t = Math.max(0, frame - at);
  return (
    <div style={{ position: "relative", width: 640, height: 26, overflow: "hidden", borderRadius: 13, background: `${C.panel}88` }}>
      {Array.from({ length: 22 }, (_, i) => {
        const x = ((i * 34 + t * 9) % 748) - 60;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: 7,
              width: 18 + (i % 3) * 6,
              height: 12,
              borderRadius: 6,
              background: FLASH,
              opacity: frame >= at ? 0.35 + (i % 4) * 0.15 : 0,
            }}
          />
        );
      })}
    </div>
  );
};

const Ring: React.FC<{ at: number; value: number }> = ({ at, value }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 30], [0, 1], { ...clamp, easing: EASE });
  const R = 86;
  const L = 2 * Math.PI * R;
  return (
    <svg width={220} height={220} style={{ overflow: "visible" }}>
      <circle cx={110} cy={110} r={R} fill="none" stroke={C.panel} strokeWidth={16} />
      <circle
        cx={110}
        cy={110}
        r={R}
        fill="none"
        stroke={FLASH}
        strokeWidth={16}
        strokeLinecap="round"
        strokeDasharray={L}
        strokeDashoffset={L * (1 - value * p)}
        transform="rotate(-90 110 110)"
        style={{ filter: `drop-shadow(0 0 8px ${FLASH})` }}
      />
    </svg>
  );
};

const HostName: React.FC<{ children: React.ReactNode; mark?: React.ReactNode }> = ({ children, mark }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
    {mark}
    <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>{children}</span>
  </div>
);

// ── 291.10 · "Now speed, the other half of the claim." ───────────────
export const SpeedBoard: SceneComponent = ({ start }) => {
  const r = rel(start);
  const tile = { padding: 40, width: 800, height: 360 } as const;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 36, paddingTop: 40 }}>
      <div style={{ display: "flex", gap: 40 }}>
        <Panel delay={r(291.2)} {...tile} accent={FLASH}>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
            <TileHead icon="bolt" label="Throughput" sub="best host · median" />
            <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
              <Big>
                <CountUp to={153} delay={r(295.6)} duration={30} />
              </Big>
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>tokens / s</span>
            </div>
            <Stream at={r(295.6)} />
          </div>
        </Panel>
        <Panel delay={r(291.5)} {...tile} accent={FLASH}>
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: "100%" }}>
            <TileHead icon="clock" label="Latency" sub="fastest host · median" />
            <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
              <Big>
                <CountUp from={2} to={0.45} decimals={2} delay={r(299.4)} duration={26} />
              </Big>
              <span style={{ fontFamily: F.bold, fontSize: 40, color: C.gray }}>s</span>
            </div>
            <span style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 2, color: C.gray }}>round trip · P50</span>
          </div>
        </Panel>
      </div>
      <div style={{ display: "flex", gap: 40 }}>
        <Panel delay={r(302.62)} {...tile} accent={FLASH}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20, height: "100%" }}>
            <TileHead icon="server" label="3 hosts" sub="requests fail over" />
            <Failover
              at={r(305.0)}
              hosts={[
                <HostName key="ds" mark={<Mark name="deepseek" size={32} />}>
                  DeepSeek
                </HostName>,
                <HostName key="di">DeepInfra</HostName>,
                <HostName key="in">inference.net</HostName>,
              ]}
            />
          </div>
        </Panel>
        <Panel delay={r(308.4)} {...tile} accent={FLASH}>
          <div style={{ display: "flex", alignItems: "center", gap: 40, height: "100%" }}>
            <div style={{ position: "relative", width: 220, height: 220 }}>
              <Ring at={r(309.6)} value={0.9991} />
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon name="shield" size={64} color={FLASH} />
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <TileHead icon="check" label="Availability" sub="last 3 days" />
              <span style={{ fontFamily: F.bold, fontSize: 84, lineHeight: 1, color: FLASH, textShadow: textGlow(FLASH, 1) }}>
                <CountUp to={99.91} decimals={2} delay={r(309.6)} duration={30} suffix="%" />
              </span>
              <Reveal delay={r(311.2)} y={8}>
                <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray }}>99.06% without failover</span>
              </Reveal>
            </div>
          </div>
        </Panel>
      </div>
    </AbsoluteFill>
  );
};

const IconTile: React.FC<{ name: IconName }> = ({ name }) => (
  <div
    style={{
      width: 40,
      height: 40,
      borderRadius: 10,
      background: C.panel,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    <Icon name={name} size={26} color={C.gray} />
  </div>
);

// ── 313.56 · "And developers didn't wait for a verdict." ─────────────
export const WhoUsesIt: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44 }}>
      <Kicker delay={r(313.7)}>Top apps · tokens sent to V4.1 Flash</Kicker>
      <BarCompare
        width={1400}
        barHeight={34}
        max={3.85}
        delays={[r(316.6), r(320.6), r(321.5), r(322.3), r(323.4)]}
        items={[
          { label: "Claude Code", value: 3.85, display: "3.85B", accent: FLASH, mark: <Mark name="claude" size={40} delay={r(316.6)} /> },
          { label: "Hermes Agent", value: 2.16, display: "2.16B", accent: C.teal, mark: <IconTile name="sparkle" /> },
          { label: "DeepSeek Harness", value: 1.6, display: "1.6B", accent: C.teal, mark: <Mark name="deepseek" size={40} /> },
          { label: "omp", value: 1.38, display: "1.38B", accent: C.teal, mark: <IconTile name="terminal" /> },
          { label: "Cursor", value: 0.973, display: "973M", accent: C.teal, mark: <Mark name="cursor" size={40} delay={r(323.4)} /> },
        ]}
      />
      <ChipRow
        items={["Coding agents", "Terminal agents", "Computer use", "Long-horizon jobs"]}
        delay={r(327.8)}
        stagger={30}
        size={30}
      />
    </AbsoluteFill>
  );
};

// ── 333.08 · "So here's where it lands." ─────────────────────────────
export const Verdict: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", gap: 44 }}>
      <Kicker delay={r(333.2)}>Where it lands</Kicker>
      <VerdictBoard
        width={1500}
        lines={[
          { label: "16× cheaper", sub: "output tokens", stamp: "real", color: FLASH, at: r(335.46) },
          { label: "Fresh input", sub: "$0.10 vs $0.12", stamp: "≈ same", color: C.gray, at: r(338.0) },
          { label: "The low price", sub: "fewer active parameters", stamp: "believable", color: C.teal, at: r(341.64) },
          {
            label: "Beats V4 Pro",
            sub: "DeepSeek's claim",
            stamp: "unproven",
            color: C.qwen,
            at: r(345.4),
            mark: <Mark name="deepseek" size={56} delay={r(345.4)} />,
          },
        ]}
      />
    </AbsoluteFill>
  );
};

const UseCase: React.FC<{
  icon: IconName;
  title: string;
  color: string;
  at: number;
  items: string[];
  delays: number[];
}> = ({ icon, title, color, at, items, delays }) => (
  <Panel delay={at} width={760} height={560} padding={56} accent={color} active>
    <div style={{ display: "flex", flexDirection: "column", gap: 50 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
        <div
          style={{
            width: 84,
            height: 84,
            borderRadius: 42,
            border: `3px solid ${color}`,
            boxShadow: glow(color, 0.5),
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name={icon} size={48} color={color} strokeWidth={2} />
        </div>
        <span style={{ fontFamily: F.bold, fontSize: 60, color }}>{title}</span>
      </div>
      <BulletList items={items} delays={delays} accent={color} size={40} gap={30} />
    </div>
  </Panel>
);

// ── 351.02 · "If your agent writes a lot ..." ─────────────────────────
export const UseIt: SceneComponent = ({ start }) => {
  const r = rel(start);
  return (
    <AbsoluteFill style={{ flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 60 }}>
      <UseCase
        icon="check"
        title="Flash first"
        color={FLASH}
        at={r(351.1)}
        items={["Writes a lot", "Checks its own work", "Reuses cached context"]}
        delays={[r(352.4), r(353.9), r(355.4)]}
      />
      <UseCase
        icon="alert"
        title="Keep a check"
        color={C.qwen}
        at={r(357.9)}
        items={["Must know facts", "Must admit it doesn't"]}
        delays={[r(358.8), r(360.4)]}
      />
    </AbsoluteFill>
  );
};

const NameCard: React.FC<{
  version: string;
  tier: string;
  color: string;
  y: number;
  tag?: string;
  tagAt?: number;
  tagColor?: string;
  versionAt: number;
  at: number;
}> = ({ version, tier, color, y, tag, tagAt = 0, tagColor = C.gray, versionAt, at }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
  const v = interpolate(frame, [versionAt, versionAt + 14], [0, 1], { ...clamp, easing: EASE });
  const t = interpolate(frame, [tagAt, tagAt + 10], [0, 1], { ...clamp, easing: EASE });
  return (
    <div
      style={{
        position: "absolute",
        left: 960 - 560,
        top: 540 - 95 + y,
        width: 1120,
        height: 190,
        boxSizing: "border-box",
        padding: "0 60px",
        borderRadius: 30,
        background: C.panelSoft,
        border: `2px solid ${color}77`,
        boxShadow: glow(color, 0.35),
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        opacity: p,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
        <Mark name="deepseek" size={70} delay={at} />
        <span style={{ position: "relative", fontFamily: F.bold, fontSize: 100, color: C.white, textShadow: textGlow(color, v * 0.8) }}>
          {version}
          <span
            style={{
              position: "absolute",
              left: 0,
              bottom: -4,
              height: 6,
              borderRadius: 3,
              width: `${v * 100}%`,
              background: color,
              boxShadow: `0 0 14px ${color}`,
            }}
          />
        </span>
        <span style={{ fontFamily: F.bold, fontSize: 100, color, opacity: 1 - v * 0.55 }}>{tier}</span>
      </div>
      {tag ? (
        <span
          style={{
            fontFamily: F.mono,
            fontSize: 30,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: tagColor,
            padding: "12px 24px",
            borderRadius: 14,
            border: `2px solid ${tagColor}`,
            opacity: t,
          }}
        >
          {tag}
        </span>
      ) : null}
    </div>
  );
};

// ── 362.36 · "Either way, the tier name matters less than the version number now." ──
export const TierName: SceneComponent = ({ start }) => {
  const r = rel(start);
  const frame = useCurrentFrame();
  const swapAt = r(368.3);
  const swap = interpolate(frame, [swapAt, swapAt + 18], [0, 1], { ...clamp, easing: EASE_IO });
  const SLOT = 125;
  const proTag = frame >= swapAt ? "older" : "better";
  return (
    <AbsoluteFill>
      <NameCard
        version="V4"
        tier="Pro"
        color={PRO}
        y={-SLOT + swap * 2 * SLOT}
        at={r(362.5)}
        versionAt={r(364.4)}
        tag={proTag}
        tagAt={r(366.6)}
        tagColor={frame >= swapAt ? C.gray : PRO}
      />
      <NameCard
        version="V4.1"
        tier="Flash"
        color={FLASH}
        y={SLOT - swap * 2 * SLOT}
        at={r(362.7)}
        versionAt={r(364.4)}
        tag="newer"
        tagAt={swapAt + 10}
        tagColor={FLASH}
      />
    </AbsoluteFill>
  );
};
