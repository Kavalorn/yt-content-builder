import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

export type WindowReader = {
  /** Name, or a brand mark standing in for it. */
  label: React.ReactNode;
  sub?: string;
  /** How much of the input it reads, in pages. Fractions are allowed — a
   * reader that sees a quarter of the first page is drawn as exactly that. */
  covers: number;
  /** Printed under the end of the window — "512 tokens". */
  coversLabel?: string;
  accent?: string;
  /** Frame the window sweeps open. */
  at?: number;
};

/**
 * One long input drawn as its pages, and how much of it each reader actually
 * gets to see.
 *
 * `MagnitudeScale` can say that 64K is 128× 512, but a log axis flattens the
 * one thing a context limit is about: which part of *this* document never
 * reaches the model. Here every reader gets the same page strip, their window
 * is laid over it at true proportion (a sliver stays a sliver), and one page
 * can carry the decisive line (`needle`). Whether a reader's window reaches
 * that page is the verdict, and a reader that stops short keeps the page on
 * screen, marked, rather than losing it — truncation is silent in production,
 * so on screen it has to be loud.
 */
export const ContextWindow: React.FC<{
  readers: WindowReader[];
  pages?: number;
  /** Index of the page that holds the line that matters. */
  needle?: number;
  needleLabel?: string;
  needleAt?: number;
  /** Tag under the needle for readers whose window stops short of it. */
  missLabel?: string;
  /** Printed at the far end of the strip — "64K tokens". */
  totalLabel?: string;
  width?: number;
  rowHeight?: number;
  labelWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  readers,
  pages = 32,
  needle,
  needleLabel,
  needleAt,
  missLabel = "never read",
  totalLabel,
  width = 1600,
  rowHeight = 118,
  labelWidth = 290,
  accent = C.neon,
  delay = 0,
  stagger = 10,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const trackW = width - labelWidth;
  const gap = 5;
  const pw = (trackW - gap * (pages - 1)) / pages;
  const pageX = (i: number) => i * (pw + gap);
  const coverPx = (c: number) => {
    const whole = Math.floor(c);
    const part = c - whole;
    return Math.min(trackW, whole * (pw + gap) + part * pw);
  };
  const na = needleAt ?? delay + 30;
  const needleOn = interpolate(frame, [na, na + 12], [0, 1], { ...clamp, easing: EASE });
  const rowGap = 44;

  return (
    <div style={{ position: "relative", width, ...style }}>
      {needle !== undefined && needleLabel ? (
        <div
          style={{
            position: "relative",
            height: 58,
            marginLeft: labelWidth,
            opacity: needleOn,
            translate: `0px ${(1 - needleOn) * 10}px`,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: pageX(needle) + pw / 2,
              bottom: 8,
              translate: "-50% 0px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 6,
              fontFamily: F.mono,
              fontSize: 21,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: C.white,
              whiteSpace: "nowrap",
            }}
          >
            {needleLabel}
            <div style={{ width: 2, height: 14, background: C.white }} />
          </div>
        </div>
      ) : null}

      <div style={{ display: "flex", flexDirection: "column", gap: rowGap }}>
        {readers.map((r, ri) => {
          const at = r.at ?? delay + ri * stagger;
          const a = r.accent ?? accent;
          const rowIn = interpolate(frame, [at - 14, at], [0, 1], { ...clamp, easing: EASE });
          const sweep = interpolate(frame, [at, at + 24], [0, 1], { ...clamp, easing: EASE_IO });
          const settled = interpolate(frame, [at + 18, at + 30], [0, 1], clamp);
          const wpx = Math.max(6, coverPx(r.covers));
          const reached = needle !== undefined && r.covers > needle;
          return (
            <div
              key={ri}
              style={{
                display: "flex",
                alignItems: "center",
                height: rowHeight,
                opacity: rowIn,
                translate: `0px ${(1 - rowIn) * 14}px`,
              }}
            >
              <div style={{ width: labelWidth, display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ fontFamily: F.bold, fontSize: 40, color: a, lineHeight: 1 }}>{r.label}</div>
                {r.sub ? (
                  <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, letterSpacing: 1 }}>{r.sub}</div>
                ) : null}
              </div>

              <div style={{ position: "relative", width: trackW, height: rowHeight }}>
                {Array.from({ length: pages }).map((_, i) => {
                  const lit = i < r.covers;
                  const isNeedle = i === needle;
                  const dimmed = lit ? 1 : interpolate(settled, [0, 1], [0.75, 0.28]);
                  return (
                    <div
                      key={i}
                      style={{
                        position: "absolute",
                        left: pageX(i),
                        top: 0,
                        width: pw,
                        height: rowHeight,
                        borderRadius: 4,
                        background: C.panel,
                        border: `1px solid ${isNeedle && needleOn > 0 ? C.white : "rgba(160,170,178,0.25)"}`,
                        opacity: dimmed,
                        overflow: "hidden",
                      }}
                    >
                      {[0.2, 0.34, 0.48, 0.62, 0.76].map((y, li) => (
                        <div
                          key={li}
                          style={{
                            position: "absolute",
                            left: "18%",
                            right: li % 2 ? "30%" : "18%",
                            top: `${y * 100}%`,
                            height: 2,
                            background:
                              isNeedle && li === 3 ? mixLine(needleOn) : "rgba(160,170,178,0.35)",
                            boxShadow: isNeedle && li === 3 && needleOn > 0 ? `0 0 8px ${C.white}` : "none",
                          }}
                        />
                      ))}
                    </div>
                  );
                })}

                <div
                  style={{
                    position: "absolute",
                    left: -4,
                    top: -8,
                    width: wpx + 8,
                    height: rowHeight + 16,
                    borderRadius: 8,
                    border: `3px solid ${a}`,
                    background: `${a}22`,
                    boxShadow: glow(a, 0.9),
                    transformOrigin: "left center",
                    scale: `${sweep} 1`,
                  }}
                />

                {r.coversLabel ? (
                  <div
                    style={{
                      position: "absolute",
                      left: wpx + 14,
                      top: -2,
                      opacity: settled,
                      fontFamily: F.mono,
                      fontSize: 22,
                      color: a,
                      whiteSpace: "nowrap",
                      display: wpx > trackW - 200 ? "none" : "block",
                    }}
                  >
                    {r.coversLabel}
                  </div>
                ) : null}

                {needle !== undefined && needleOn > 0 ? (
                  <div
                    style={{
                      position: "absolute",
                      left: pageX(needle) + pw / 2,
                      top: rowHeight + 10,
                      translate: "-50% 0px",
                      opacity: needleOn * settled,
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      fontFamily: F.mono,
                      fontSize: 18,
                      letterSpacing: 1,
                      textTransform: "uppercase",
                      color: reached ? a : C.danger,
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Icon name={reached ? "check" : "cross"} size={20} color={reached ? a : C.danger} strokeWidth={2.4} />
                    {reached ? null : missLabel}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      {totalLabel ? (
        <div
          style={{
            marginTop: 26,
            marginLeft: labelWidth,
            display: "flex",
            justifyContent: "flex-end",
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            color: C.gray,
            opacity: interpolate(frame, [delay, delay + 12], [0, 1], clamp),
          }}
        >
          {totalLabel}
        </div>
      ) : null}
    </div>
  );
};

const mixLine = (t: number) => (t > 0.5 ? C.white : "rgba(160,170,178,0.35)");
