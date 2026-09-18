import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type RouteBranch = {
  label: string;
  sub?: string;
  /** Short tags listed under the destination — the actual traffic. */
  items?: string[];
  accent?: string;
  /** 0…1 share of the traffic. Drives lane thickness, nothing else. */
  share: number;
  /** Overrides the auto-generated percentage caption on the lane. */
  shareLabel?: string;
};

/**
 * One source, two destinations, and lanes whose thickness is the split.
 *
 * `FlowChain` is a pipeline — everything that enters one end leaves the other,
 * so it cannot say "most of this goes here and a little goes there". That
 * sentence is the entire point of a hybrid deployment, and thickness is the
 * only encoding that delivers it without a pie chart: the viewer reads the
 * proportion before reading either label.
 *
 * Nothing travels along the lanes. A dot moving down a pipe would be a claim
 * about latency, which is not what this diagram is about.
 */
export const RouteSplit: React.FC<{
  source: { label: string; sub?: string };
  branches: [RouteBranch, RouteBranch];
  width?: number;
  height?: number;
  /** Node box width. Widen it when a destination label would otherwise wrap. */
  nodeWidth?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  source,
  branches,
  width = 1460,
  height = 470,
  nodeWidth = 380,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const nodeW = nodeWidth;
  const srcX = 0;
  const dstX = width - nodeW;
  const midY = height / 2;
  const laneStartX = srcX + nodeW;
  const laneEndX = dstX;
  const laneSpan = laneEndX - laneStartX;

  // Lane thickness: a floor so the minority lane stays a lane rather than a
  // hairline, and a ceiling so the majority does not swallow its own label.
  const thick = (share: number) => 10 + share * 78;
  const targetY = [height * 0.17, height * 0.83];

  const draw = interpolate(frame, [delay + 14, delay + 44], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0 }}
      >
        {branches.map((b, i) => {
          const accent = b.accent ?? C.neon;
          const y = targetY[i] + 0;
          const t = thick(b.share);
          const c1 = laneStartX + laneSpan * 0.45;
          const c2 = laneStartX + laneSpan * 0.55;
          const d = `M ${laneStartX} ${midY} C ${c1} ${midY}, ${c2} ${y}, ${laneEndX} ${y}`;
          // Approximate arc length is enough for a wipe; the exact value only
          // has to over-cover, never under-cover.
          const len = laneSpan + Math.abs(y - midY);

          return (
            <g key={b.label}>
              <path
                d={d}
                fill="none"
                stroke={`${accent}22`}
                strokeWidth={t}
                strokeLinecap="round"
              />
              <path
                d={d}
                fill="none"
                stroke={accent}
                strokeWidth={t}
                strokeLinecap="round"
                strokeDasharray={len}
                strokeDashoffset={len * (1 - draw)}
                opacity={0.85}
                style={{ filter: `drop-shadow(0 0 10px ${accent}88)` }}
              />
            </g>
          );
        })}
      </svg>

      {/* lane share captions, sitting on the lanes themselves */}
      {branches.map((b, i) => {
        const accent = b.accent ?? C.neon;
        const y = (midY + targetY[i]) / 2;
        return (
          <div
            key={`${b.label}-share`}
            style={{
              // Wide enough that the caption never wraps across its own lane —
              // a two-line label here lands on the stroke and becomes unreadable.
              position: "absolute",
              left: laneStartX + laneSpan * 0.5 - 160,
              top: y - 52,
              width: 320,
              textAlign: "center",
              whiteSpace: "nowrap",
              fontFamily: F.mono,
              fontSize: 22,
              letterSpacing: 2,
              color: accent,
              textShadow: `0 2px 10px ${C.bgDeep}, 0 0 14px ${C.bgDeep}`,
              opacity: interpolate(frame, [delay + 40, delay + 56], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            {b.shareLabel ?? `${Math.round(b.share * 100)}%`}
          </div>
        );
      })}

      {/* source */}
      <Node
        x={srcX}
        y={midY - 62}
        w={nodeW}
        label={source.label}
        sub={source.sub}
        accent={C.white}
        delay={delay}
      />

      {branches.map((b, i) => (
        <Node
          key={b.label}
          x={dstX}
          y={targetY[i] - 62}
          w={nodeW}
          label={b.label}
          sub={b.sub}
          items={b.items}
          accent={b.accent ?? C.neon}
          delay={delay + 34 + i * 8}
        />
      ))}
    </div>
  );
};

const Node: React.FC<{
  x: number;
  y: number;
  w: number;
  label: string;
  sub?: string;
  items?: string[];
  accent: string;
  delay: number;
}> = ({ x, y, w, label, sub, items, accent, delay }) => {
  const frame = useCurrentFrame();
  const e = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        padding: "22px 26px",
        borderRadius: 18,
        background: `linear-gradient(160deg, rgba(42,50,58,0.96) 0%, rgba(26,30,35,0.94) 100%)`,
        border: `1px solid ${accent}66`,
        boxShadow: glow(accent, 0.9),
        opacity: e,
        translate: `0px ${(1 - e) * 16}px`,
      }}
    >
      <div
        style={{
          fontFamily: F.bold,
          fontSize: 30,
          lineHeight: 1.2,
          color: accent,
        }}
      >
        {label}
      </div>
      {sub ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 21,
            lineHeight: 1.3,
            color: C.gray,
            marginTop: 6,
          }}
        >
          {sub}
        </div>
      ) : null}
      {items?.length ? (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            marginTop: 14,
          }}
        >
          {items.map((item) => (
            <span
              key={item}
              style={{
                fontFamily: F.mono,
                fontSize: 17,
                letterSpacing: 1,
                padding: "5px 11px",
                borderRadius: 999,
                color: accent,
                background: `${accent}14`,
                border: `1px solid ${accent}44`,
                whiteSpace: "nowrap",
              }}
            >
              {item}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
};
