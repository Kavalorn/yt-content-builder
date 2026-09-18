import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F } from "./theme";

const Person: React.FC<{ color: string; size?: number }> = ({ color, size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.7}>
    <circle cx="12" cy="7" r="3.6" />
    <path d="M4.5 21c0-4.2 3.4-7 7.5-7s7.5 2.8 7.5 7" strokeLinecap="round" />
  </svg>
);

/**
 * More claimants than there are machines, and the machines idle anyway.
 *
 * Every other counting visual in the registry answers one question at a time:
 * `TileField` gives a proportion of one population, `ExpertGrid` gives how much
 * of one thing is resident, `BarCompare` ranks separate quantities on a shared
 * axis. Resource contention is two populations at once — who wants it and how
 * much of it exists — and the argument only lands when both counts are on
 * screen together and the viewer can see that one row is longer than the other
 * *and* that part of the shorter row is dark. Split across two charts, the
 * scandal disappears: eleven is not a large number, four is not a small one,
 * the gap between them is the whole story.
 *
 * `busy` below `capacity` is what draws the idle slots. Nothing animates along
 * the connectors — a travelling dot would be a claim about a job starting, and
 * the point is that nothing is starting.
 */
export const Contention: React.FC<{
  demand: number;
  capacity: number;
  /** Slots actually running work. The remainder is drawn dark as idle. */
  busy?: number;
  demandLabel?: string;
  capacityLabel?: string;
  queueLabel?: string;
  idleLabel?: string;
  delay?: number;
  /** Frame the unserved claimants take the queue colour. */
  queueAt?: number;
  /** Frame the idle slots go dark. */
  idleAt?: number;
  accent?: string;
  queueColor?: string;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}> = ({
  demand,
  capacity,
  busy = capacity,
  demandLabel,
  capacityLabel,
  queueLabel,
  idleLabel,
  delay = 0,
  queueAt,
  idleAt,
  accent = C.neon,
  queueColor = C.qwen,
  width = 1300,
  height = 430,
  style,
}) => {
  const frame = useCurrentFrame();
  const pad = 60;
  const glyphY = 64;
  const slotH = 108;
  const slotY = height - slotH - 46;

  const enter = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const queued = interpolate(
    frame,
    [queueAt ?? delay + 20, (queueAt ?? delay + 20) + 14],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
  );
  const idled = interpolate(
    frame,
    [idleAt ?? delay + 40, (idleAt ?? delay + 40) + 14],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
  );

  const span = width - pad * 2;
  const demandX = (i: number) => pad + ((i + 0.5) * span) / demand;

  const gap = 26;
  const slotW = Math.min(210, (span - gap * (capacity - 1)) / capacity);
  const slotsTotal = capacity * slotW + gap * (capacity - 1);
  const slotStart = (width - slotsTotal) / 2;
  const slotX = (i: number) => slotStart + i * (slotW + gap);

  return (
    <div style={{ width, height, position: "relative", opacity: enter, ...style }}>
      {/* who wants the hardware */}
      {Array.from({ length: demand }, (_, i) => {
        const served = i < busy;
        const color = served ? accent : queueColor;
        return (
          <div
            key={`d${i}`}
            style={{
              position: "absolute",
              left: demandX(i) - 17,
              top: glyphY,
              opacity: served ? 1 : 0.35 + queued * 0.65,
            }}
          >
            <Person color={served ? color : queueColor} />
          </div>
        );
      })}

      {demandLabel ? (
        <div
          style={{
            position: "absolute",
            left: pad,
            top: 14,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            color: C.gray,
          }}
        >
          {demandLabel}
        </div>
      ) : null}

      {queueLabel ? (
        <div
          style={{
            position: "absolute",
            left: demandX(busy) - 17,
            top: glyphY + 46,
            fontFamily: F.mono,
            fontSize: 21,
            letterSpacing: 3,
            color: queueColor,
            opacity: queued,
          }}
        >
          {queueLabel}
        </div>
      ) : null}

      {/* who is actually holding one */}
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}
      >
        {Array.from({ length: Math.min(busy, capacity) }, (_, i) => {
          const x1 = demandX(i);
          const x2 = slotX(i) + slotW / 2;
          const y1 = glyphY + 38;
          const y2 = slotY;
          return (
            <path
              key={`c${i}`}
              d={`M ${x1} ${y1} C ${x1} ${(y1 + y2) / 2}, ${x2} ${(y1 + y2) / 2}, ${x2} ${y2}`}
              stroke={`${accent}66`}
              strokeWidth={1.6}
              fill="none"
            />
          );
        })}
      </svg>

      {/* the machines themselves */}
      {Array.from({ length: capacity }, (_, i) => {
        const live = i < busy;
        const color = live ? accent : C.gray;
        const dark = live ? 0 : idled;
        return (
          <div
            key={`s${i}`}
            style={{
              position: "absolute",
              left: slotX(i),
              top: slotY,
              width: slotW,
              height: slotH,
              borderRadius: 16,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              border: `1px solid ${color}${live ? "aa" : "44"}`,
              background: live ? `${color}18` : `${C.panel}66`,
              boxShadow: live ? `0 0 34px ${color}22` : "none",
              opacity: 1 - dark * 0.45,
            }}
          >
            <Icon name="gpu" size={38} color={color} />
            {!live && idleLabel ? (
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 18,
                  letterSpacing: 3,
                  color: C.gray,
                  opacity: idled,
                }}
              >
                {idleLabel}
              </div>
            ) : null}
          </div>
        );
      })}

      {capacityLabel ? (
        <div
          style={{
            position: "absolute",
            left: pad,
            top: slotY + slotH + 16,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            color: C.gray,
          }}
        >
          {capacityLabel}
        </div>
      ) : null}
    </div>
  );
};
