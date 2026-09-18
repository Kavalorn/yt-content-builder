import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "../../shared/theme";

/**
 * The self-improvement loop: the thing being improved is the thing doing the
 * improving.
 *
 * `FlowChain` runs left to right and therefore always ends somewhere, which is
 * the one thing this diagram must not say. The ring has no last node. Dashes
 * travel around it continuously — rotation, not zoom, so rule 5 is safe — and
 * the same ring comes back small in act 2's outside-world scene and again in
 * act 7, where the argument for more access is itself the loop.
 */
export const LoopRing: React.FC<{
  labels: [string, string];
  size?: number;
  accent?: string;
  delay?: number;
  /** Dash travel, in dash-units per frame. */
  speed?: number;
  /** Caption in the middle of the ring. */
  center?: string;
  style?: React.CSSProperties;
}> = ({
  labels,
  size = 420,
  accent = C.qwen,
  delay = 0,
  speed = 1.6,
  center,
  style,
}) => {
  const frame = useCurrentFrame();
  const r = size / 2 - 26;
  const c = size / 2;

  const draw = interpolate(frame, [delay, delay + 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return (
    <div
      style={{ position: "relative", width: size, height: size, ...style }}
    >
      <svg width={size} height={size} style={{ position: "absolute", inset: 0 }}>
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke={`${accent}22`}
          strokeWidth={10}
        />
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke={accent}
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray="18 22"
          strokeDashoffset={-frame * speed}
          opacity={draw}
          style={{ filter: `drop-shadow(0 0 10px ${accent}88)` }}
          transform={`rotate(-90 ${c} ${c})`}
        />
        {/* arrowheads on the sides — the ring has a direction, and the top
            and bottom of the circle belong to the two labels */}
        {[90, 270].map((deg) => (
          <polygon
            key={deg}
            points={`${c - 11},${c - r - 11} ${c + 11},${c - r} ${c - 11},${c - r + 11}`}
            fill={accent}
            opacity={draw}
            transform={`rotate(${deg} ${c} ${c})`}
          />
        ))}
      </svg>

      {center ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            padding: 60,
            fontFamily: F.bold,
            fontSize: size * 0.1,
            lineHeight: 1.15,
            color: C.white,
            opacity: draw,
          }}
        >
          {center}
        </div>
      ) : null}

      {labels.map((label, i) =>
        label === "" ? null : (
        <div
          key={label}
          style={{
            position: "absolute",
            left: "50%",
            top: i === 0 ? 0 : "100%",
            translate: "-50% -50%",
            padding: `${size * 0.026}px ${size * 0.05}px`,
            borderRadius: 999,
            background: C.bg,
            border: `1px solid ${accent}88`,
            fontFamily: F.regular,
            fontSize: size * 0.062,
            letterSpacing: 1.5,
            color: accent,
            whiteSpace: "nowrap",
            opacity: draw,
          }}
        >
            {label}
          </div>
        ),
      )}
    </div>
  );
};
