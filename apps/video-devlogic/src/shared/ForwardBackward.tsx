import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type PassStage = {
  label: string;
  /** Short caption under the label — a dtype, a unit, an operator. */
  sub?: string;
  accent?: string;
  /** The return path dies here: this stage is not differentiable. */
  blocks?: boolean;
};

/**
 * A chain of stages with a forward path along the top and a return path along
 * the bottom that is allowed to take a different route.
 *
 * `FlowChain` and `StageRail` both draw a row of stages, and both assert one
 * direction of travel: the arrow between two nodes says the left one becomes
 * the right one, and there is nowhere for a signal to come back. Every claim
 * about training is the opposite shape — the interesting event happens on the
 * way *back*, at a stage the forward pass walked through without trouble. That
 * is unreadable on a one-way pipeline: with a single rail, "the gradient stops
 * at the quantiser" has to be written in a caption instead of being visible as
 * a broken line under a box that is plainly still there.
 *
 * `TeleportLink` also draws two channels between the same endpoints, but its
 * channels are simultaneous and its phases are a protocol; here the two passes
 * are sequential and the second one is a repair of the first.
 *
 * `blocks` marks the stage the return path cannot cross — the rail breaks under
 * it and the pulse stops dead. `detour` then bridges that break with a dashed
 * arc and lets the pulse through, which is the entire straight-through
 * estimator argument in one diagram: same stages, same forward pass, one lane
 * added underneath.
 */
export const ForwardBackward: React.FC<{
  stages: PassStage[];
  forwardLabel?: string;
  backwardLabel?: string;
  /** Frame the forward pulse starts crossing. Omit for a still diagram. */
  forwardAt?: number;
  /** Frame the return pulse starts crossing, right to left. */
  backwardAt?: number;
  /** Frames a pulse takes to cross the whole row. */
  travel?: number;
  /** Bridge the break with a dashed arc and let the return pulse through. */
  detour?: boolean;
  detourAt?: number;
  detourLabel?: string;
  /** Caption pinned under the blocking stage. */
  blockLabel?: string;
  accent?: string;
  backColor?: string;
  blockColor?: string;
  width?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  stages,
  forwardLabel = "forward",
  backwardLabel = "backward",
  forwardAt,
  backwardAt,
  travel = 40,
  detour = false,
  detourAt,
  detourLabel,
  blockLabel,
  accent = C.neon,
  backColor = C.qwen,
  blockColor = C.danger,
  width = 1440,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();

  const n = stages.length;
  const gap = 24;
  const boxW = (width - gap * (n - 1)) / n;
  const boxH = 132;
  const topRail = 34;
  const boxTop = 78;
  const botRail = boxTop + boxH + 44;
  const dip = 52;
  const height = botRail + dip + 56;

  const left = (i: number) => i * (boxW + gap);
  const blockIndex = stages.findIndex((s) => s.blocks);
  const hasBlock = blockIndex >= 0;
  const blockA = hasBlock ? left(blockIndex) - 10 : 0;
  const blockB = hasBlock ? left(blockIndex) + boxW + 10 : 0;

  const bridged = detour
    ? interpolate(frame, [detourAt ?? delay, (detourAt ?? delay) + 16], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASE,
      })
    : 0;

  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  /** Vertical offset of the return lane at x — the dip around the block. */
  const dipAt = (x: number) => {
    if (!hasBlock || bridged === 0) return 0;
    if (x < blockA || x > blockB) return 0;
    const t = (x - blockA) / (blockB - blockA);
    return Math.sin(Math.PI * t) * dip * bridged;
  };

  /** Position of a travelling pulse, or null while it is not on the rail. */
  const pulse = (at: number | undefined, from: number, to: number) => {
    if (at === undefined || frame < at || frame > at + travel + 26) return null;
    const p = interpolate(frame, [at, at + travel], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return from + (to - from) * p;
  };

  const fwd = pulse(forwardAt, 6, width - 6);
  const bwdRaw = pulse(backwardAt, width - 6, 6);
  // Before the detour exists the return pulse cannot pass the broken rail.
  const bwdX =
    bwdRaw === null
      ? null
      : hasBlock && bridged < 0.6
        ? Math.max(bwdRaw, blockB)
        : bwdRaw;
  const stopped =
    bwdX !== null && hasBlock && bridged < 0.6 && bwdX <= blockB + 0.5;

  const arrow = (x: number, y: number, dir: 1 | -1, color: string) => (
    <path
      d={`M ${x} ${y} l ${-12 * dir} -8 M ${x} ${y} l ${-12 * dir} 8`}
      stroke={color}
      strokeWidth={2.5}
      strokeLinecap="round"
      fill="none"
    />
  );

  return (
    <div style={{ width, position: "relative", height, ...style }}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, opacity: appear }}
      >
        {/* forward rail */}
        <line
          x1={6}
          y1={topRail}
          x2={width - 8}
          y2={topRail}
          stroke={`${accent}88`}
          strokeWidth={2}
        />
        {arrow(width - 8, topRail, 1, accent)}
        {fwd !== null ? (
          <circle
            cx={fwd}
            cy={topRail}
            r={7}
            fill={accent}
            style={{ filter: `drop-shadow(0 0 10px ${accent})` }}
          />
        ) : null}

        {/* return rail, broken under the blocking stage */}
        <line
          x1={width - 6}
          y1={botRail}
          x2={hasBlock ? blockB : 8}
          y2={botRail}
          stroke={`${backColor}88`}
          strokeWidth={2}
        />
        {hasBlock ? (
          <>
            <line
              x1={blockA}
              y1={botRail}
              x2={8}
              y2={botRail}
              stroke={`${backColor}88`}
              strokeWidth={2}
            />
            <line
              x1={blockB}
              y1={botRail}
              x2={blockA}
              y2={botRail}
              stroke={blockColor}
              strokeWidth={2}
              strokeDasharray="6 9"
              opacity={0.5 * (1 - bridged)}
            />
            <g
              opacity={1 - bridged}
              stroke={blockColor}
              strokeWidth={3}
              strokeLinecap="round"
            >
              <path
                d={`M ${(blockA + blockB) / 2 - 11} ${botRail - 11} l 22 22`}
              />
              <path
                d={`M ${(blockA + blockB) / 2 + 11} ${botRail - 11} l -22 22`}
              />
            </g>
            <path
              d={`M ${blockB} ${botRail} C ${blockB - (blockB - blockA) * 0.28} ${
                botRail + dip * 1.32
              }, ${blockA + (blockB - blockA) * 0.28} ${
                botRail + dip * 1.32
              }, ${blockA} ${botRail}`}
              stroke={accent}
              strokeWidth={2.5}
              strokeDasharray="10 8"
              fill="none"
              opacity={bridged}
            />
          </>
        ) : null}
        {arrow(8, botRail, -1, backColor)}
        {bwdX !== null ? (
          <circle
            cx={bwdX}
            cy={botRail + dipAt(bwdX)}
            r={7}
            fill={stopped ? blockColor : backColor}
            style={{
              filter: `drop-shadow(0 0 10px ${stopped ? blockColor : backColor})`,
            }}
          />
        ) : null}
      </svg>

      {/* rail captions */}
      <Caption
        text={forwardLabel}
        color={accent}
        delay={delay + 4}
        style={{ position: "absolute", left: 4, top: topRail - 36 }}
      />
      <Caption
        text={backwardLabel}
        color={backColor}
        delay={delay + 4}
        style={{ position: "absolute", right: 4, top: botRail + 14 }}
      />

      {detourLabel && hasBlock ? (
        <div
          style={{
            position: "absolute",
            left: blockA,
            width: blockB - blockA,
            top: botRail + dip * 1.05,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 22,
            color: accent,
            letterSpacing: 1,
            opacity: bridged,
          }}
        >
          {detourLabel}
        </div>
      ) : null}

      {blockLabel && hasBlock ? (
        <div
          style={{
            position: "absolute",
            left: blockA,
            width: blockB - blockA,
            top: botRail - 68,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 21,
            color: bridged > 0.6 ? C.gray : blockColor,
            opacity: appear,
          }}
        >
          {blockLabel}
        </div>
      ) : null}

      {/* stages */}
      {stages.map((s, i) => {
        const at = delay + i * stagger;
        const p = interpolate(frame, [at, at + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const tone = s.accent ?? (s.blocks ? blockColor : accent);
        return (
          <div
            key={s.label}
            style={{
              position: "absolute",
              left: left(i),
              top: boxTop,
              width: boxW,
              height: boxH,
              borderRadius: 16,
              background: `${tone}0F`,
              border: `1px solid ${tone}${s.blocks ? "AA" : "55"}`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              padding: 14,
              textAlign: "center",
              opacity: p,
              translate: `0px ${(1 - p) * 16}px`,
            }}
          >
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 30,
                color: C.white,
                lineHeight: 1.1,
              }}
            >
              {s.label}
            </span>
            {s.sub ? (
              <span style={{ fontFamily: F.mono, fontSize: 21, color: tone }}>
                {s.sub}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};

const Caption: React.FC<{
  text: string;
  color: string;
  delay: number;
  style?: React.CSSProperties;
}> = ({ text, color, delay, style }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        fontFamily: F.regular,
        fontSize: 20,
        letterSpacing: 5,
        textTransform: "uppercase",
        color,
        opacity: interpolate(frame, [delay, delay + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
        ...style,
      }}
    >
      {text}
    </div>
  );
};
