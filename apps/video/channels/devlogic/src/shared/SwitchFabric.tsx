import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

/**
 * Nodes wired to the shared switches they depend on, and what disappears when
 * one of those switches does.
 *
 * `GroupMap` draws the same fan-in and stops there: it states a sharing ratio,
 * which is a fact about capacity planning. The claim a fabric diagram has to
 * carry is a fact about *blast radius* — that the failure of one box a viewer
 * would not have looked at takes every node hanging off it with it, and that
 * the rest of the picture carries on as if nothing happened. That needs a
 * failure to be a state of the drawing rather than a second drawing, so the
 * links keep their positions and only their colour and their traffic change.
 *
 * Dots travel along the links on purpose. Everywhere else in the registry a
 * moving dot is a claim about latency that the diagram cannot back up; here
 * the traffic between the nodes is the entire reason the switch exists, and
 * its stopping is what the failure looks like.
 */
export const SwitchFabric: React.FC<{
  switches?: number;
  nodes?: number;
  /** Caption above the switch row. */
  switchLabel?: string;
  /** Caption under the node row. */
  nodeLabel?: string;
  traffic?: boolean;
  /** Frame one switch dies. Omit for a healthy fabric. */
  failAt?: number;
  failIndex?: number;
  /** Line under the diagram, printed with the failure. */
  failLabel?: string;
  accent?: string;
  width?: number;
  height?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  switches = 4,
  nodes = 24,
  switchLabel,
  nodeLabel,
  traffic = true,
  failAt,
  failIndex = 1,
  failLabel,
  accent = C.neon,
  width = 1420,
  height = 440,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const failed = failAt !== undefined && frame >= failAt;

  const swY = 92;
  const swH = 76;
  const nodeY = height - 96;
  const nodeSize = 30;
  const per = Math.ceil(nodes / switches);

  const swW = (width - (switches - 1) * 60) / switches;
  const swX = (i: number) => i * (swW + 60);
  const nodeGap = (width - nodes * nodeSize) / (nodes - 1);
  const nodeX = (i: number) => i * (nodeSize + nodeGap);

  const draw = interpolate(frame, [delay + 10, delay + 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const owner = (n: number) => Math.min(switches - 1, Math.floor(n / per));
  const dead = (n: number) => failed && owner(n) === failIndex;

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: nodes }, (_, n) => {
          const s = owner(n);
          const x1 = swX(s) + swW / 2;
          const y1 = swY + swH;
          const x2 = nodeX(n) + nodeSize / 2;
          const y2 = nodeY;
          const gone = dead(n);
          const c = gone ? C.danger : accent;
          const mx = x1 + (x2 - x1) * draw;
          const my = y1 + (y2 - y1) * draw;
          return (
            <g key={n}>
              <line
                x1={x1}
                y1={y1}
                x2={mx}
                y2={my}
                stroke={c}
                strokeWidth={gone ? 2 : 1.4}
                strokeOpacity={gone ? 0.75 : 0.45}
                strokeDasharray={gone ? "6 7" : undefined}
              />
              {traffic && !gone && draw > 0.99 ? (
                <circle
                  cx={x1 + (x2 - x1) * (((frame * 0.018 + n * 0.13) % 1 + 1) % 1)}
                  cy={y1 + (y2 - y1) * (((frame * 0.018 + n * 0.13) % 1 + 1) % 1)}
                  r={3}
                  fill={accent}
                  opacity={0.9}
                />
              ) : null}
            </g>
          );
        })}
      </svg>

      {Array.from({ length: switches }, (_, i) => {
        const down = failed && i === failIndex;
        const c = down ? C.danger : accent;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: swX(i),
              top: swY,
              width: swW,
              height: swH,
              borderRadius: 10,
              background: down ? `${C.danger}1e` : `${C.panel}bb`,
              border: `1px solid ${c}${down ? "cc" : "66"}`,
              boxShadow: down ? glow(C.danger, 0.9) : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                background: down ? C.danger : accent,
                opacity: down ? 1 : 0.5 + 0.5 * Math.sin(frame * 0.18 + i),
              }}
            />
            <span style={{ fontFamily: F.mono, fontSize: 22, color: down ? C.danger : C.gray }}>
              {down ? "down" : "switch"}
            </span>
          </div>
        );
      })}

      {Array.from({ length: nodes }, (_, n) => {
        const gone = dead(n);
        return (
          <div
            key={n}
            style={{
              position: "absolute",
              left: nodeX(n),
              top: nodeY,
              width: nodeSize,
              height: nodeSize,
              borderRadius: 5,
              background: gone ? `${C.danger}22` : `${accent}30`,
              border: `1px solid ${gone ? C.danger : accent}${gone ? "aa" : "77"}`,
            }}
          />
        );
      })}

      {switchLabel ? (
        <div
          style={{
            position: "absolute",
            top: swY - 46,
            left: 0,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.gray,
            letterSpacing: 1,
          }}
        >
          {switchLabel}
        </div>
      ) : null}

      {nodeLabel ? (
        <div
          style={{
            position: "absolute",
            top: nodeY + nodeSize + 18,
            left: 0,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.gray,
            letterSpacing: 1,
          }}
        >
          {nodeLabel}
        </div>
      ) : null}

      {failLabel && failed ? (
        <div
          style={{
            position: "absolute",
            top: nodeY + nodeSize + 18,
            right: 0,
            fontFamily: F.bold,
            fontSize: 26,
            color: C.danger,
            opacity: interpolate(frame, [failAt ?? 0, (failAt ?? 0) + 10], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {failLabel}
        </div>
      ) : null}
    </div>
  );
};
