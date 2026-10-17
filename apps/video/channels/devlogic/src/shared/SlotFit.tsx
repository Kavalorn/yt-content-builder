import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * One payload lowered into one fixed-size slot — a model's weights over a
 * card's VRAM — and whether it goes in.
 *
 * `MemoryStack` is the budget view: several segments stacked along a track
 * against a ceiling, which is what a deployment looks like once you are
 * already adding things up. This is the moment before that, the question a
 * "does it fit on my card" film opens with: a single solid block hovering
 * over a hole of a different width. Both widths are to scale, the block is
 * left-aligned with the slot so any overhang sits past a dashed ceiling on
 * the right, and the overhang is painted in `C.danger` while it hovers — the
 * viewer sees it will not fit before it is dropped.
 *
 * `to` + `shrinkAt` resize the same block in place (a quantised build of the
 * same model), so "same model, half the size" is one object changing width
 * rather than two objects being compared. A block that fits drops into the
 * slot on `dropAt` and leaves the remaining width hatched as headroom; one
 * that does not lands on the rim and stays there.
 */
export const SlotFit: React.FC<{
  /** Slot size — the card's VRAM. */
  capacity: number;
  /** Payload size at the start. Same unit as `capacity`. */
  from: number;
  /** Payload size after `shrinkAt`. */
  to?: number;
  shrinkAt?: number;
  /** Frame the block is lowered. Omit to keep it hovering. */
  dropAt?: number;
  unit?: string;
  /** Mono caption inside the block — "generator weights · BF16". */
  label?: string;
  /** Caption under the slot — "8 GB card". */
  slotLabel?: string;
  /** Pill hung on the slot's right edge — "as little as". */
  floorLabel?: string;
  floorAt?: number;
  /** Caption for the empty width once a block is inside. */
  headroomLabel?: string;
  width?: number;
  blockHeight?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  capacity,
  from,
  to,
  shrinkAt = 0,
  dropAt,
  unit = "GB",
  label,
  slotLabel,
  floorLabel,
  floorAt = 0,
  headroomLabel = "headroom",
  width = 1300,
  blockHeight = 150,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const span = Math.max(from, to ?? 0, capacity) * 1.06;
  const px = (v: number) => (v / span) * width;

  const enter = interpolate(frame, [delay, delay + 18], [0, 1], { ...clamp, easing: EASE });
  const shrink =
    to === undefined ? 0 : interpolate(frame, [shrinkAt, shrinkAt + 22], [0, 1], { ...clamp, easing: EASE_IO });
  const size = to === undefined ? from : from + (to - from) * shrink;
  const fits = size <= capacity + 1e-6;

  const drop =
    dropAt === undefined ? 0 : interpolate(frame, [dropAt, dropAt + 16], [0, 1], { ...clamp, easing: EASE_IO });
  // Hovering: a slow bob above the slot. Dropped: inside if it fits, on the
  // rim if it does not — the block never passes through the slot walls.
  const hover = blockHeight + 70 + Math.sin(frame / 14) * 6 * (1 - drop);
  const rest = fits ? 0 : blockHeight + 12;
  const y = hover + (rest - hover) * drop;

  const slotW = px(capacity);
  const blockW = px(size);
  const over = Math.max(0, blockW - slotW);
  // The block sits 6 px off the slot walls; an overhang starts at the wall.
  const inside = over > 0 ? slotW - 6 : blockW - 12;
  const settled = fits && drop >= 1;
  const headroom = Math.max(0, capacity - size);
  const floorIn = floorLabel
    ? interpolate(frame, [floorAt, floorAt + 14], [0, 1], { ...clamp, easing: EASE })
    : 0;

  const fieldH = blockHeight * 2 + 120;
  const slotTop = fieldH - blockHeight - 18;
  const shown = Math.round(size * 10) / 10;

  return (
    <div
      style={{
        position: "relative",
        width,
        height: fieldH + 70,
        opacity: enter,
        translate: `0px ${(1 - enter) * 20}px`,
        ...style,
      }}
    >
      {/* the slot */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: slotTop,
          width: slotW,
          height: blockHeight + 18,
          borderLeft: `3px solid ${C.teal}`,
          borderRight: `3px solid ${C.teal}`,
          borderBottom: `3px solid ${C.teal}`,
          borderRadius: "0 0 14px 14px",
          background: `${C.panel}88`,
          boxSizing: "border-box",
        }}
      />
      {/* headroom, once the block is in */}
      {settled && headroom > 0.05 ? (
        <div
          style={{
            position: "absolute",
            left: blockW + 2,
            top: slotTop + 6,
            width: slotW - blockW - 8,
            height: blockHeight,
            borderRadius: 10,
            backgroundImage: `repeating-linear-gradient(135deg, ${C.teal}44 0 8px, transparent 8px 18px)`,
            border: `1px dashed ${C.teal}`,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            opacity: interpolate(frame, [(dropAt ?? 0) + 14, (dropAt ?? 0) + 28], [0, 1], clamp),
          }}
        >
          <span style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>
            {Math.round(headroom * 10) / 10} {unit}
          </span>
          <span style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 2 }}>
            {headroomLabel}
          </span>
        </div>
      ) : null}
      {/* ceiling: the slot's right wall carried upward */}
      <div
        style={{
          position: "absolute",
          left: slotW - 1,
          top: 0,
          height: slotTop,
          borderLeft: `2px dashed ${over > 0 ? C.danger : C.teal}`,
          opacity: 0.8,
        }}
      />
      {floorLabel ? (
        <div
          style={{
            position: "absolute",
            left: slotW + 16,
            top: slotTop + blockHeight / 2 - 22,
            padding: "8px 18px",
            borderRadius: 999,
            border: `1px solid ${C.qwen}`,
            background: `${C.qwen}1c`,
            fontFamily: F.mono,
            fontSize: 22,
            color: C.qwen,
            whiteSpace: "nowrap",
            opacity: floorIn,
            translate: `${(1 - floorIn) * 16}px 0px`,
          }}
        >
          {floorLabel}
        </div>
      ) : null}

      {/* the block */}
      <div
        style={{
          position: "absolute",
          left: 6,
          top: slotTop + 6 - y,
          height: blockHeight,
          display: "flex",
        }}
      >
        <div
          style={{
            width: Math.max(0, inside),
            height: "100%",
            borderRadius: over > 0 ? "10px 0 0 10px" : 10,
            background: `linear-gradient(180deg, ${accent}55, ${accent}22)`,
            border: `2px solid ${accent}`,
            boxShadow: glow(accent, settled ? 1 : 0.5),
            boxSizing: "border-box",
          }}
        />
        {over > 0 ? (
          <div
            style={{
              width: over,
              height: "100%",
              borderRadius: "0 10px 10px 0",
              backgroundImage: `repeating-linear-gradient(135deg, ${C.danger}cc 0 10px, ${C.danger}55 10px 20px)`,
              border: `2px solid ${C.danger}`,
              borderLeft: "none",
              boxShadow: glow(C.danger, 0.7),
              boxSizing: "border-box",
            }}
          />
        ) : null}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            paddingLeft: 34,
            gap: 6,
          }}
        >
          <span style={{ fontFamily: F.bold, fontSize: 64, color: C.white, lineHeight: 1 }}>
            {shown} {unit}
          </span>
          {label ? (
            <span style={{ fontFamily: F.mono, fontSize: 20, color: C.gray, letterSpacing: 1 }}>{label}</span>
          ) : null}
        </div>
      </div>

      {/* overhang readout */}
      {over > 0 ? (
        <div
          style={{
            position: "absolute",
            left: slotW + 18,
            top: slotTop - y - 50,
            fontFamily: F.mono,
            fontSize: 24,
            color: C.danger,
            whiteSpace: "nowrap",
          }}
        >
          +{Math.round((size - capacity) * 10) / 10} {unit} over
        </div>
      ) : null}

      {slotLabel ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            width: slotW,
            top: fieldH + 14,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 24,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          {slotLabel}
        </div>
      ) : null}
    </div>
  );
};
