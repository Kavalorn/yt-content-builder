import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow, textGlow } from "./theme";

export type MeterPhase = {
  /** Frame this phase starts. Phases must be in order. */
  at: number;
  /** Units entering the pipe per second — the visible density of the flow. */
  rate: number;
  /** What the counter reads by the end of this phase. */
  bill: number;
  /** Mono line under the counter while this phase runs. */
  caption?: string;
  /** `false` takes the gate out: units pass untinted and the bill stops following them. */
  metered?: boolean;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const dollars = (v: number) =>
  v < 10 ? `$${v.toFixed(2)}` : `$${Math.round(v).toLocaleString("en-US")}`;

/**
 * Usage-based billing as a pipe: work flows in from the left, every unit is
 * tinted the moment it crosses the meter, and the bill on the right follows
 * the flow. Turn the rate up and the counter runs; set `metered: false` and
 * the same flood goes through the same pipe while the counter sits still.
 *
 * `CostSheet` lists prices and `BreakEven` plots totals over months; neither
 * shows the mechanism — that the bill is the flow — so neither can make the
 * point that ten times the traffic is ten times the invoice on one side and
 * the same invoice on the other. One component for both states keeps the
 * comparison honest: only the gate changes between them.
 */
export const TokenMeter: React.FC<{
  source: { label: string; sub?: string; icon?: IconName };
  phases: MeterPhase[];
  meterLabel?: string;
  flatLabel?: string;
  billLabel?: string;
  format?: (v: number) => string;
  /** Frames a unit takes to cross the whole pipe. */
  travel?: number;
  width?: number;
  accent?: string;
  billColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  source,
  phases,
  meterLabel = "per token",
  flatLabel = "flat",
  billLabel = "this month",
  format = dollars,
  travel = 70,
  width = 1640,
  accent = C.neon,
  billColor = C.qwen,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });

  const srcW = 300;
  const billW = 420;
  const pipeL = srcW + 40;
  const pipeR = width - billW - 40;
  const pipeLen = pipeR - pipeL;
  const gateX = pipeL + pipeLen * 0.55;
  const H = 300;
  const cy = H / 2;

  // Which phase is running, and the one before it.
  let idx = -1;
  phases.forEach((p, i) => {
    if (frame >= p.at) idx = i;
  });
  const cur = idx >= 0 ? phases[idx] : null;
  const metered = cur ? cur.metered !== false : true;
  const nextAt = idx >= 0 && idx < phases.length - 1 ? phases[idx + 1].at : (cur?.at ?? 0) + 90;
  const prevBill = idx > 0 ? phases[idx - 1].bill : 0;
  const bill = cur
    ? cur.metered === false
      ? cur.bill
      : interpolate(frame, [cur.at, Math.max(cur.at + 1, nextAt)], [prevBill, cur.bill], clamp)
    : 0;

  // Units in flight: emitted at a fixed interval per phase, kept only while
  // they are inside the pipe. Computed for the visible window, not from zero.
  const units: { x: number; billed: boolean }[] = [];
  phases.forEach((p, i) => {
    const end = i < phases.length - 1 ? phases[i + 1].at : Infinity;
    const step = fps / Math.max(0.01, p.rate);
    const from = Math.max(p.at, frame - travel);
    const to = Math.min(end, frame);
    if (to < from) return;
    for (let k = Math.ceil((from - p.at) / step); p.at + k * step <= to; k++) {
      const born = p.at + k * step;
      const x = pipeL + ((frame - born) / travel) * pipeLen;
      units.push({ x, billed: p.metered !== false && x > gateX });
    }
  });

  const gateColor = metered ? billColor : accent;

  return (
    <div style={{ position: "relative", width, height: H, opacity: enter, ...style }}>
      {/* source */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: cy - 110,
          width: srcW,
          height: 220,
          borderRadius: 22,
          background: `${C.panel}dd`,
          border: `1.5px solid ${accent}77`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
        }}
      >
        <Icon name={source.icon ?? "layers"} size={64} color={accent} />
        <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, textAlign: "center" }}>{source.label}</div>
        {source.sub ? <div style={{ fontFamily: F.mono, fontSize: 20, color: C.gray }}>{source.sub}</div> : null}
      </div>

      {/* pipe */}
      <svg width={width} height={H} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <rect
          x={pipeL}
          y={cy - 34}
          width={pipeLen}
          height={68}
          rx={34}
          fill={`${C.bgDeep}cc`}
          stroke={C.panel}
          strokeWidth={2}
        />
        {units.map((u, i) =>
          u.x >= pipeL + 10 && u.x <= pipeR - 40 ? (
            <rect
              key={i}
              x={u.x}
              y={cy - 13}
              width={30}
              height={26}
              rx={6}
              fill={u.billed ? billColor : accent}
              opacity={u.billed ? 0.95 : 0.8}
              style={{ filter: `drop-shadow(0 0 6px ${u.billed ? billColor : accent})` }}
            />
          ) : null,
        )}
        {/* the gate */}
        <rect
          x={gateX - 8}
          y={cy - 70}
          width={16}
          height={140}
          rx={8}
          fill={metered ? gateColor : "transparent"}
          stroke={gateColor}
          strokeWidth={metered ? 0 : 3}
          strokeDasharray={metered ? undefined : "8 8"}
          style={{ filter: metered ? `drop-shadow(0 0 12px ${gateColor})` : undefined }}
        />
      </svg>

      <div
        style={{
          position: "absolute",
          left: gateX,
          top: cy - 120,
          translate: "-50% 0px",
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 3,
          textTransform: "uppercase",
          color: gateColor,
          whiteSpace: "nowrap",
        }}
      >
        {metered ? meterLabel : flatLabel}
      </div>

      {/* bill */}
      <div
        style={{
          position: "absolute",
          right: 0,
          top: cy - 130,
          width: billW,
          height: 260,
          borderRadius: 24,
          background: `${C.panel}dd`,
          border: `1.5px solid ${metered ? billColor : accent}88`,
          boxShadow: glow(metered ? billColor : accent, 0.4),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
        }}
      >
        <div style={{ fontFamily: F.mono, fontSize: 22, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
          {billLabel}
        </div>
        <div
          style={{
            fontFamily: F.display,
            fontSize: 92,
            lineHeight: 1.05,
            color: metered ? billColor : accent,
            textShadow: textGlow(metered ? billColor : accent, 0.6),
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {format(bill)}
        </div>
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.white, minHeight: 28, textAlign: "center" }}>
          {cur?.caption ?? ""}
        </div>
      </div>
    </div>
  );
};
