import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type RingNode = {
  label: string;
  sub?: string;
  icon?: IconName;
  accent?: string;
  /** Frame the node and the arc leading into it appear. */
  at?: number;
};

/**
 * A self-reinforcing loop drawn as a ring: nodes on a circle, clockwise arcs
 * with arrowheads between them, and a pulse that orbits the ring and gets
 * faster every lap — the loop feeding itself.
 *
 * `ControlLoop` is a regulated cycle: stages in a row, a return rail and a
 * time budget per tick — it states a deadline. `FlowChain` is a line with a
 * start and an end. Neither can state "this has no start, and it speeds up":
 * the ring has no first stage, and `accel` makes each lap shorter than the
 * one before, so a vicious (or virtuous) circle reads as one without a word.
 * Every node flashes as the pulse passes it. `center` holds whatever the loop
 * is about — a label, a row of marks.
 */
export const LoopRing: React.FC<{
  nodes: RingNode[];
  radius?: number;
  nodeWidth?: number;
  /** Label on the arc that closes the loop (last node → first). */
  returnLabel?: string;
  center?: React.ReactNode;
  centerAt?: number;
  /** Frame the pulse starts orbiting. */
  spinAt?: number;
  /** Laps per second when the pulse starts. */
  speed?: number;
  /** Extra laps per second gained every second. */
  accel?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  nodes,
  radius = 330,
  nodeWidth = 380,
  returnLabel,
  center,
  centerAt,
  spinAt,
  speed = 0.25,
  accel = 0.12,
  accent = C.neon,
  delay = 0,
  stagger = 20,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = nodes.length;
  const size = radius * 2 + 200;
  const cx = size / 2;
  const cy = size / 2;
  const angOf = (i: number) => (i / n) * Math.PI * 2;
  const pt = (a: number, r = radius) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r];
  const atOf = (i: number) => nodes[i].at ?? delay + i * stagger;
  const e = (f: number, d = 16) =>
    interpolate(frame, [f, f + d], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });

  // Pulse position: integral of a linearly growing angular speed.
  const t = spinAt !== undefined ? Math.max(0, frame - spinAt) / 30 : 0;
  const laps = spinAt !== undefined && frame >= spinAt ? speed * t + 0.5 * accel * t * t : 0;
  const pulseA = laps * Math.PI * 2;
  const [px, py] = pt(pulseA);
  // Node flash: how close the pulse is to it, in fractions of a lap.
  const near = (i: number) => {
    if (spinAt === undefined || frame < spinAt) return 0;
    const d = Math.abs(((laps - i / n) % 1 + 1.5) % 1 - 0.5);
    return Math.max(0, 1 - d * n * 2.2);
  };
  const gapA = 0.26; // radians kept clear around each node

  return (
    <div style={{ position: "relative", width: size, height: size, ...style }}>
      <svg width={size} height={size} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <defs>
          <marker id="ring-arrow" viewBox="0 0 10 10" refX={6} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={accent} />
          </marker>
        </defs>
        {nodes.map((_, i) => {
          const a0 = angOf(i) + gapA;
          const a1 = angOf(i + 1) - gapA;
          const [x0, y0] = pt(a0);
          const [x1, y1] = pt(a1);
          const draw = e(i === n - 1 ? atOf(n - 1) + stagger - 10 : atOf(i + 1) - 10, 18);
          return (
            <path
              key={i}
              d={`M ${x0} ${y0} A ${radius} ${radius} 0 0 1 ${x1} ${y1}`}
              fill="none"
              stroke={accent}
              strokeWidth={4}
              strokeOpacity={0.75}
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - draw}
              markerEnd={draw > 0.95 ? "url(#ring-arrow)" : undefined}
            />
          );
        })}
        {spinAt !== undefined && frame >= spinAt ? (
          <circle cx={px} cy={py} r={14} fill={C.white} style={{ filter: `drop-shadow(0 0 14px ${accent})` }} />
        ) : null}
      </svg>

      {returnLabel ? (
        (() => {
          const a = (angOf(n - 1) + Math.PI * 2) / 2;
          const [lx, ly] = pt(a, radius + 64);
          return (
            <div
              style={{
                position: "absolute",
                left: lx - 160,
                top: ly - 20,
                width: 320,
                textAlign: "center",
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 2,
                textTransform: "uppercase",
                color: accent,
                opacity: e(atOf(n - 1) + stagger, 14),
              }}
            >
              {returnLabel}
            </div>
          );
        })()
      ) : null}

      {nodes.map((node, i) => {
        const [x, y] = pt(angOf(i));
        const k = e(atOf(i));
        const f = near(i);
        const c = node.accent ?? accent;
        return (
          <div
            key={node.label}
            style={{
              position: "absolute",
              left: x - nodeWidth / 2,
              top: y - 56,
              width: nodeWidth,
              minHeight: 112,
              borderRadius: 20,
              background: C.bgDeep,
              border: `2px solid ${f > 0.1 ? C.white : c}`,
              boxShadow: glow(c, 0.5 + f * 1.4),
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "16px 24px",
              opacity: k,
              translate: `0px ${(1 - k) * 18}px`,
            }}
          >
            {node.icon ? <Icon name={node.icon} size={48} color={c} strokeWidth={1.8} /> : null}
            <div>
              <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, lineHeight: 1.1 }}>{node.label}</div>
              {node.sub ? (
                <div style={{ fontFamily: F.regular, fontSize: 20, color: C.gray, marginTop: 4 }}>{node.sub}</div>
              ) : null}
            </div>
          </div>
        );
      })}

      {center ? (
        <div
          style={{
            position: "absolute",
            left: cx - radius * 0.6,
            top: cy - radius * 0.6,
            width: radius * 1.2,
            height: radius * 1.2,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: e(centerAt ?? delay, 16),
          }}
        >
          {center}
        </div>
      ) : null}
    </div>
  );
};
