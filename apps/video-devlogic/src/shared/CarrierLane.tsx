import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, EASE, F, glow, mixHex } from "./theme";

/** Deterministic 0…1 from an index — Remotion renders every frame twice, so
 * nothing on screen may come from `Math.random()`. */
const hash = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A transport channel drawn as the medium it actually is: a lane, what is
 * moving through it, and what that costs.
 *
 * `FlowChain` and `MemoryWall` both draw connections, but their arrows are
 * plumbing — they say a signal goes from here to there and nothing about the
 * journey. Every "why this interconnect is the ceiling" argument is a claim
 * about the journey itself: that a carrier with mass and charge hits the atoms
 * of the wire it is travelling through, and that each of those collisions
 * leaves heat behind. That is unreadable as an arrow. Here the obstacles are
 * drawn, the carriers visibly scatter off them, and `heat` warms the lane from
 * its own accent toward `C.danger` — so "the wire is the problem" is a picture
 * rather than a caption.
 *
 * `mode="photon"` is the same lane with a continuous beam in it and no
 * scattering: the comparison lands because it is the identical diagram with
 * the collisions removed, not a second diagram the viewer has to learn.
 */
export const CarrierLane: React.FC<{
  /** `electron` scatters discrete carriers off the lattice; `photon` runs a
   * continuous beam through the same lane. */
  mode?: "electron" | "photon";
  /** Name printed above the lane — "copper trace", "waveguide". */
  label?: string;
  sub?: string;
  /** Fixed obstacles inside the lane: the atoms a carrier bumps into. */
  lattice?: boolean;
  /** 0…1 target heat. Tints the lane and, above zero, prints a heat meter. */
  heat?: number;
  heatAt?: number;
  heatDuration?: number;
  heatLabel?: string;
  carriers?: number;
  /** Lane crossings per second. */
  speed?: number;
  accent?: string;
  width?: number;
  height?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  mode = "electron",
  label,
  sub,
  lattice = mode === "electron",
  heat = 0,
  heatAt = 0,
  heatDuration = 40,
  heatLabel,
  carriers = 14,
  speed = 0.42,
  accent = mode === "photon" ? C.neon : C.qwen,
  width = 1180,
  height = 116,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Two lanes of the same size sit on screen together in half the scenes here,
  // and a shared gradient id would silently give the second one the first
  // one's heat.
  const gradId = `lane-${React.useId()}`;

  const appear = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const hot =
    heat <= 0
      ? 0
      : heat *
        interpolate(frame, [heatAt, heatAt + heatDuration], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });

  const tone = mixHex(accent, C.danger, hot);
  const cy = height / 2;
  const t = frame / fps;

  // Two staggered rows of lattice sites: enough that a carrier cannot cross
  // without meeting one, few enough that they stay separate atoms at 1920.
  const atomCols = lattice ? Math.max(4, Math.round(width / 62)) : 0;
  const atoms = Array.from({ length: atomCols * 2 }, (_, j) => {
    const col = j % atomCols;
    const row = Math.floor(j / atomCols);
    return {
      x: ((col + 0.5) / atomCols) * width + (row ? 18 : -18),
      y: cy + (row ? 1 : -1) * height * 0.21,
      j,
    };
  });

  return (
    <div style={{ width, opacity: appear, ...style }}>
      {label ? (
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 16,
            marginBottom: 10,
          }}
        >
          <span
            style={{
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 2,
              color: tone,
            }}
          >
            {label}
          </span>
          {sub ? (
            <span style={{ fontFamily: F.regular, fontSize: 21, color: C.gray }}>
              {sub}
            </span>
          ) : null}
        </div>
      ) : null}

      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{ display: "block", filter: `drop-shadow(0 0 ${18 * (0.3 + hot)}px ${tone}44)` }}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={`${tone}22`} />
            <stop offset="50%" stopColor={`${tone}${hot > 0.5 ? "3a" : "18"}`} />
            <stop offset="100%" stopColor={`${tone}22`} />
          </linearGradient>
        </defs>

        <rect
          x={1}
          y={1}
          width={width - 2}
          height={height - 2}
          rx={14}
          fill={`url(#${gradId})`}
          stroke={`${tone}${hot > 0.4 ? "cc" : "77"}`}
          strokeWidth={1.5}
        />

        {atoms.map((a) => {
          // Sharp, staggered flashes: a collision is an event, not a glow.
          const s = Math.max(0, Math.sin(t * 5.2 + hash(a.j) * 6.283));
          const flash = s ** 8 * (0.2 + 0.8 * hot);
          return (
            <g key={a.j}>
              <circle cx={a.x} cy={a.y} r={6} fill={`${C.gray}${hot > 0.5 ? "66" : "44"}`} />
              <circle cx={a.x} cy={a.y} r={13} fill={C.danger} opacity={flash * 0.55} />
            </g>
          );
        })}

        {mode === "electron" ? (
          Array.from({ length: carriers }, (_, i) => {
            const p = (t * speed + hash(i)) % 1;
            const x = p * width;
            // Scatter amplitude rises with the lattice: more collisions, less
            // of a straight line, which is the whole meaning of resistance.
            const amp = height * (lattice ? 0.2 : 0.05);
            const y = cy + Math.sin(x / 30 + hash(i + 41) * 6.283) * amp;
            const edge = Math.min(1, x / 26, (width - x) / 26);
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={5}
                fill={tone}
                opacity={Math.max(0, edge)}
                style={{ filter: `drop-shadow(0 0 7px ${tone})` }}
              />
            );
          })
        ) : (
          <>
            {Array.from({ length: 6 }, (_, k) => {
              const p = ((t * speed * 1.7 + k / 6) % 1) * (width + 220) - 110;
              return (
                <rect
                  key={k}
                  x={p}
                  y={cy - 9}
                  width={110}
                  height={18}
                  rx={9}
                  fill={accent}
                  opacity={0.22}
                />
              );
            })}
            <rect
              x={0}
              y={cy - 4}
              width={width}
              height={8}
              rx={4}
              fill={accent}
              style={{ filter: `drop-shadow(0 0 12px ${accent})` }}
            />
          </>
        )}
      </svg>

      {heat > 0 ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            marginTop: 12,
          }}
        >
          <div
            style={{
              position: "relative",
              width: 240,
              height: 8,
              borderRadius: 4,
              background: `${C.panel}`,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                width: `${hot * 100}%`,
                background: mixHex(accent, C.danger, 0.85),
                boxShadow: glow(C.danger, hot),
              }}
            />
          </div>
          <span style={{ fontFamily: F.regular, fontSize: 21, color: C.gray }}>
            {heatLabel ?? "heat"}
          </span>
        </div>
      ) : null}
    </div>
  );
};
