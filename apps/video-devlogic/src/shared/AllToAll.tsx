import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type ExchangePhase = "idle" | "dispatch" | "combine";

const hash = (i: number, seed: number) => {
  const s = Math.sin(i * 91.7 + seed * 47.3) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * Every device talking to every other device at once, and what that costs.
 *
 * `SwitchFabric` draws nodes hanging off shared switches — a statement about
 * topology and blast radius. `GroupMap` draws a fan-in ratio. Neither can say
 * the thing that makes a sparse layer expensive: that the traffic is not one
 * node fetching from one place but *all of them exchanging with all of them,
 * twice, on every single layer*. The number of drawn links is the argument,
 * which is why they are all drawn rather than summarised — going from four
 * devices to eight visibly quadruples the picture.
 *
 * Packets travel here on purpose, against the usual rule that a moving dot is
 * an unbacked latency claim: the movement *is* the subject, and the two phases
 * are distinguished by nothing except direction. `irregular` gives them
 * different sizes, which is the honest difference between a dense all-reduce
 * (fixed tensors, predictable) and a sparse dispatch (whatever the router sent).
 */
export const AllToAll: React.FC<{
  nodes?: number;
  /** Caption over the top row and under the bottom row. */
  topLabel?: string;
  bottomLabel?: string;
  phase?: ExchangePhase;
  /** Frame the packets start moving. */
  at?: number;
  /** Frames one packet takes to cross. */
  travel?: number;
  /** Variable packet sizes — the sparse case. */
  irregular?: boolean;
  /** Long links (half the row or further) turn to the congestion colour. */
  congested?: boolean;
  congestedAt?: number;
  congestedLabel?: string;
  note?: string;
  noteAt?: number;
  accent?: string;
  congestColor?: string;
  width?: number;
  height?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  nodes = 8,
  topLabel,
  bottomLabel,
  phase = "idle",
  at,
  travel = 42,
  irregular = false,
  congested = false,
  congestedAt,
  congestedLabel,
  note,
  noteAt,
  accent = C.neon,
  congestColor = C.danger,
  width = 1420,
  height = 470,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const boxW = Math.min(132, (width - (nodes - 1) * 18) / nodes);
  const boxH = 72;
  const gap = nodes > 1 ? (width - nodes * boxW) / (nodes - 1) : 0;
  const x = (i: number) => i * (boxW + gap);
  const cx = (i: number) => x(i) + boxW / 2;
  const topY = topLabel ? 48 : 14;
  const botY = height - boxH - (bottomLabel ? 52 : 18);
  const linkTop = topY + boxH;
  const linkBot = botY;

  const enter = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const draw = interpolate(frame, [delay + 8, delay + 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const jam = congested && frame >= (congestedAt ?? delay);
  const far = (i: number, j: number) => Math.abs(i - j) >= nodes / 2;
  const moving = phase !== "idle" && at !== undefined && frame >= at;
  const t = moving ? ((frame - (at ?? 0)) % travel) / travel : 0;

  const links: { i: number; j: number }[] = [];
  for (let i = 0; i < nodes; i++) {
    for (let j = 0; j < nodes; j++) links.push({ i, j });
  }

  const box = (i: number, y: number, top: boolean) => (
    <g key={`${top ? "t" : "b"}-${i}`}>
      <rect
        x={x(i)}
        y={y}
        width={boxW}
        height={boxH}
        rx={9}
        fill={C.panelSoft}
        stroke={`${accent}66`}
        strokeWidth={1}
      />
      <text
        x={cx(i)}
        y={y + boxH / 2 + 8}
        textAnchor="middle"
        style={{ fontFamily: F.mono, fontSize: 22, fill: C.white }}
      >
        {i}
      </text>
    </g>
  );

  return (
    <div style={{ width, opacity: enter, ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {topLabel ? (
          <text
            x={0}
            y={26}
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 2,
              fill: C.gray,
            }}
          >
            {topLabel}
          </text>
        ) : null}

        {links.map(({ i, j }, idx) => {
          const hot = jam && far(i, j);
          const p = Math.min(1, draw * links.length - idx * 0.35);
          if (p <= 0) return null;
          const x1 = cx(i);
          const x2 = cx(j);
          return (
            <line
              key={`l-${i}-${j}`}
              x1={x1}
              y1={linkTop}
              x2={x1 + (x2 - x1) * Math.min(1, p)}
              y2={linkTop + (linkBot - linkTop) * Math.min(1, p)}
              stroke={hot ? `${congestColor}88` : `${accent}2e`}
              strokeWidth={hot ? 2.4 : 1}
            />
          );
        })}

        {moving
          ? links.map(({ i, j }, idx) => {
              const phaseShift = hash(idx, 3);
              const local = (t + phaseShift) % 1;
              const dir = phase === "dispatch" ? local : 1 - local;
              const px = cx(i) + (cx(j) - cx(i)) * dir;
              const py = linkTop + (linkBot - linkTop) * dir;
              const hot = jam && far(i, j);
              const r = irregular ? 2.6 + hash(idx, 11) * 6 : 4.2;
              return (
                <circle
                  key={`p-${i}-${j}`}
                  cx={px}
                  cy={py}
                  r={r}
                  fill={hot ? congestColor : accent}
                  opacity={hot ? 0.95 : 0.8}
                />
              );
            })
          : null}

        {Array.from({ length: nodes }).map((_, i) => box(i, topY, true))}
        {Array.from({ length: nodes }).map((_, i) => box(i, botY, false))}

        {bottomLabel ? (
          <text
            x={0}
            y={height - 12}
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              letterSpacing: 2,
              fill: C.gray,
            }}
          >
            {bottomLabel}
          </text>
        ) : null}
      </svg>

      {congestedLabel && jam ? (
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 30,
            color: congestColor,
            marginTop: 10,
            textShadow: glow(congestColor, 0.3),
          }}
        >
          {congestedLabel}
        </div>
      ) : null}

      {note ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 30,
            color: C.gray,
            marginTop: 12,
            opacity: interpolate(
              frame,
              [noteAt ?? delay + 30, (noteAt ?? delay + 30) + 14],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
            ),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
