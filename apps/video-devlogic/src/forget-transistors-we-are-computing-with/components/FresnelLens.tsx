import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F } from "../../shared/theme";

/**
 * A plano-convex lens with parallel rays entering it and one focus leaving it,
 * where the glass profile can collapse from a thick curved bulge into the flat
 * stepped surface of a Fresnel lens without the rays moving.
 *
 * Act 5 makes one claim and it is a claim about a *shape*: the same bending
 * survives when you throw away all the glass that was only holding the curve up,
 * and what is left is flat enough to etch into a die. Nothing in `src/shared/`
 * draws a physical object whose outline is the argument — `LayerStack` draws
 * slabs in a stack but their thickness is a label, not a function, and
 * `FunctionPlot` draws a curve on axes rather than a body light passes through.
 * Here the profile is computed per sample and the sawtooth is what a real
 * Fresnel lens is, so "the curve, minus the bulk" is visible rather than
 * captioned.
 *
 * The rays are drawn as one polyline each — in, through, out to the focus — so
 * the focal point stays put across the collapse. That is the whole point: the
 * optics did not change, only the amount of material.
 */
export const FresnelLens: React.FC<{
  /** `bulk` is the thick curved lens, `fresnel` the flat stepped one. */
  mode?: "bulk" | "fresnel";
  /** Frame the bulk profile collapses into the flat one. Overrides `mode`. */
  collapseAt?: number;
  collapseDuration?: number;
  rays?: number;
  inLabel?: string;
  /** Caption under the glass itself. */
  label?: string;
  /** Caption at the focal point — what the converged light is. */
  focusLabel?: string;
  note?: string;
  noteAt?: number;
  accent?: string;
  width?: number;
  height?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  mode = "bulk",
  collapseAt,
  collapseDuration = 30,
  rays = 11,
  inLabel,
  label,
  focusLabel,
  note,
  noteAt = 0,
  accent = C.neon,
  width = 1240,
  height = 440,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const cy = height / 2;
  const lensX = width * 0.46;
  const focusX = width * 0.86;
  const halfH = height * 0.34;

  /** Peak thickness of the curved profile, and the plate it never goes below. */
  const T = 110;
  const base = 16;
  /** Number of annular zones the curve is folded into. */
  const Z = 7;

  const collapsed =
    collapseAt === undefined
      ? mode === "fresnel"
        ? 1
        : 0
      : interpolate(frame, [collapseAt, collapseAt + collapseDuration], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE_IO,
        });

  /** Glass thickness at height `u` ∈ [−1, 1], blended between the two profiles. */
  const thickness = (u: number) => {
    const bulge = 1 - u * u;
    const f = Z * bulge;
    // Each zone keeps its own slope and drops back to zero at its edge — the
    // sawtooth is the lens, not a stylisation of one.
    const frac = f === 0 ? 0 : f - Math.ceil(f - 1e-9) + 1;
    return base + T * (bulge * (1 - collapsed) + (frac / Z) * collapsed);
  };

  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const lit = interpolate(frame, [delay + 10, delay + 34], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const noteIn = interpolate(frame, [noteAt, noteAt + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const samples = 160;
  const front: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const u = -1 + (2 * i) / samples;
    front.push(`${lensX - thickness(u)},${cy + u * halfH}`);
  }
  const outline = `M ${front.join(" L ")} L ${lensX},${cy + halfH} L ${lensX},${cy - halfH} Z`;

  const rayUs = Array.from({ length: rays }, (_, i) =>
    rays === 1 ? 0 : -0.92 + (1.84 * i) / (rays - 1),
  );

  return (
    <div style={{ width, position: "relative", ...style }}>
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ opacity: appear }}>
        {/* optical axis */}
        <line
          x1={0}
          y1={cy}
          x2={width}
          y2={cy}
          stroke={`${C.gray}33`}
          strokeWidth={1}
          strokeDasharray="6 10"
        />

        {rayUs.map((u, i) => {
          const y = cy + u * halfH;
          return (
            <path
              key={i}
              d={`M 0 ${y} L ${lensX} ${y} L ${focusX} ${cy}`}
              stroke={accent}
              strokeWidth={2.5}
              fill="none"
              opacity={0.28 + lit * 0.5}
              strokeDasharray="16 22"
              strokeDashoffset={-frame * 3}
              style={{ filter: `drop-shadow(0 0 6px ${accent}88)` }}
            />
          );
        })}

        {/* the glass */}
        <path
          d={outline}
          fill={`${accent}1f`}
          stroke={accent}
          strokeWidth={2.5}
          strokeLinejoin="round"
          style={{ filter: `drop-shadow(0 0 18px ${accent}55)` }}
        />

        {/* the focus */}
        <circle
          cx={focusX}
          cy={cy}
          r={9}
          fill={accent}
          opacity={lit}
          style={{ filter: `drop-shadow(0 0 22px ${accent})` }}
        />

        {inLabel ? (
          <text
            x={8}
            y={cy - halfH - 26}
            fill={C.gray}
            style={{ fontFamily: F.regular, fontSize: 24 }}
          >
            {inLabel}
          </text>
        ) : null}

        {label ? (
          <text
            x={lensX - T / 2}
            y={cy + halfH + 46}
            textAnchor="middle"
            fill={C.white}
            style={{ fontFamily: F.mono, fontSize: 25, letterSpacing: 1 }}
          >
            {label}
          </text>
        ) : null}

        {focusLabel ? (
          <text
            x={focusX}
            y={cy - 34}
            textAnchor="middle"
            fill={accent}
            opacity={lit}
            style={{ fontFamily: F.mono, fontSize: 25 }}
          >
            {focusLabel}
          </text>
        ) : null}

        {note ? (
          <text
            x={width / 2}
            y={height - 6}
            textAnchor="middle"
            fill={C.gray}
            opacity={noteIn}
            style={{ fontFamily: F.regular, fontSize: 24 }}
          >
            {note}
          </text>
        ) : null}
      </svg>
    </div>
  );
};
