import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/**
 * A row of consumers wired onto a smaller row of providers, in contiguous
 * groups — the shape of "these N share one of those".
 *
 * `RouteSplit` answers how much goes each way and `FlowChain` answers what
 * happens in what order; neither can say *how many things are attached to how
 * many other things*, which is the entire content of the MHA → MQA → GQA
 * progression, of sharding a pool of workers onto a smaller pool of connections,
 * or of any other fan-in where the ratio is the point. The count of nodes in the
 * bottom row is the quantity being argued about, so it is drawn literally: when
 * the row goes from thirty-two boxes to one, the saving is on screen without a
 * number claiming it.
 */
export const GroupMap: React.FC<{
  sources: number;
  targets: number;
  sourceLabel?: string;
  targetLabel?: string;
  sourceAccent?: string;
  targetAccent?: string;
  /** Small caption under the diagram, e.g. what one group means. */
  note?: string;
  noteAt?: number;
  width?: number;
  height?: number;
  delay?: number;
  /** Frames between adjacent links being drawn. */
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  sources,
  targets,
  sourceLabel,
  targetLabel,
  sourceAccent = C.neon,
  targetAccent = C.qwen,
  note,
  noteAt,
  width = 1180,
  height = 340,
  delay = 0,
  stagger = 1.2,
  style,
}) => {
  const frame = useCurrentFrame();

  const padX = 30;
  const inner = width - padX * 2;
  const nodeH = 46;
  const topY = 54;
  const botY = height - 54 - nodeH;

  const slot = (count: number, i: number) => {
    const w = inner / count;
    return { x: padX + w * i + w * 0.12, w: w * 0.76 };
  };

  const groupOf = (i: number) => Math.min(targets - 1, Math.floor((i * targets) / sources));

  const labelStyle: React.CSSProperties = {
    fontFamily: F.mono,
    fontSize: 20,
    letterSpacing: 2,
    textTransform: "uppercase",
    fill: C.gray,
  };

  return (
    <div style={{ width, ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {sourceLabel ? (
          <text x={padX} y={26} style={labelStyle}>
            {sourceLabel}
          </text>
        ) : null}
        {targetLabel ? (
          <text x={padX} y={height - 14} style={labelStyle}>
            {targetLabel}
          </text>
        ) : null}

        {/* Links first so the node bodies always sit on top of them. */}
        {Array.from({ length: sources }, (_, i) => {
          const g = groupOf(i);
          const a = slot(sources, i);
          const b = slot(targets, g);
          const at = delay + 10 + i * stagger;
          const p = interpolate(frame, [at, at + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          if (p <= 0) return null;
          const x1 = a.x + a.w / 2;
          const x2 = b.x + b.w / 2;
          const y1 = topY + nodeH;
          const y2 = botY;
          const mid = (y1 + y2) / 2;
          return (
            <path
              key={`l-${i}`}
              d={`M ${x1} ${y1} C ${x1} ${mid}, ${x2} ${mid}, ${x2} ${y2}`}
              stroke={targets === 1 ? targetAccent : g % 2 === 0 ? sourceAccent : targetAccent}
              strokeWidth={1.6}
              fill="none"
              opacity={p * 0.55}
            />
          );
        })}

        {Array.from({ length: sources }, (_, i) => {
          const a = slot(sources, i);
          const at = delay + i * stagger;
          const p = interpolate(frame, [at, at + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          if (p <= 0) return null;
          return (
            <rect
              key={`s-${i}`}
              x={a.x}
              y={topY + (1 - p) * 12}
              width={a.w}
              height={nodeH}
              rx={8}
              fill={`${sourceAccent}22`}
              stroke={`${sourceAccent}99`}
              strokeWidth={1.2}
              opacity={p}
            />
          );
        })}

        {Array.from({ length: targets }, (_, i) => {
          const b = slot(targets, i);
          const at = delay + 14 + i * stagger;
          const p = interpolate(frame, [at, at + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          if (p <= 0) return null;
          return (
            <rect
              key={`t-${i}`}
              x={b.x}
              y={botY - (1 - p) * 12}
              width={b.w}
              height={nodeH}
              rx={8}
              fill={`${targetAccent}2E`}
              stroke={targetAccent}
              strokeWidth={1.4}
              opacity={p}
              style={{ filter: `drop-shadow(0 0 10px ${targetAccent}55)` }}
            />
          );
        })}
      </svg>

      {note ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 24,
            color: C.gray,
            marginTop: 6,
            opacity: interpolate(
              frame,
              [noteAt ?? delay + 20, (noteAt ?? delay + 20) + 12],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            ),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
