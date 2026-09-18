import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type FlowNode = {
  label: string;
  sub?: string;
  accent?: string;
};

/** Horizontal pipeline: nodes connected by animated arrows.
 * Set `lossy` to mark the joints as information loss (red). */
export const FlowChain: React.FC<{
  nodes: FlowNode[];
  delay?: number;
  /** Per-node entrance frames. Overrides `delay` / `stagger` — needed when the
   * nodes are named by the narration at uneven intervals. */
  delays?: number[];
  stagger?: number;
  accent?: string;
  lossy?: boolean;
  nodeWidth?: number;
  compact?: boolean;
  style?: React.CSSProperties;
}> = ({
  nodes,
  delay = 0,
  delays,
  stagger = 14,
  accent = C.neon,
  lossy = false,
  nodeWidth = 250,
  compact = false,
  style,
}) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: compact ? 14 : 24,
        ...style,
      }}
    >
      {nodes.map((node, i) => {
        const d = delays?.[i] ?? delay + i * stagger;
        const p = interpolate(frame, [d, d + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const color = node.accent ?? accent;
        // connector belongs to the gap before this node
        const cd = d - stagger / 2;
        const cp = interpolate(frame, [cd, cd + 12], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

        return (
          <React.Fragment key={node.label}>
            {i > 0 ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  opacity: cp,
                }}
              >
                <div
                  style={{
                    width: (compact ? 44 : 72) * cp,
                    height: 2,
                    background: lossy ? `${C.danger}88` : `${accent}88`,
                  }}
                />
                <div
                  style={{
                    fontSize: 26,
                    lineHeight: 1,
                    color: lossy ? C.danger : accent,
                  }}
                >
                  {lossy ? "✕" : "›"}
                </div>
              </div>
            ) : null}

            <div
              style={{
                width: nodeWidth,
                padding: compact ? "18px 20px" : "26px 28px",
                borderRadius: 16,
                background: `linear-gradient(160deg, ${C.panel}dd, ${C.bg}cc)`,
                border: `1px solid ${color}55`,
                boxShadow: `0 14px 40px rgba(0,0,0,0.45), 0 0 30px ${color}18`,
                textAlign: "center",
                opacity: p,
                scale: interpolate(p, [0, 1], [0.9, 1], {
                  output: "perceptual-scale",
                }),
              }}
            >
              <div
                style={{
                  fontFamily: F.bold,
                  fontSize: compact ? 26 : 30,
                  color: C.white,
                }}
              >
                {node.label}
              </div>
              {node.sub ? (
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 18,
                    marginTop: 8,
                    letterSpacing: 1,
                    color,
                  }}
                >
                  {node.sub}
                </div>
              ) : null}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
