import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

export type Lane = {
  label: string;
  accent?: string;
  /** 0…1 density of the block pattern drawn in the lane. */
  density?: number;
  /** Stereo position, −1 hard left … 0 centre … +1 hard right. Renders a
   * small L—R meter on the right edge of the lane. Omit for no meter. */
  pan?: number;
  /** Dim the lane — it is present but not what the scene is about. */
  muted?: boolean;
  /** Mark the whole lane as broken (bleed, artefacts, mud). */
  bad?: boolean;
  /** Pull this lane out of the stack — used when a stem is extracted. */
  soloed?: boolean;
};

export type LaneRegion = {
  /** Index of the lane the region sits in. */
  lane: number;
  /** Start and end as 0…1 fractions of the timeline. */
  from: number;
  to: number;
  label?: string;
  accent?: string;
  /** Frame the region appears. */
  at?: number;
  /** Frame the region's contents are replaced — the repaired take. `at` is
   * the selection, `regenerateAt` is the fix, and the gap between them is
   * the whole argument for inpainting. */
  regenerateAt?: number;
};

/**
 * A multitrack editor lane stack — the surface every claim in this film about
 * *control* is really a claim about.
 *
 * `FlowChain` and `BarCompare` both flatten the thing that matters here:
 * a track is several simultaneous layers on one shared clock, and the
 * interesting events ("regenerate two seconds of the vocal only", "pull the
 * vocal out as a stem", "the snare is bleeding into the vocal track") are all
 * statements about one rectangle inside that grid. Nothing else in the
 * registry can address a lane *and* a time range at once.
 *
 * Deliberately no playhead sweeping across by default — a moving playhead
 * would read as "listen to this", and none of these scenes are about
 * playback. Pass `playheadAt` only when the scene really is about time
 * passing.
 */
export const TrackLanes: React.FC<{
  lanes: Lane[];
  regions?: LaneRegion[];
  /** Tick labels under the stack, e.g. ["0:00", "0:30", "1:00"]. */
  ruler?: string[];
  width?: number;
  laneHeight?: number;
  delay?: number;
  stagger?: number;
  /** Frame at which a playhead starts crossing, and how long it takes. */
  playheadAt?: number;
  playheadDuration?: number;
  title?: string;
  style?: React.CSSProperties;
}> = ({
  lanes,
  regions = [],
  ruler,
  width = 980,
  laneHeight = 74,
  delay = 0,
  stagger = 8,
  playheadAt,
  playheadDuration = 60,
  title,
  style,
}) => {
  const frame = useCurrentFrame();

  return (
    <div
      style={{ width, display: "flex", flexDirection: "column", gap: 10, ...style }}
    >
      {title ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 18,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
            opacity: interpolate(frame, [delay, delay + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {title}
        </div>
      ) : null}

      <div style={{ position: "relative" }}>
        {lanes.map((lane, i) => {
          const d = delay + i * stagger;
          const e = interpolate(frame, [d, d + 16], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const accent = lane.bad
            ? C.danger
            : (lane.accent ?? C.neon);
          const dim = lane.muted ? 0.32 : 1;

          return (
            <div
              key={lane.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 16,
                height: laneHeight,
                opacity: e * dim,
                translate: `${(1 - e) * -18}px ${lane.soloed ? -6 : 0}px`,
              }}
            >
              <div
                style={{
                  width: 150,
                  textAlign: "right",
                  fontFamily: F.mono,
                  fontSize: 17,
                  letterSpacing: 1,
                  textTransform: "uppercase",
                  color: lane.soloed ? accent : C.gray,
                  flexShrink: 0,
                }}
              >
                {lane.label}
              </div>

              <div
                style={{
                  flex: 1,
                  height: laneHeight - 18,
                  borderRadius: 8,
                  background: lane.soloed ? `${accent}18` : `${C.panel}77`,
                  border: `1px solid ${accent}${lane.soloed ? "77" : "22"}`,
                  boxShadow: lane.soloed ? glow(accent, 0.8) : undefined,
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <LaneBlocks
                  accent={accent}
                  density={lane.density ?? 0.6}
                  seed={i * 37 + lane.label.length}
                  height={laneHeight - 18}
                  reveal={e}
                />
              </div>

              {lane.pan !== undefined ? (
                <PanMeter value={lane.pan} accent={accent} opacity={e} />
              ) : null}
            </div>
          );
        })}

        {/* Regions sit above the lanes so a selection reads as an overlay on
            the grid, which is exactly what it is in a real editor. */}
        {regions.map((r, i) => {
          const at = r.at ?? delay + 20;
          const e = interpolate(frame, [at, at + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          if (e === 0) return null;
          const accent = r.accent ?? C.neon;
          const fixed =
            r.regenerateAt !== undefined && frame >= r.regenerateAt;
          const laneTop = r.lane * laneHeight + 9 + (title ? 0 : 0);
          const trackLeft = 166;
          const trackWidth = width - 166 - (lanes.some((l) => l.pan !== undefined) ? 92 : 0);

          return (
            <div
              key={`${r.lane}-${r.from}-${i}`}
              style={{
                position: "absolute",
                top: laneTop,
                left: trackLeft + r.from * trackWidth,
                width: (r.to - r.from) * trackWidth,
                height: laneHeight - 18,
                borderRadius: 6,
                border: `2px solid ${fixed ? C.neon : accent}`,
                background: `${fixed ? C.neon : accent}${fixed ? "33" : "22"}`,
                boxShadow: glow(fixed ? C.neon : accent, 1.1),
                opacity: e,
              }}
            >
              {r.label ? (
                <div
                  style={{
                    position: "absolute",
                    top: -30,
                    left: 0,
                    whiteSpace: "nowrap",
                    fontFamily: F.mono,
                    fontSize: 16,
                    letterSpacing: 1,
                    color: fixed ? C.neon : accent,
                  }}
                >
                  {fixed ? "regenerated" : r.label}
                </div>
              ) : null}
            </div>
          );
        })}

        {playheadAt !== undefined ? (
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left:
                166 +
                interpolate(
                  frame,
                  [playheadAt, playheadAt + playheadDuration],
                  [0, width - 166 - (lanes.some((l) => l.pan !== undefined) ? 92 : 0)],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                ),
              width: 2,
              background: C.white,
              boxShadow: glow(C.white, 0.6),
              opacity: frame >= playheadAt ? 0.8 : 0,
            }}
          />
        ) : null}
      </div>

      {ruler ? (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginLeft: 166,
            marginRight: lanes.some((l) => l.pan !== undefined) ? 92 : 0,
            fontFamily: F.mono,
            fontSize: 15,
            color: `${C.gray}aa`,
            opacity: interpolate(frame, [delay + 10, delay + 22], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          {ruler.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
};

/** Deterministic block pattern — the same lane always draws the same shape,
 * so a cut back to it later reads as the same track. */
const LaneBlocks: React.FC<{
  accent: string;
  density: number;
  seed: number;
  height: number;
  reveal: number;
}> = ({ accent, density, seed, height, reveal }) => {
  const bars = 64;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 3,
        height: "100%",
        padding: "0 8px",
      }}
    >
      {new Array(bars).fill(0).map((_, i) => {
        const n = Math.abs(Math.sin((i + 1) * 12.9898 + seed) * 43758.5453) % 1;
        const h = (0.22 + n * 0.78) * density * (height - 14);
        return (
          <div
            key={i}
            style={{
              flex: 1,
              height: h,
              borderRadius: 2,
              background: accent,
              opacity: (i / bars < reveal ? 1 : 0) * 0.55,
            }}
          />
        );
      })}
    </div>
  );
};

const PanMeter: React.FC<{
  value: number;
  accent: string;
  opacity: number;
}> = ({ value, accent, opacity }) => (
  <div
    style={{
      width: 76,
      flexShrink: 0,
      opacity,
      display: "flex",
      flexDirection: "column",
      gap: 4,
    }}
  >
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        fontFamily: F.mono,
        fontSize: 12,
        color: `${C.gray}99`,
      }}
    >
      <span>L</span>
      <span>R</span>
    </div>
    <div
      style={{
        height: 6,
        borderRadius: 3,
        background: `${C.panel}`,
        position: "relative",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -3,
          left: `calc(${((value + 1) / 2) * 100}% - 6px)`,
          width: 12,
          height: 12,
          borderRadius: 6,
          background: accent,
          boxShadow: glow(accent, 0.6),
        }}
      />
    </div>
  </div>
);
