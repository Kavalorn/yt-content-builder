import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F } from "./theme";

export type LogEvent = {
  /** DOM event type, e.g. `pointermove`. */
  type: string;
  /** Short payload column: coordinates, key, target. */
  detail?: string;
  /** The flag column. `undefined` leaves the cell empty. */
  trusted?: boolean;
  /** Frame the row lands. */
  at: number;
};

/** A run of identical events at a fixed rate — a burst of `pointermove`, a key pair. */
export const eventBurst = ({
  type,
  at,
  every = 4,
  count,
  trusted,
  detail,
}: {
  type: string;
  at: number;
  every?: number;
  count: number;
  trusted?: boolean;
  detail?: (i: number) => string;
}): LogEvent[] =>
  Array.from({ length: count }, (_, i) => ({
    type,
    at: at + i * every,
    trusted,
    detail: detail?.(i),
  }));

/**
 * What a page actually receives from a visitor: DOM events arriving one row
 * at a time, each with the browser's own `isTrusted` verdict in its own column.
 *
 * Rows land at their own `at` frames so they can be keyed to narration one by
 * one, and once more than `maxRows` have arrived the list scrolls smoothly
 * instead of jumping — a burst of `pointermove` reads as a stream. The flag
 * cell is the point of the component: `true` in the accent with a check,
 * `false` in the danger colour with a cross, so the verdict is a colour the
 * viewer learns once.
 *
 * Why not `Terminal`: that one types free text. This is a table whose third
 * column is a judgement, and whose rows have to arrive on exact frames.
 */
export const EventLog: React.FC<{
  events: LogEvent[];
  title?: string;
  headers?: [string, string, string];
  maxRows?: number;
  rowHeight?: number;
  size?: number;
  width?: number;
  accent?: string;
  falseColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  events,
  title = "event listener",
  headers = ["event", "detail", "isTrusted"],
  maxRows = 7,
  rowHeight = 58,
  size = 30,
  width = 760,
  accent = C.neon,
  falseColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const arrived = events.reduce(
    (sum, e) =>
      sum +
      interpolate(frame, [e.at, e.at + 8], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: EASE,
      }),
    0,
  );
  const scroll = Math.max(0, arrived - maxRows) * rowHeight;
  const flagW = size * 5.2;
  const typeW = width * 0.4;

  return (
    <div
      style={{
        width,
        borderRadius: 20,
        background: `${C.bgDeep}F2`,
        border: `1px solid ${C.panel}`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
        overflow: "hidden",
        opacity: enter,
        translate: `0px ${(1 - enter) * 30}px`,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "16px 24px",
          background: C.panel,
          fontFamily: F.mono,
          fontSize: size * 0.75,
          color: C.gray,
        }}
      >
        {[C.danger, C.qwen, C.teal].map((c) => (
          <div key={c} style={{ width: 13, height: 13, borderRadius: 7, background: c, opacity: 0.8 }} />
        ))}
        <span style={{ marginLeft: 10 }}>{title}</span>
      </div>
      <div
        style={{
          display: "flex",
          padding: "12px 24px",
          fontFamily: F.mono,
          fontSize: size * 0.7,
          color: C.gray,
          borderBottom: `1px solid ${C.panel}`,
          letterSpacing: 1,
        }}
      >
        <span style={{ width: typeW }}>{headers[0]}</span>
        <span style={{ flex: 1 }}>{headers[1]}</span>
        <span style={{ width: flagW, textAlign: "right" }}>{headers[2]}</span>
      </div>
      <div style={{ position: "relative", height: rowHeight * maxRows, overflow: "hidden" }}>
        {events.map((e, i) => {
          const r = interpolate(frame, [e.at, e.at + 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          if (r <= 0) return null;
          const fresh = interpolate(frame, [e.at, e.at + 24], [1, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const flagColor = e.trusted === undefined ? C.gray : e.trusted ? accent : falseColor;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: i * rowHeight - scroll,
                height: rowHeight,
                display: "flex",
                alignItems: "center",
                padding: "0 24px",
                fontFamily: F.mono,
                fontSize: size,
                opacity: r,
                translate: `${(1 - r) * -18}px 0px`,
                background: `${flagColor}${Math.round(24 * fresh)
                  .toString(16)
                  .padStart(2, "0")}`,
                borderBottom: `1px solid ${C.panel}66`,
              }}
            >
              <span style={{ width: typeW, color: C.white }}>{e.type}</span>
              <span style={{ flex: 1, color: C.gray, fontSize: size * 0.82 }}>{e.detail ?? ""}</span>
              <span
                style={{
                  width: flagW,
                  display: "flex",
                  justifyContent: "flex-end",
                  alignItems: "center",
                  gap: 10,
                  color: flagColor,
                }}
              >
                {e.trusted === undefined ? null : (
                  <>
                    <Icon name={e.trusted ? "check" : "cross"} size={size * 0.85} color={flagColor} strokeWidth={2.4} />
                    {e.trusted ? "true" : "false"}
                  </>
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
