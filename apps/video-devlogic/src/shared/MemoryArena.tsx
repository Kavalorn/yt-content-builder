import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F } from "./theme";

export type ArenaRegion = {
  /** Inclusive first slot. */
  from: number;
  /** Exclusive last slot. */
  to: number;
  label?: string;
  accent?: string;
  /** `used` is real data, `reserved` is claimed-but-empty, `waste` is lost. */
  kind?: "used" | "reserved" | "waste";
  /** Frame the region appears. */
  at?: number;
};

/**
 * A block of memory as the addressable slots it actually is, with claims laid
 * over them.
 *
 * `MemoryStack` treats VRAM as one continuous quantity — right when the story
 * is "how many gigabytes", wrong when the story is *where* those gigabytes sit.
 * Fragmentation and paging are arguments about placement: a run that is
 * reserved but empty, a hole too small for the next request, pages that land
 * wherever there is room. None of that survives being averaged into a bar. Here
 * the slot is the unit, so a gap is visibly a gap, and `pageSize` gutters make
 * the difference between "one long contiguous claim" and "many small ones"
 * legible without a caption.
 */
export const MemoryArena: React.FC<{
  slots: number;
  cols?: number;
  regions: ArenaRegion[];
  /** Draws a gutter every N slots — the page boundary. */
  pageSize?: number;
  label?: string;
  note?: string;
  noteAt?: number;
  accent?: string;
  width?: number;
  cell?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  slots,
  cols = 24,
  regions,
  pageSize,
  label,
  note,
  noteAt,
  accent = C.neon,
  width = 1200,
  cell = 34,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const regionAt = (i: number) =>
    regions.find((r) => i >= r.from && i < r.to && frame >= (r.at ?? delay));

  const legend = regions.filter((r) => r.label && frame >= (r.at ?? delay));

  return (
    <div style={{ width, opacity: enter, transform: `translateY(${(1 - enter) * 16}px)`, ...style }}>
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: C.gray,
            marginBottom: 14,
          }}
        >
          {label}
        </div>
      ) : null}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${cell}px)`,
          gap: 5,
        }}
      >
        {Array.from({ length: slots }, (_, i) => {
          const r = regionAt(i);
          const kind = r?.kind ?? "used";
          const tone = r?.accent ?? accent;
          const born = r?.at ?? delay;
          const p = r
            ? interpolate(frame, [born, born + 10], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              })
            : 1;

          const gutter = pageSize && (i + 1) % pageSize === 0 && (i + 1) % cols !== 0;

          const background = !r
            ? "rgba(42, 50, 58, 0.35)"
            : kind === "used"
              ? `${tone}${Math.round(0x30 + p * 0x50).toString(16)}`
              : kind === "reserved"
                ? `${tone}14`
                : `${C.danger}1E`;

          const border = !r
            ? "rgba(160, 170, 178, 0.16)"
            : kind === "used"
              ? `${tone}CC`
              : kind === "reserved"
                ? `${tone}55`
                : `${C.danger}66`;

          return (
            <div
              key={i}
              style={{
                width: cell,
                height: cell,
                borderRadius: 5,
                background,
                border: `1px ${kind === "reserved" && r ? "dashed" : "solid"} ${border}`,
                boxShadow: r && kind === "used" ? `0 0 ${10 * p}px ${tone}55` : "none",
                marginRight: gutter ? 10 : 0,
                transform: r ? `scale(${0.7 + p * 0.3})` : "none",
              }}
            />
          );
        })}
      </div>

      {legend.length ? (
        <div style={{ display: "flex", gap: 30, marginTop: 22, flexWrap: "wrap" }}>
          {legend.map((r) => (
            <div
              key={`${r.label}-${r.from}`}
              style={{ display: "flex", alignItems: "center", gap: 10 }}
            >
              <div
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: 4,
                  background:
                    r.kind === "waste" ? `${C.danger}33` : `${r.accent ?? accent}${r.kind === "reserved" ? "18" : "77"}`,
                  border: `1px ${r.kind === "reserved" ? "dashed" : "solid"} ${
                    r.kind === "waste" ? C.danger : r.accent ?? accent
                  }`,
                }}
              />
              <span style={{ fontFamily: F.regular, fontSize: 22, color: C.gray }}>{r.label}</span>
            </div>
          ))}
        </div>
      ) : null}

      {note ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 24,
            color: C.gray,
            marginTop: 18,
            opacity: interpolate(
              frame,
              [noteAt ?? delay + 20, (noteAt ?? delay + 20) + 12],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            ),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
