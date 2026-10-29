import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow, useEnter } from "./theme";

/**
 * Running flat out and going nowhere: a runner on a moving belt, the belt's
 * ticks streaming away under their feet, an effort meter pinned at the top and
 * a "ground covered" readout stuck at zero — the Red Queen effect, a
 * treadmill, any "keeping up" that covers no distance.
 *
 * Why not `EnduranceTrack` or `RaceLanes`: their runners move along a course
 * and the claim is who gets further or finishes first. Here the claim is that
 * nobody moves however hard they run, so the optional course on top (`goal`)
 * is drawn only to show the marker never leaving the start. `stopAt` eases the
 * belt and the runner to a standstill — stepping off.
 *
 * The figure is computed joint by joint from one phase, so the stride never
 * loops visibly and freezes cleanly when the belt stops.
 */
export const RunInPlace: React.FC<{
  /** Name on the runner's marker on the course. */
  label?: string;
  /** Caption on the belt itself. */
  belt?: string;
  /** Far end of the course; omit to draw no course. */
  goal?: string;
  effortLabel?: string;
  distanceLabel?: string;
  distanceValue?: string;
  /** Frame the belt starts slowing down. */
  stopAt?: number;
  stopOver?: number;
  width?: number;
  height?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  label = "You",
  belt,
  goal,
  effortLabel = "Effort",
  distanceLabel = "Ground covered",
  distanceValue = "0",
  stopAt,
  stopOver = 24,
  width = 1400,
  height = 560,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = useEnter(delay, 16);

  // Distance the belt has travelled, in frames of full speed. Past `stopAt`
  // the speed falls linearly to zero, so this is its integral.
  const u =
    stopAt === undefined ? 0 : Math.min(1, Math.max(0, (frame - stopAt) / stopOver));
  const pos =
    stopAt === undefined || frame < stopAt ? frame : stopAt + stopOver * (u - (u * u) / 2);
  const amp = 1 - u;

  const groundY = height - 120;
  const cx = width * 0.34;
  const beltL = cx - 300;
  const beltR = cx + 300;
  const L1 = 66;
  const L2 = 64;
  const phase = pos * 0.33;
  const hipY = groundY - (L1 + L2) * 0.95 - amp * 7 * Math.abs(Math.sin(phase));
  const hip = { x: cx, y: hipY };

  const leg = (i: number) => {
    const p = phase + i * Math.PI;
    const thigh = amp * 0.75 * Math.sin(p);
    const flex = 0.1 + amp * (0.7 + 0.7 * Math.cos(p));
    const knee = { x: hip.x + L1 * Math.sin(thigh), y: hip.y + L1 * Math.cos(thigh) };
    const foot = {
      x: knee.x + L2 * Math.sin(thigh - flex),
      y: knee.y + L2 * Math.cos(thigh - flex),
    };
    return `M ${hip.x} ${hip.y} L ${knee.x} ${knee.y} L ${foot.x} ${foot.y}`;
  };

  const lean = 0.04 + 0.2 * amp;
  const shoulder = { x: hip.x + 88 * Math.sin(lean), y: hip.y - 88 * Math.cos(lean) };
  const head = { x: shoulder.x + 34 * Math.sin(lean), y: shoulder.y - 34 * Math.cos(lean) };

  const arm = (i: number) => {
    const p = phase + i * Math.PI;
    const a = -0.85 * amp * Math.sin(p);
    const elbow = { x: shoulder.x + 48 * Math.sin(a), y: shoulder.y + 48 * Math.cos(a) };
    const fa = a + 0.15 + 1.5 * amp;
    const hand = { x: elbow.x + 44 * Math.sin(fa), y: elbow.y + 44 * Math.cos(fa) };
    return `M ${shoulder.x} ${shoulder.y} L ${elbow.x} ${elbow.y} L ${hand.x} ${hand.y}`;
  };

  const tickGap = 46;
  const beltShift = (pos * 14) % tickGap;
  const ticks = Array.from({ length: Math.ceil((beltR - beltL) / tickGap) + 1 }, (_, k) => {
    return beltL + k * tickGap - beltShift;
  }).filter((x) => x > beltL + 8 && x < beltR - 8);
  const rollerAngle = (pos * 14) / 18;

  const effort = amp * (0.93 + 0.07 * Math.sin(frame * 0.7));
  const marker = 76 + amp * 3 * Math.sin(frame * 0.9);

  const limb = {
    fill: "none",
    stroke: accent,
    strokeWidth: 15,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {goal ? (
          <g>
            <line x1={60} y1={48} x2={width - 60} y2={48} stroke={C.panel} strokeWidth={6} strokeLinecap="round" />
            <line
              x1={60}
              y1={48}
              x2={width - 60}
              y2={48}
              stroke={C.teal}
              strokeWidth={2}
              strokeDasharray="4 14"
              strokeDashoffset={pos * 6}
            />
            <circle cx={marker} cy={48} r={14} fill={accent} style={{ filter: `drop-shadow(0 0 10px ${accent})` }} />
            <path d={`M ${width - 60} 48 L ${width - 60} 6 L ${width - 24} 18 L ${width - 60} 30`} fill={C.gray} />
          </g>
        ) : null}

        {/* Speed streaks behind the runner. */}
        {Array.from({ length: 7 }, (_, k) => {
          const span = 300;
          const x = cx - 90 - ((pos * 24 + k * 61) % span);
          const y = hipY - 70 + k * 22;
          return (
            <line
              key={k}
              x1={x}
              y1={y}
              x2={x - 50 - (k % 3) * 30}
              y2={y}
              stroke={accent}
              strokeWidth={3}
              strokeLinecap="round"
              opacity={amp * 0.45 * (1 - ((pos * 24 + k * 61) % span) / span)}
            />
          );
        })}

        {/* Belt. */}
        <rect x={beltL - 26} y={groundY} width={beltR - beltL + 52} height={40} rx={20} fill={C.bgDeep} stroke={C.teal} strokeWidth={2} />
        {ticks.map((x, k) => (
          <line key={k} x1={x} y1={groundY + 7} x2={x - 10} y2={groundY + 33} stroke={C.teal} strokeWidth={3} opacity={0.75} />
        ))}
        {[beltL - 6, beltR + 6].map((x) => (
          <g key={x}>
            <circle cx={x} cy={groundY + 20} r={15} fill={C.panel} stroke={C.gray} strokeWidth={2} />
            <line
              x1={x}
              y1={groundY + 20}
              x2={x + 13 * Math.cos(-rollerAngle)}
              y2={groundY + 20 + 13 * Math.sin(-rollerAngle)}
              stroke={C.gray}
              strokeWidth={2}
            />
          </g>
        ))}
        <rect x={beltR + 10} y={groundY - 150} width={14} height={160} rx={7} fill={C.panel} />
        <rect x={beltR - 40} y={groundY - 166} width={90} height={22} rx={8} fill={C.panel} stroke={C.teal} strokeWidth={1.5} />

        {/* Runner: far limbs first, dimmer. */}
        <g opacity={0.45}>
          <path d={leg(1)} {...limb} />
          <path d={arm(1)} {...limb} strokeWidth={13} />
        </g>
        <g style={{ filter: `drop-shadow(0 0 14px ${accent}88)` }}>
          <path d={`M ${hip.x} ${hip.y} L ${shoulder.x} ${shoulder.y}`} {...limb} strokeWidth={20} />
          <circle cx={head.x} cy={head.y} r={23} fill={accent} />
          <path d={leg(0)} {...limb} />
          <path d={arm(0)} {...limb} strokeWidth={13} />
        </g>
      </svg>

      {goal ? (
        <>
          <div style={{ position: "absolute", left: 40, top: 76, fontFamily: F.mono, fontSize: 22, color: accent, letterSpacing: 2 }}>
            {label}
          </div>
          <div style={{ position: "absolute", right: 30, top: 76, fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2 }}>
            {goal}
          </div>
        </>
      ) : null}

      {belt ? (
        <div
          style={{
            position: "absolute",
            left: beltL,
            width: beltR - beltL,
            top: groundY + 56,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          {belt}
        </div>
      ) : null}

      <div
        style={{
          position: "absolute",
          left: beltR + 120,
          right: 0,
          top: groundY - 300,
          display: "flex",
          flexDirection: "column",
          gap: 44,
        }}
      >
        <div>
          <div style={{ fontFamily: F.regular, fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color: C.gray }}>
            {effortLabel}
          </div>
          <div style={{ marginTop: 14, height: 26, width: "100%", maxWidth: 420, borderRadius: 13, background: C.bgDeep, border: `1px solid ${C.teal}66`, overflow: "hidden" }}>
            <div
              style={{
                height: "100%",
                width: `${effort * 100}%`,
                borderRadius: 13,
                background: `linear-gradient(90deg, ${C.teal}, ${accent})`,
                boxShadow: glow(accent, 0.8),
              }}
            />
          </div>
        </div>
        <div>
          <div style={{ fontFamily: F.regular, fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color: C.gray }}>
            {distanceLabel}
          </div>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 150,
              lineHeight: 1,
              color: C.white,
              textShadow: textGlow(C.white, 0.4),
              opacity: interpolate(frame, [delay + 10, delay + 26], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            {distanceValue}
          </div>
        </div>
      </div>
    </div>
  );
};
