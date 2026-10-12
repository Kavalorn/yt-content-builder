import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type DecisionOption = {
  label: string;
  /** Probability the model puts on this option, 0…1. */
  p: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * A decision model's whole answer: the request, the fixed menu of options the
 * caller allowed, and a probability on every one of them — then the pick.
 *
 * `TopKGate` also scores a list and takes the best, but it is a router's
 * shortlist: scores are relative strengths, `k` can be more than one, and the
 * winners' weights get renormalised. Here the options are part of the request
 * itself, the numbers are one probability distribution that the caller acts on
 * directly, and there is no text anywhere in the answer. That is why every bar
 * fills on the same frame (`scoreAt`): the model scores the menu in one pass,
 * and a staggered fill would read as the token-by-token generation this card
 * exists to contrast with. `BarCompare` staggers by design and has no request.
 *
 * The options are on screen before the scores (`optionsAt` < `scoreAt`) so the
 * viewer reads "these are the allowed answers" before reading the result.
 */
export const DecisionCard: React.FC<{
  request: React.ReactNode;
  /** Mono label over the request — "request", "player review". */
  requestLabel?: string;
  /** Format tag in the corner — "yes / no", "rating", "rubric". */
  kind?: string;
  options: DecisionOption[];
  optionsAt?: number;
  /** Frame every probability lands, all at once. */
  scoreAt?: number;
  /** Frame the chosen option lights. Omit to never pick. */
  pickAt?: number;
  /** Index of the chosen option. Defaults to the most probable one. */
  pick?: number;
  /** Mono line under the options — "0 output tokens". */
  note?: string;
  noteAt?: number;
  compact?: boolean;
  width?: number;
  accent?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  request,
  requestLabel = "request",
  kind,
  options,
  optionsAt,
  scoreAt,
  pickAt,
  pick,
  note,
  noteAt,
  compact = false,
  width = 680,
  accent = C.neon,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const optsAt = optionsAt ?? delay + 8;
  const scored = scoreAt ?? optsAt + 16;
  const sc = interpolate(frame, [scored, scored + 16], [0, 1], { ...clamp, easing: EASE });
  const chosen =
    pick ?? options.reduce((best, o, i) => (o.p > options[best].p ? i : best), 0);
  const pk =
    pickAt === undefined
      ? 0
      : interpolate(frame, [pickAt, pickAt + 10], [0, 1], { ...clamp, easing: EASE });
  const noteIn =
    note === undefined
      ? 0
      : interpolate(frame, [noteAt ?? scored + 20, (noteAt ?? scored + 20) + 12], [0, 1], {
          ...clamp,
          easing: EASE,
        });

  const rowH = compact ? 46 : 60;
  const fs = compact ? 23 : 29;
  const pad = compact ? "22px 26px" : "30px 36px";

  return (
    <div
      style={{
        width,
        padding: pad,
        borderRadius: 22,
        background: "linear-gradient(180deg, rgba(42,50,58,0.82), rgba(26,30,35,0.9))",
        border: `1px solid ${accent}44`,
        boxShadow: `0 24px 60px rgba(0,0,0,0.45), ${glow(accent, 0.25 + pk * 0.5)}`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 24}px`,
        boxSizing: "border-box",
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: compact ? 10 : 14,
        }}
      >
        <span
          style={{
            fontFamily: F.mono,
            fontSize: compact ? 16 : 18,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: C.gray,
          }}
        >
          {requestLabel}
        </span>
        {kind ? (
          <span
            style={{
              fontFamily: F.mono,
              fontSize: compact ? 15 : 17,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: accent,
              border: `1px solid ${accent}66`,
              borderRadius: 999,
              padding: "4px 14px",
            }}
          >
            {kind}
          </span>
        ) : null}
      </div>

      <div
        style={{
          fontFamily: F.bold,
          fontSize: compact ? 27 : 34,
          lineHeight: 1.25,
          color: C.white,
          marginBottom: compact ? 16 : 22,
        }}
      >
        {request}
      </div>

      <div style={{ height: 1, background: `${C.gray}33`, marginBottom: compact ? 10 : 14 }} />

      {options.map((o, i) => {
        const rowIn = interpolate(frame, [optsAt + i * 3, optsAt + i * 3 + 10], [0, 1], {
          ...clamp,
          easing: EASE,
        });
        const isPick = i === chosen;
        const lit = isPick ? pk : 0;
        const dim = isPick ? 1 : 1 - pk * 0.55;
        const barColor = isPick && pk > 0 ? accent : C.teal;
        return (
          <div
            key={o.label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              height: rowH,
              padding: "0 12px",
              margin: "0 -12px",
              borderRadius: 12,
              background: `rgba(21,242,214,${0.08 * lit})`,
              outline: `1px solid rgba(21,242,214,${0.45 * lit})`,
              opacity: rowIn * dim,
              translate: `0px ${(1 - rowIn) * 10}px`,
            }}
          >
            <div style={{ width: compact ? 24 : 30, display: "flex", opacity: lit }}>
              <Icon name="check" size={compact ? 22 : 28} color={accent} strokeWidth={2.4} />
            </div>
            <div
              style={{
                width: compact ? "38%" : "40%",
                fontFamily: isPick && pk > 0.5 ? F.bold : F.regular,
                fontSize: fs,
                color: isPick && pk > 0.5 ? accent : C.white,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {o.label}
            </div>
            <div
              style={{
                flex: 1,
                height: compact ? 10 : 12,
                borderRadius: 99,
                background: `${C.gray}22`,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${o.p * sc * 100}%`,
                  height: "100%",
                  borderRadius: 99,
                  background: barColor,
                  boxShadow: isPick && pk > 0 ? `0 0 14px ${accent}` : "none",
                }}
              />
            </div>
            <div
              style={{
                width: compact ? 64 : 82,
                textAlign: "right",
                fontFamily: F.mono,
                fontSize: fs - 2,
                color: isPick && pk > 0 ? accent : C.gray,
                opacity: sc > 0 ? 1 : 0,
              }}
            >
              {Math.round(o.p * 100 * sc)}%
            </div>
          </div>
        );
      })}

      {note ? (
        <div
          style={{
            marginTop: compact ? 12 : 18,
            fontFamily: F.mono,
            fontSize: compact ? 16 : 19,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: C.gray,
            opacity: noteIn,
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
