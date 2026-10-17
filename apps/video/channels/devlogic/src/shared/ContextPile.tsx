import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, EASE_IO, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * The context window as a container that definitions are dumped into: cards
 * drop in from the top, and the user's task at the bottom is squeezed into a
 * sliver once the pile no longer fits — then, on `clearAt`, the pile drops
 * away and whatever replaced it (`keep`) sits where the manuals were.
 *
 * `ContextBudget` states the same cost as a share of one horizontal bar with
 * a live percentage, which is right when the source publishes figures. When
 * it does not, a percentage is an invented number; this draws the cost as
 * crowding instead — the card count is visible, the task visibly loses room,
 * and no figure is claimed. The cards keep a readable anatomy (name, a
 * description line, a schema brace) while there is room for it and degrade to
 * strips as they compress, so "a few" and "a few dozen" look different
 * without a single label.
 */
export const ContextPile: React.FC<{
  /** Card titles, cycled when `count` is larger. */
  items: string[];
  /** How many cards end up in the pile. Defaults to `items.length`. */
  count?: number;
  /** Cards already in the pile on the first frame. */
  from?: number;
  dropAt?: number;
  dropEvery?: number;
  /** The user's own work, pinned to the bottom of the window. */
  task?: string;
  taskAt?: number;
  clearAt?: number;
  keep?: React.ReactNode;
  keepAt?: number;
  label?: string;
  /** Live count of cards in the header, e.g. "tool definitions". */
  counterLabel?: string;
  width?: number;
  height?: number;
  cardHeight?: number;
  cardColor?: string;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  items,
  count,
  from = 0,
  dropAt = 0,
  dropEvery = 6,
  task,
  taskAt,
  clearAt,
  keep,
  keepAt,
  label = "context window",
  counterLabel,
  width = 560,
  height = 780,
  cardHeight = 64,
  cardColor = C.qwen,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const total = count ?? items.length;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  const headerH = 66;
  const pad = 16;
  const bodyH = height - headerH - pad * 2;
  const sliver = 12;
  const taskMax = 118;
  const gapN = 8;

  const prog = Array.from({ length: total }, (_, i) => {
    if (i < from) return 1;
    const t = dropAt + (i - from) * dropEvery;
    return interpolate(frame, [t, t + 10], [0, 1], { ...clamp, easing: EASE });
  });
  const n = prog.reduce((a, p) => a + p, 0);
  const clearP =
    clearAt === undefined ? 0 : interpolate(frame, [clearAt, clearAt + 20], [0, 1], { ...clamp, easing: EASE_IO });

  const room = bodyH - sliver - gapN;
  const slot = Math.min(cardHeight + gapN, room / Math.max(n, 1));
  const cardH = slot * (cardHeight / (cardHeight + gapN));
  const pileH = n * slot * (1 - clearP);
  const taskH = task ? Math.max(sliver, Math.min(taskMax, bodyH - pileH - gapN)) : 0;
  const taskIn = interpolate(frame, [taskAt ?? delay, (taskAt ?? delay) + 12], [0, 1], clamp);
  const taskText = interpolate(taskH, [34, 70], [0, 1], clamp);
  const keepIn = interpolate(frame, [keepAt ?? (clearAt ?? 0) + 12, (keepAt ?? (clearAt ?? 0) + 12) + 14], [0, 1], {
    ...clamp,
    easing: EASE,
  });

  return (
    <div
      style={{
        width,
        height,
        borderRadius: 18,
        background: `${C.bgDeep}e6`,
        border: `1px solid ${C.panel}`,
        boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
        opacity: enter,
        overflow: "hidden",
        position: "relative",
        ...style,
      }}
    >
      <div
        style={{
          height: headerH,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 24px",
          borderBottom: `1px solid ${C.panel}`,
          background: `${C.panel}88`,
        }}
      >
        <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 1 }}>{label}</span>
        {counterLabel ? (
          <span style={{ fontFamily: F.mono, fontSize: 22, color: n * (1 - clearP) > 0.5 ? cardColor : C.gray }}>
            <span style={{ fontFamily: F.bold, fontSize: 30, fontVariantNumeric: "tabular-nums" }}>
              {Math.round(n * (1 - clearP))}
            </span>{" "}
            {counterLabel}
          </span>
        ) : null}
      </div>

      <div
        style={{
          position: "absolute",
          left: pad,
          right: pad,
          top: headerH + pad,
          height: bodyH,
          borderRadius: 10,
          background: `repeating-linear-gradient(135deg, ${C.panel}44 0 10px, transparent 10px 20px)`,
        }}
      >
        {prog.map((p, i) => {
          if (p <= 0) return null;
          const name = items[i % items.length];
          const full = cardH >= 54;
          const named = cardH >= 22;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: i * slot,
                height: Math.max(2, cardH),
                borderRadius: Math.min(8, cardH / 2),
                background: `${cardColor}1f`,
                border: `1px solid ${cardColor}88`,
                opacity: p * (1 - clearP),
                translate: `0px ${(1 - p) * -26 + clearP * 90}px`,
                overflow: "hidden",
                display: "flex",
                alignItems: "center",
                gap: 14,
                padding: named ? "0 16px" : 0,
              }}
            >
              {named ? (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: 7, flex: 1, minWidth: 0 }}>
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: Math.min(22, cardH * 0.48),
                        color: cardColor,
                        whiteSpace: "nowrap",
                        lineHeight: 1,
                      }}
                    >
                      {name}
                    </span>
                    {full ? (
                      <div style={{ display: "flex", gap: 8 }}>
                        <div style={{ height: 6, width: "62%", borderRadius: 3, background: `${C.gray}55` }} />
                        <div style={{ height: 6, width: "22%", borderRadius: 3, background: `${C.gray}33` }} />
                      </div>
                    ) : null}
                  </div>
                  {full ? (
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: 20,
                        color: `${cardColor}cc`,
                        padding: "4px 10px",
                        borderRadius: 6,
                        border: `1px solid ${cardColor}55`,
                      }}
                    >
                      {"{ schema }"}
                    </span>
                  ) : null}
                </>
              ) : null}
            </div>
          );
        })}

        {keep ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              opacity: keepIn,
              translate: `0px ${(1 - keepIn) * 18}px`,
            }}
          >
            {keep}
          </div>
        ) : null}

        {task ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: taskH,
              borderRadius: Math.min(10, taskH / 2),
              background: `${accent}22`,
              border: `2px solid ${accent}`,
              boxShadow: glow(accent, 0.5),
              opacity: taskIn,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white, opacity: taskText, whiteSpace: "nowrap" }}>
              {task}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
};
