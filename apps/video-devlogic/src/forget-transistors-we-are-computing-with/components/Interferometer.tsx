import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE_IO, F } from "../../shared/theme";

export type PhaseKey = {
  /** Frame this phase value is reached. Must increase across the array. */
  at: number;
  /** Phase difference between the arms, in units of π. */
  phase: number;
};

/**
 * A Mach-Zehnder interferometer: one beam split into two arms, one arm delayed,
 * the two recombined.
 *
 * Video-specific on purpose. Every other diagram in this film is about where a
 * signal goes; this one is about what happens to the wave *inside* it, so it
 * needs the two arms drawn as actual waves that slide out of step, and an
 * output whose brightness is the arithmetic result rather than a label. Nothing
 * in `src/shared/` makes a claim of that shape and nothing else in the channel
 * would ask for one.
 */
export const Interferometer: React.FC<{
  keys: PhaseKey[];
  label?: string;
  note?: string;
  noteAt?: number;
  accent?: string;
  width?: number;
  height?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  keys,
  label,
  note,
  noteAt = 0,
  accent = C.neon,
  width = 1260,
  height = 400,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const appear = interpolate(frame, [delay, delay + 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_IO,
  });

  const phase =
    keys.length > 1
      ? interpolate(
          frame,
          keys.map((k) => k.at),
          keys.map((k) => k.phase * Math.PI),
          { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE_IO },
        )
      : (keys[0]?.phase ?? 0) * Math.PI;

  // Two arms recombining: the output is the interference of the two waves.
  const intensity = Math.cos(phase / 2) ** 2;

  const cy = height / 2 - 10;
  const arm = 82;
  const xSplit = 250;
  const xArmA = 330;
  const xArmB = width - 430;
  const xComb = width - 350;
  const xShift = (xArmA + xArmB) / 2 - 60;
  const shiftW = 120;
  const meterX = width - 150;

  const travel = frame * 0.22;

  /** Sine running along one arm; the top arm picks up the shift at the box. */
  const wave = (y: number, shifted: boolean) => {
    const pts: string[] = [];
    for (let x = xArmA; x <= xArmB; x += 6) {
      const extra = shifted && x > xShift + shiftW / 2 ? phase : 0;
      const yy = y + Math.sin((x - xArmA) / 26 + travel + extra) * 13;
      pts.push(`${x === xArmA ? "M" : "L"} ${x} ${yy.toFixed(1)}`);
    }
    return pts.join(" ");
  };

  const guide = (d: string, opacity = 1, w = 5) => (
    <path d={d} stroke={`${accent}${opacity < 0.5 ? "55" : "aa"}`} strokeWidth={w} fill="none" strokeLinecap="round" />
  );

  return (
    <div style={{ width, opacity: appear, ...style }}>
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 25,
            letterSpacing: 2,
            color: accent,
            marginBottom: 8,
          }}
        >
          {label}
        </div>
      ) : null}

      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {/* input, split, arms, recombination — the waveguide itself */}
        {guide(`M 0 ${cy} L ${xSplit} ${cy}`)}
        {guide(`M ${xSplit} ${cy} C ${xSplit + 45} ${cy}, ${xArmA - 45} ${cy - arm}, ${xArmA} ${cy - arm}`)}
        {guide(`M ${xSplit} ${cy} C ${xSplit + 45} ${cy}, ${xArmA - 45} ${cy + arm}, ${xArmA} ${cy + arm}`)}
        {guide(`M ${xArmA} ${cy - arm} L ${xArmB} ${cy - arm}`)}
        {guide(`M ${xArmA} ${cy + arm} L ${xArmB} ${cy + arm}`)}
        {guide(`M ${xArmB} ${cy - arm} C ${xArmB + 45} ${cy - arm}, ${xComb - 45} ${cy}, ${xComb} ${cy}`)}
        {guide(`M ${xArmB} ${cy + arm} C ${xArmB + 45} ${cy + arm}, ${xComb - 45} ${cy}, ${xComb} ${cy}`)}

        {/* the light in the arms */}
        <path d={wave(cy - arm, true)} stroke={accent} strokeWidth={2.5} fill="none" opacity={0.95} />
        <path d={wave(cy + arm, false)} stroke={accent} strokeWidth={2.5} fill="none" opacity={0.95} />

        {/* the phase shifter sitting on one arm */}
        <rect
          x={xShift}
          y={cy - arm - 27}
          width={shiftW}
          height={54}
          rx={8}
          fill={`${C.panel}`}
          stroke={accent}
          strokeWidth={1.5}
        />
        <text
          x={xShift + shiftW / 2}
          y={cy - arm + 9}
          textAnchor="middle"
          fill={accent}
          style={{ fontFamily: F.mono, fontSize: 26 }}
        >
          φ
        </text>
        <text
          x={xShift + shiftW / 2}
          y={cy - arm - 44}
          textAnchor="middle"
          fill={C.gray}
          style={{ fontFamily: F.regular, fontSize: 21 }}
        >
          phase shifter
        </text>
        <text
          x={xShift + shiftW / 2}
          y={cy - arm + 56}
          textAnchor="middle"
          fill={C.white}
          style={{ fontFamily: F.mono, fontSize: 24 }}
        >
          {`Δφ = ${(phase / Math.PI).toFixed(2)}π`}
        </text>

        {/* the output: brightness is the answer */}
        <path
          d={`M ${xComb} ${cy} L ${meterX - 60} ${cy}`}
          stroke={accent}
          strokeWidth={7}
          strokeLinecap="round"
          opacity={0.14 + intensity * 0.86}
          style={{ filter: `drop-shadow(0 0 ${6 + intensity * 22}px ${accent})` }}
        />

        <rect
          x={meterX}
          y={cy - 110}
          width={44}
          height={220}
          rx={8}
          fill={C.panel}
          opacity={0.7}
        />
        <rect
          x={meterX}
          y={cy + 110 - intensity * 220}
          width={44}
          height={intensity * 220}
          rx={8}
          fill={accent}
          style={{ filter: `drop-shadow(0 0 12px ${accent}aa)` }}
        />
        <text
          x={meterX + 22}
          y={cy + 146}
          textAnchor="middle"
          fill={C.gray}
          style={{ fontFamily: F.regular, fontSize: 21 }}
        >
          intensity
        </text>
        <text
          x={meterX + 22}
          y={cy - 128}
          textAnchor="middle"
          fill={C.white}
          style={{ fontFamily: F.mono, fontSize: 24 }}
        >
          {intensity.toFixed(2)}
        </text>
      </svg>

      {note ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 27,
            color: C.gray,
            opacity: interpolate(frame, [noteAt, noteAt + 14], [0, 1], {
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
