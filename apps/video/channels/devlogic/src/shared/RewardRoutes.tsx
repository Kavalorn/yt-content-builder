import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

export type RewardRoute = {
  label: string;
  sub?: string;
  accent?: string;
  /** Frame the route draws. */
  at?: number;
  /** Frame the route is ruled out: dimmed, with a cross on its label. */
  struckAt?: number;
  /** Frames at which a reward pulse leaves the start along this route. */
  rewardAt?: number[];
};

/**
 * Reward hacking in one picture: a start, a goal, the long honest route and
 * the short one that cuts through, and a reward signal that only looks at the
 * goal.
 *
 * `BranchFork` is two mutually exclusive *outcomes*; `FlowChain` is one route;
 * `ForwardBackward` is a pipeline and its return path. Here both routes end at
 * the *same* place, which is the point: the optimiser cannot tell them apart,
 * so whichever is cheaper collects the reward. The honest route is drawn long
 * and winding and the shortcut straight, so the length difference is visible
 * without a number; reward pulses travel along a route and tally at the goal
 * (`rewardAt`), and `pressure` → `pressureTo` at `pressureAt` turns up the
 * push behind the start — more pressure, more pulses, same shortcut.
 *
 * Route 0 is the long one (drawn over the top), route 1 the shortcut.
 */
export const RewardRoutes: React.FC<{
  start: { label: string; sub?: string };
  goal: { label: string; sub?: string };
  routes: [RewardRoute, RewardRoute];
  rewardLabel?: string;
  pressure?: number;
  pressureTo?: number;
  pressureAt?: number;
  pressureLabel?: string;
  travel?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  start,
  goal,
  routes,
  rewardLabel = "reward",
  pressure = 0,
  pressureTo,
  pressureAt,
  pressureLabel = "pressure",
  travel = 22,
  width = 1640,
  height = 600,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });

  const nodeW = 280;
  const sx = 170 + nodeW / 2;
  const gx = width - nodeW / 2 - 20;
  const y = height * 0.66;
  const top = height * 0.14;
  const paths = [
    `M ${sx} ${y} C ${sx + 220} ${y}, ${sx + 160} ${top}, ${sx + 420} ${top} ` +
      `L ${gx - 420} ${top} C ${gx - 160} ${top}, ${gx - 220} ${y}, ${gx} ${y}`,
    `M ${sx} ${y} L ${gx} ${y}`,
  ];

  const p =
    pressureAt === undefined || pressureTo === undefined
      ? pressure
      : interpolate(frame, [pressureAt, pressureAt + 24], [pressure, pressureTo], { ...clamp, easing: EASE_IO });

  const tint = (i: number) => routes[i].accent ?? (i === 0 ? accent : C.danger);
  const arrivedCount = (i: number) => (routes[i].rewardAt ?? []).filter((t) => frame >= t + travel).length;

  const node = (x: number, label: string, sub: string | undefined, icon: "cpu" | "target", lit: boolean) => (
    <div
      style={{
        position: "absolute",
        left: x - nodeW / 2,
        top: y,
        width: nodeW,
        translate: "0px -50%",
        padding: "22px 24px",
        borderRadius: 20,
        background: "rgba(22, 26, 31, 0.95)",
        border: `2px solid ${lit ? C.white : C.panel}`,
        boxShadow: lit ? glow(C.white, 0.4) : "0 20px 50px rgba(0,0,0,0.45)",
        display: "flex",
        alignItems: "center",
        gap: 16,
        opacity: enter,
      }}
    >
      <Icon name={icon} size={46} color={C.white} />
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white, lineHeight: 1.1 }}>{label}</span>
        {sub ? <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 1 }}>{sub}</span> : null}
      </div>
    </div>
  );

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {routes.map((rt, i) => {
          const at = rt.at ?? delay + 10 + i * 14;
          const draw = interpolate(frame, [at, at + 24], [0, 1], { ...clamp, easing: EASE_IO });
          const struck = rt.struckAt === undefined ? 0 : interpolate(frame, [rt.struckAt, rt.struckAt + 12], [0, 1], clamp);
          const c = tint(i);
          return (
            // A zero-length dash still paints a round cap, so an undrawn route is hidden outright.
            <g key={i} opacity={draw > 0 ? 1 - struck * 0.65 : 0}>
              <path d={paths[i]} fill="none" stroke={c} strokeOpacity={0.18} strokeWidth={16} pathLength={1} strokeDasharray={`${draw} 1`} />
              <path
                d={paths[i]}
                fill="none"
                stroke={c}
                strokeWidth={4}
                pathLength={1}
                strokeDasharray={`${draw} 1`}
                strokeLinecap="round"
                style={{ filter: `drop-shadow(0 0 6px ${c})` }}
              />
              {(rt.rewardAt ?? []).map((t) => {
                if (frame < t || frame > t + travel) return null;
                const q = interpolate(frame, [t, t + travel], [0, 1], { ...clamp, easing: EASE_IO });
                return (
                  <path
                    key={t}
                    d={paths[i]}
                    fill="none"
                    stroke={C.white}
                    strokeWidth={10}
                    strokeLinecap="round"
                    pathLength={1}
                    strokeDasharray="0.04 2"
                    strokeDashoffset={-q * 0.96}
                    style={{ filter: `drop-shadow(0 0 10px ${c})` }}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>

      {routes.map((rt, i) => {
        const at = rt.at ?? delay + 10 + i * 14;
        const e = interpolate(frame, [at + 10, at + 24], [0, 1], { ...clamp, easing: EASE });
        const struck = rt.struckAt === undefined ? 0 : interpolate(frame, [rt.struckAt, rt.struckAt + 12], [0, 1], clamp);
        const c = tint(i);
        return (
          <div
            key={`l${i}`}
            style={{
              position: "absolute",
              left: width / 2,
              top: i === 0 ? top - 22 : y + 30,
              translate: i === 0 ? "-50% -100%" : "-50% 0px",
              opacity: e * (1 - struck * 0.45),
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "12px 26px",
              borderRadius: 999,
              background: C.bgDeep,
              border: `2px solid ${c}`,
              boxShadow: glow(c, 0.5),
              whiteSpace: "nowrap",
            }}
          >
            {struck > 0 ? <Icon name="cross" size={34} color={C.danger} strokeWidth={2.8} /> : null}
            <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{rt.label}</span>
            {rt.sub ? <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 1 }}>{rt.sub}</span> : null}
          </div>
        );
      })}

      {/* Pressure behind the start. */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: y,
          translate: "0px -50%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 6,
          opacity: enter * (0.25 + p * 0.75),
        }}
      >
        <svg width={130} height={80} viewBox="0 0 130 80">
          {[0, 1, 2].map((k) => (
            <path
              key={k}
              d={`M ${14 + k * 36} 12 L ${44 + k * 36} 40 L ${14 + k * 36} 68`}
              fill="none"
              stroke={C.white}
              strokeWidth={6}
              strokeLinecap="round"
              opacity={0.35 + 0.65 * Math.max(0, Math.min(1, p * 3 - k))}
            />
          ))}
        </svg>
        <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>
          {pressureLabel}
        </span>
      </div>

      {node(sx, start.label, start.sub, "cpu", false)}
      {node(gx, goal.label, goal.sub, "target", arrivedCount(0) + arrivedCount(1) > 0)}

      {/* Reward tally at the goal, per route. */}
      <div
        style={{
          position: "absolute",
          left: gx,
          top: y + 70,
          translate: "-50% 0px",
          display: "flex",
          gap: 12,
        }}
      >
        {[0, 1].map((i) => {
          const n = arrivedCount(i);
          if (n === 0) return null;
          const c = tint(i);
          return (
            <div
              key={i}
              style={{
                padding: "10px 20px",
                borderRadius: 999,
                background: `${c}22`,
                border: `2px solid ${c}`,
                boxShadow: glow(c, 0.7),
                fontFamily: F.mono,
                fontSize: 26,
                color: C.white,
                whiteSpace: "nowrap",
              }}
            >
              +{n} {rewardLabel}
            </div>
          );
        })}
      </div>
    </div>
  );
};
