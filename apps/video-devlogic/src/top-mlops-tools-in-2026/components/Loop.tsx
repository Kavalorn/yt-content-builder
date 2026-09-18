import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, textGlow } from "../../shared/theme";

const W = 1420;
const H = 470;
const NODE_W = 440;
const NODE_H = 168;
const TOP = (H - NODE_H) / 2;
const LX = 40;
const RX = W - NODE_W - 40;

const Node: React.FC<{
  title: string;
  line: string;
  accent: string;
  x: number;
  p: number;
}> = ({ title, line, accent, x, p }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: TOP,
      width: NODE_W,
      height: NODE_H,
      padding: 28,
      borderRadius: 20,
      border: `1px solid ${accent}88`,
      background: `${C.panel}88`,
      boxShadow: `0 0 40px ${accent}1f`,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      gap: 12,
      opacity: p,
      translate: `0px ${(1 - p) * 18}px`,
    }}
  >
    <div
      style={{
        fontFamily: F.mono,
        fontSize: 21,
        letterSpacing: 3,
        textTransform: "uppercase",
        color: accent,
      }}
    >
      {title}
    </div>
    <div style={{ fontFamily: F.bold, fontSize: 32, lineHeight: 1.2, color: C.white }}>
      {line}
    </div>
  </div>
);

/**
 * Two records that answer each other, and the gap when only one exists.
 *
 * The claim of act 10 is not that these tools sit next to each other, it is
 * that the pair *closes* — you can walk the chain in either direction and never
 * hit an unknown. A row of cards cannot say that, and `FlowChain` cannot say it
 * either, because a chain has two loose ends by construction; the picture has
 * to come back to where it started or the sentence is not on screen. `broken`
 * then makes the negative case out of the same drawing rather than a new one:
 * the half you did not build is the arc that is not there, so what the viewer
 * sees is a question with nothing on the other end of it.
 */
export const Loop: React.FC<{
  left: { title: string; line: string; accent: string };
  right: { title: string; line: string; accent: string };
  /** Caption on the upper arc, left → right. */
  outLabel: string;
  /** Caption on the lower arc, right → left. */
  backLabel: string;
  delay?: number;
  /** Frame the arcs are drawn. */
  linkAt?: number;
  /** `0` cuts the upper arc, `1` the lower. */
  broken?: 0 | 1 | null;
  brokenAt?: number;
}> = ({ left, right, outLabel, backLabel, delay = 0, linkAt, broken = null, brokenAt }) => {
  const frame = useCurrentFrame();
  const at = linkAt ?? delay + 18;

  const p = (d: number) =>
    interpolate(frame, [d, d + 14], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });

  const cut = broken === null ? 0 : p(brokenAt ?? at + 12);

  const arcs: {
    d: string;
    label: string;
    labelY: number;
    head: string;
    index: 0 | 1;
  }[] = [
    {
      d: `M ${LX + NODE_W} ${TOP + 46} C ${W / 2 - 40} ${TOP - 78}, ${W / 2 + 40} ${TOP - 78}, ${RX} ${TOP + 46}`,
      label: outLabel,
      labelY: TOP - 118,
      head: `${RX},${TOP + 46} ${RX - 16},${TOP + 32} ${RX - 14},${TOP + 56}`,
      index: 0,
    },
    {
      d: `M ${RX} ${TOP + NODE_H - 46} C ${W / 2 + 40} ${TOP + NODE_H + 78}, ${W / 2 - 40} ${TOP + NODE_H + 78}, ${LX + NODE_W} ${TOP + NODE_H - 46}`,
      label: backLabel,
      labelY: TOP + NODE_H + 86,
      head: `${LX + NODE_W},${TOP + NODE_H - 46} ${LX + NODE_W + 16},${TOP + NODE_H - 60} ${LX + NODE_W + 14},${TOP + NODE_H - 32}`,
      index: 1,
    },
  ];

  return (
    <div style={{ width: W, height: H, position: "relative" }}>
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
        {arcs.map((a) => {
          const isCut = broken === a.index;
          const stroke = isCut ? C.danger : C.neon;
          const o = p(at) * (isCut ? 1 - cut * 0.75 : 1);
          return (
            <g key={a.index} opacity={o}>
              <path
                d={a.d}
                stroke={`${stroke}${isCut ? "88" : "aa"}`}
                strokeWidth={2.5}
                fill="none"
                strokeDasharray={isCut && cut > 0.5 ? "10 12" : undefined}
              />
              {isCut && cut > 0.5 ? null : (
                <polygon points={a.head} fill={`${stroke}cc`} />
              )}
            </g>
          );
        })}

        {broken !== null ? (
          <g opacity={cut}>
            <path
              d={
                broken === 0
                  ? `M ${W / 2 - 22} ${TOP - 60} L ${W / 2 + 22} ${TOP - 16} M ${W / 2 + 22} ${TOP - 60} L ${W / 2 - 22} ${TOP - 16}`
                  : `M ${W / 2 - 22} ${TOP + NODE_H + 16} L ${W / 2 + 22} ${TOP + NODE_H + 60} M ${W / 2 + 22} ${TOP + NODE_H + 16} L ${W / 2 - 22} ${TOP + NODE_H + 60}`
              }
              stroke={C.danger}
              strokeWidth={4}
              strokeLinecap="round"
            />
          </g>
        ) : null}
      </svg>

      {arcs.map((a) => (
        <div
          key={`l${a.index}`}
          style={{
            position: "absolute",
            left: 0,
            top: a.labelY,
            width: W,
            textAlign: "center",
            fontFamily: F.regular,
            fontSize: 26,
            color: broken === a.index ? C.danger : C.neon,
            textShadow: broken === a.index ? "none" : textGlow(C.neon, 0.5),
            opacity: p(at) * (broken === a.index ? 1 - cut * 0.4 : 1),
          }}
        >
          {a.label}
        </div>
      ))}

      <Node title={left.title} line={left.line} accent={left.accent} x={LX} p={p(delay)} />
      <Node
        title={right.title}
        line={right.line}
        accent={right.accent}
        x={RX}
        p={p(delay + 8)}
      />
    </div>
  );
};
