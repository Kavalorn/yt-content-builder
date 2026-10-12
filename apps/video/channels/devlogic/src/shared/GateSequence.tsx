import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow, mixHex } from "./theme";

export type SeqGate = {
  label: string;
  sub?: string;
  icon?: IconName;
  /** Share of the arrivals at this gate that get through it (0–1). */
  pass: number;
  accent?: string;
  /** Frame the gate appears. */
  at?: number;
};

const rnd = (i: number, k: number) => {
  const s = Math.sin(i * 91.7 + k * 271.3) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * A crowd walking left to right through a row of doors, thinning at each one:
 * whoever does not get through piles up in front of the door that stopped
 * them, and stays there.
 *
 * `Funnel` shows the *result* of sieving — the layers people end up in.
 * This is the sieving itself, in order: tiers of access, gated rollouts,
 * conversion steps. `pass` is per gate, so the crowd that reaches the third
 * door is the product of all three, and the piles in front of each door make
 * the losses countable rather than implied.
 */
export const GateSequence: React.FC<{
  gates: SeqGate[];
  /** Number of walkers. */
  crowd?: number;
  flowAt?: number;
  /** Frames between walkers setting off. */
  every?: number;
  /** Frames a walker takes to cross one segment between doors. */
  travel?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  gates,
  crowd = 60,
  flowAt = 0,
  every = 2,
  travel = 50,
  width = 1600,
  height = 420,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const seg = width / (gates.length + 1);
  const gx = (i: number) => seg * (i + 1);
  const laneTop = 60;
  const laneH = height - 190;
  const doorH = laneH + 30;

  const cumulative: number[] = [];
  gates.reduce((acc, g, i) => {
    cumulative[i] = acc * g.pass;
    return cumulative[i];
  }, 1);

  const walkers: React.ReactNode[] = [];
  for (let j = 0; j < crowd; j++) {
    const start = flowAt + j * every;
    if (frame < start) continue;
    const r = rnd(j, 1);
    let stop = gates.length;
    for (let i = 0; i < gates.length; i++) {
      if (r >= cumulative[i]) {
        stop = i;
        break;
      }
    }
    const endX =
      stop === gates.length
        ? width - 24 - rnd(j, 2) * (seg * 0.55)
        : gx(stop) - 34 - rnd(j, 2) * (seg * 0.5);
    const x = Math.min(endX, ((frame - start) / travel) * seg - 20);
    const arrived = x >= endX - 0.5;
    const settle = arrived && stop < gates.length ? 1 : 0;
    const y = laneTop + 20 + rnd(j, 3) * (laneH - 40);
    const color = stop === gates.length ? accent : mixHex(accent, C.gray, 0.4 + 0.5 * settle);
    walkers.push(
      <circle
        key={j}
        cx={x}
        cy={y}
        r={7}
        fill={color}
        opacity={x < 0 ? 0 : 1 - 0.55 * settle}
        style={stop === gates.length ? { filter: `drop-shadow(0 0 8px ${accent})` } : undefined}
      />,
    );
  }

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <line x1={0} x2={width} y1={laneTop + laneH + 14} y2={laneTop + laneH + 14} stroke={C.panel} strokeWidth={2} />
        {walkers}
      </svg>
      {gates.map((g, i) => {
        const at = g.at ?? delay + i * 10;
        const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
        const color = g.accent ?? accent;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: gx(i) - 36,
              top: laneTop - 15,
              width: 72,
              opacity: e,
              translate: `0px ${(1 - e) * 16}px`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <div
              style={{
                width: 72,
                height: doorH,
                borderRadius: "36px 36px 6px 6px",
                border: `3px solid ${color}`,
                borderBottom: "none",
                background: `linear-gradient(180deg, ${color}26, ${color}08)`,
                boxShadow: glow(color, 0.5),
                display: "flex",
                justifyContent: "center",
                paddingTop: 22,
              }}
            >
              {g.icon ? <Icon name={g.icon} size={34} color={color} strokeWidth={1.8} /> : null}
            </div>
            <div
              style={{
                marginTop: 24,
                fontFamily: F.bold,
                fontSize: 34,
                color: C.white,
                whiteSpace: "nowrap",
              }}
            >
              {g.label}
            </div>
            {g.sub ? (
              <div
                style={{
                  marginTop: 6,
                  fontFamily: F.mono,
                  fontSize: 18,
                  letterSpacing: 2,
                  color: C.gray,
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                }}
              >
                {g.sub}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
