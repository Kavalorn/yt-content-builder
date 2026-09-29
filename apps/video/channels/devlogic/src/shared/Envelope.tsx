import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

/**
 * A track's loudness envelope drawn across its whole runtime — the mirrored
 * "blob" shape you see in a DAW, not a per-cycle waveform.
 *
 * `Waveform` cannot make this claim. It draws bars around a constant
 * amplitude, so it says "audio is playing"; the argument this film has to make
 * is about the *shape of the amplitude over four minutes* — whether a track
 * can start at a whisper and end at a climax, or whether a limiter has pushed
 * every moment to the same height. That difference only exists at envelope
 * scale.
 *
 * `ceiling` draws the brick wall the limiter is pinning against; `crest`
 * prints the peak-to-average gap in dB as a label. There is no measurement
 * behind either number, so both are opt-in and both are drawn as schematic:
 * pass `note` and it says so on screen.
 */
export const Envelope: React.FC<{
  /** 0…1 loudness samples across the track, left to right. */
  points: number[];
  accent?: string;
  /** Draw a limiter ceiling at this 0…1 height. */
  ceiling?: number;
  ceilingLabel?: string;
  /** Caption under the track. */
  label?: string;
  /** Small right-aligned tag — e.g. "dynamic range: intact". */
  tag?: string;
  /** Honesty note printed under the axis, e.g. "schematic". */
  note?: string;
  width?: number;
  height?: number;
  delay?: number;
  /** Frames the sweep takes to draw the whole envelope. */
  drawDuration?: number;
  style?: React.CSSProperties;
}> = ({
  points,
  accent = C.neon,
  ceiling,
  ceilingLabel,
  label,
  tag,
  note,
  width = 860,
  height = 220,
  delay = 0,
  drawDuration = 34,
  style,
}) => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [delay, delay + drawDuration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const mid = height / 2;
  const x = (i: number) => (i / (points.length - 1)) * width;
  const y = (v: number, sign: number) => mid - sign * v * (mid - 10);

  // One closed polygon: top edge left-to-right, bottom edge back again.
  const top = points.map((v, i) => `${x(i)},${y(v, 1)}`).join(" ");
  const bottom = points
    .map((v, i) => `${x(i)},${y(v, -1)}`)
    .reverse()
    .join(" ");

  return (
    <div style={{ width, ...style }}>
      {label || tag ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            marginBottom: 10,
            opacity: interpolate(frame, [delay, delay + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 26,
              letterSpacing: 2,
              color: C.white,
            }}
          >
            {label}
          </span>
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 18,
              letterSpacing: 1.5,
              textTransform: "uppercase",
              color: accent,
            }}
          >
            {tag}
          </span>
        </div>
      ) : null}

      <svg width={width} height={height} style={{ display: "block" }}>
        <defs>
          <linearGradient id={`env-${accent.slice(1)}`} x1="0" x2="1">
            <stop offset="0%" stopColor={accent} stopOpacity={0.35} />
            <stop offset="100%" stopColor={accent} stopOpacity={0.9} />
          </linearGradient>
          <clipPath id={`env-clip-${accent.slice(1)}-${points.length}`}>
            <rect x={0} y={0} width={width * draw} height={height} />
          </clipPath>
        </defs>

        <rect
          x={0}
          y={0}
          width={width}
          height={height}
          rx={10}
          fill={`${C.panel}55`}
        />
        <line
          x1={0}
          y1={mid}
          x2={width}
          y2={mid}
          stroke={`${C.gray}33`}
          strokeWidth={1}
        />

        <g clipPath={`url(#env-clip-${accent.slice(1)}-${points.length})`}>
          <polygon
            points={`${top} ${bottom}`}
            fill={`url(#env-${accent.slice(1)})`}
          />
        </g>

        {ceiling !== undefined ? (
          <>
            {[1, -1].map((sign) => (
              <line
                key={sign}
                x1={0}
                y1={y(ceiling, sign)}
                x2={width}
                y2={y(ceiling, sign)}
                stroke={C.danger}
                strokeWidth={2}
                strokeDasharray="7 6"
                opacity={interpolate(frame, [delay + 18, delay + 30], [0, 0.9], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })}
              />
            ))}
            {ceilingLabel ? (
              <text
                x={width - 8}
                y={y(ceiling, 1) - 10}
                textAnchor="end"
                fill={C.danger}
                fontFamily={F.mono}
                fontSize={17}
                opacity={interpolate(frame, [delay + 24, delay + 34], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                })}
              >
                {ceilingLabel}
              </text>
            ) : null}
          </>
        ) : null}
      </svg>

      {note ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 15,
            letterSpacing: 1.5,
            color: `${C.gray}cc`,
            marginTop: 8,
            opacity: interpolate(frame, [delay + 26, delay + 38], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};

/** Ready-made envelope shapes so scenes stay declarative. */
export const ENV = {
  /** Whisper → build → deafening climax → tail. Dynamics intact. */
  dynamic: [
    0.06, 0.09, 0.08, 0.14, 0.12, 0.2, 0.26, 0.22, 0.34, 0.42, 0.38, 0.52, 0.6,
    0.55, 0.7, 0.86, 0.95, 0.88, 0.72, 0.45, 0.24, 0.1,
  ],
  /** The same performance after an aggressive master limiter: quietest part
   * nearly as loud as the climax. */
  squashed: [
    0.7, 0.76, 0.74, 0.79, 0.77, 0.8, 0.82, 0.79, 0.83, 0.84, 0.82, 0.85, 0.86,
    0.84, 0.87, 0.88, 0.89, 0.88, 0.86, 0.83, 0.78, 0.6,
  ],
  /** A generic pop arrangement: verse, chorus, verse, bigger chorus. */
  song: [
    0.1, 0.35, 0.38, 0.36, 0.66, 0.72, 0.68, 0.7, 0.4, 0.42, 0.44, 0.4, 0.75,
    0.8, 0.78, 0.82, 0.6, 0.64, 0.85, 0.8, 0.4, 0.12,
  ],
} as const;
