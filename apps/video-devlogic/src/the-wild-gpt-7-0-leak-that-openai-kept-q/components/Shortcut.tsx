import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "../../shared/theme";

/**
 * The route an agent was meant to take, and the one it took instead.
 *
 * Video-specific. `BranchFork` offers two futures and asks which one happens;
 * `FlowChain` asserts that every stage feeds the next. Neither can draw the
 * thing that makes agent behaviour uncomfortable — a path that is still valid,
 * still reaches the goal, and simply ignores the middle of the diagram. So the
 * intended chain stays fully drawn and unbroken underneath, and the arc goes
 * over the top of it.
 */
export const Shortcut: React.FC<{
  steps: string[];
  goal: string;
  /** Frame the arc is drawn. */
  takeAt: number;
  label?: string;
  delay?: number;
  width?: number;
}> = ({ steps, goal, takeAt, label = "shortcut taken", delay = 0, width = 1460 }) => {
  const frame = useCurrentFrame();
  const all = [...steps, goal];
  const gap = 34;
  const boxW = (width - gap * (all.length - 1)) / all.length;
  const arcH = 180;

  const x = (i: number) => i * (boxW + gap) + boxW / 2;
  const take = interpolate(frame, [takeAt, takeAt + 22], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ position: "relative", width, paddingTop: arcH }}>
      <svg
        width={width}
        height={arcH}
        style={{ position: "absolute", top: 0, left: 0, overflow: "visible" }}
      >
        <path
          d={`M ${x(0)} ${arcH} C ${x(0)} 10, ${x(all.length - 1)} 10, ${x(all.length - 1)} ${arcH}`}
          fill="none"
          stroke={C.danger}
          strokeWidth={4}
          strokeDasharray={2600}
          strokeDashoffset={2600 * (1 - take)}
        />
        {take > 0.92 ? (
          <path
            d={`M ${x(all.length - 1) - 12} ${arcH - 20} L ${x(all.length - 1)} ${arcH} L ${x(all.length - 1) + 12} ${arcH - 20}`}
            fill="none"
            stroke={C.danger}
            strokeWidth={4}
          />
        ) : null}
      </svg>

      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width,
          textAlign: "center",
          fontFamily: F.bold,
          fontSize: 34,
          color: C.danger,
          opacity: interpolate(take, [0.5, 0.9], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {label}
      </div>

      <div style={{ display: "flex", gap }}>
        {all.map((s, i) => {
          const isGoal = i === all.length - 1;
          const p = interpolate(frame, [delay + i * 8, delay + i * 8 + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const skipped = take > 0.6 && !isGoal && i > 0;
          return (
            <div
              key={s}
              style={{
                width: boxW,
                height: 104,
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                padding: "0 14px",
                background: isGoal ? `${C.neon}18` : C.panelSoft,
                border: `1px solid ${isGoal ? C.neon : C.gray}${isGoal ? "aa" : "44"}`,
                boxShadow: isGoal ? glow(C.neon, 0.4) : "none",
                fontFamily: F.bold,
                fontSize: 28,
                color: skipped ? C.gray : C.white,
                opacity: p * (skipped ? 0.4 : 1),
                transform: `translateY(${(1 - p) * 16}px)`,
              }}
            >
              {s}
            </div>
          );
        })}
      </div>
    </div>
  );
};
