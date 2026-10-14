import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Y = 330;
const UP = 150;

/** One beat on the route: a ringed icon with a mono caption. */
const RouteNode: React.FC<{
  x: number;
  y: number;
  icon: IconName;
  color: string;
  p: number;
  label: string;
  above?: boolean;
}> = ({ x, y, icon, color, p, label, above = true }) => (
  <div
    style={{
      position: "absolute",
      left: x - 34,
      top: y - 34,
      width: 68,
      height: 68,
      opacity: p,
      translate: `0px ${(1 - p) * 14}px`,
    }}
  >
    <div
      style={{
        width: 68,
        height: 68,
        borderRadius: 34,
        background: C.bg,
        border: `3px solid ${color}`,
        boxShadow: glow(color, 0.7),
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name={icon} size={34} color={color} />
    </div>
    <div
      style={{
        position: "absolute",
        left: -90,
        right: -90,
        top: above ? -46 : 84,
        textAlign: "center",
        fontFamily: F.mono,
        fontSize: 24,
        letterSpacing: 2,
        color,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </div>
  </div>
);

/** Mono caption pinned under or over a point of the route. */
const Caption: React.FC<{ x: number; y: number; color: string; p: number; children: React.ReactNode }> = ({
  x,
  y,
  color,
  p,
  children,
}) => (
  <div
    style={{
      position: "absolute",
      left: x - 160,
      width: 320,
      top: y,
      textAlign: "center",
      fontFamily: F.mono,
      fontSize: 24,
      letterSpacing: 2,
      color,
      opacity: p,
      textShadow: color === C.neon ? textGlow(C.neon, 0.5) : "none",
    }}
  >
    {children}
  </div>
);

/**
 * Active Focus as a route: start, a hard goal, a wall that forces another
 * approach, a blocker it works through, new information it adapts to, a
 * question it asks, and a checkpoint it stops at before the final, important
 * step. Every beat has its own frame so the drawing follows the narration
 * clause by clause.
 *
 * Specific to this film: the beats are the release's own description of
 * Active Focus, in its order.
 */
export const FocusRoute: React.FC<{
  showAt: number;
  straightAt: number;
  detourAt: number;
  throughAt: number;
  infoAt: number;
  askAt: number;
  checkAt: number;
  approveAt: number;
  goalAt: number;
  width?: number;
  height?: number;
}> = ({ showAt, straightAt, detourAt, throughAt, infoAt, askAt, checkAt, approveAt, goalAt, width = 1600, height = 520 }) => {
  const frame = useCurrentFrame();
  const at = (t: number, d = 30) => interpolate(frame, [t, t + d], [0, 1], { ...clamp, easing: EASE });

  const segs = [
    { d: `M 130 ${Y} L 500 ${Y}`, p: at(straightAt, 32) },
    { d: `M 500 ${Y} C 570 ${Y}, 600 ${UP}, 720 ${UP} L 900 ${UP}`, p: at(detourAt, 36) },
    { d: `M 900 ${UP} L 1060 ${UP}`, p: at(throughAt, 26) },
    { d: `M 1060 ${UP} C 1150 ${UP}, 1140 ${Y}, 1230 ${Y}`, p: at(infoAt + 10, 30) },
    { d: `M 1230 ${Y} L 1330 ${Y}`, p: at(askAt + 24, 20) },
    { d: `M 1330 ${Y} L 1470 ${Y}`, p: at(approveAt + 6, 24) },
  ];

  const wallHit = segs[0].p >= 1;
  const broken = at(throughAt + 8, 12);
  const goal = at(goalAt, 14);
  const approved = frame >= approveAt;

  return (
    <div style={{ position: "relative", width, height, opacity: at(showAt, 14) }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {/* The route it would have liked to take */}
        <path d={`M 130 ${Y} L 1470 ${Y}`} stroke={`${C.gray}33`} strokeWidth={3} strokeDasharray="10 14" fill="none" />
        {segs.map((s, i) => (
          <path
            key={i}
            d={s.d}
            fill="none"
            stroke={C.neon}
            strokeWidth={6}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - s.p}
            style={{ filter: `drop-shadow(0 0 8px ${C.neon}AA)` }}
          />
        ))}
      </svg>

      {/* Wall — forces another approach */}
      <div
        style={{
          position: "absolute",
          left: 532,
          top: Y - 90,
          width: 18,
          height: 180,
          borderRadius: 6,
          background: wallHit ? C.danger : `${C.gray}66`,
          boxShadow: wallHit ? glow(C.danger, 0.8) : "none",
        }}
      />
      <Caption x={541} y={Y + 106} color={wallHit ? C.danger : C.gray} p={at(straightAt + 20, 12)}>
        dead end
      </Caption>
      <Caption x={800} y={UP - 64} color={C.neon} p={at(detourAt + 16, 12)}>
        another approach
      </Caption>

      {/* Blocker it works through */}
      <div
        style={{
          position: "absolute",
          left: 972,
          top: UP - 50,
          width: 16,
          height: 100,
          borderRadius: 5,
          background: broken > 0.5 ? "transparent" : C.danger,
          border: broken > 0.5 ? `3px dashed ${C.gray}88` : "none",
          opacity: 1 - broken * 0.4,
        }}
      />
      <Caption x={980} y={UP + 64} color={broken > 0.5 ? C.gray : C.danger} p={at(detourAt + 30, 12)}>
        blocker
      </Caption>

      <RouteNode x={1060} y={UP} icon="bell" color={C.qwen} p={at(infoAt, 12)} label="new info" />
      <RouteNode x={1230} y={Y} icon="chat" color={C.white} p={at(askAt, 12)} label="asks" above={false} />
      <RouteNode
        x={1330}
        y={Y}
        icon={approved ? "check" : "user"}
        color={approved ? C.neon : C.qwen}
        p={at(checkAt, 12)}
        label="checks in"
      />

      {/* Start and goal */}
      <div
        style={{
          position: "absolute",
          left: 40,
          top: Y - 44,
          width: 88,
          height: 88,
          borderRadius: 44,
          border: `3px solid ${C.white}`,
          background: C.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: F.mono,
          fontSize: 20,
          color: C.white,
        }}
      >
        START
      </div>
      <div
        style={{
          position: "absolute",
          left: 1470,
          top: Y - 60,
          width: 120,
          height: 120,
          borderRadius: 60,
          border: `3px solid ${C.neon}`,
          background: `${C.neon}${goal > 0.5 ? "33" : "10"}`,
          boxShadow: glow(C.neon, 0.4 + goal),
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon name="target" size={46} color={C.neon} />
      </div>
      <Caption x={1530} y={Y + 76} color={C.neon} p={1}>
        HARD GOAL
      </Caption>
    </div>
  );
};
