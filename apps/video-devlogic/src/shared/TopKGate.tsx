import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type GateCandidate = {
  label?: string;
  /** Raw score the selector ranks on. Any scale — the bars are normalised. */
  score: number;
  /** Signed adjustment added to the score *for selection only*. */
  bias?: number;
};

/**
 * A scored shortlist where only the top `k` candidates are taken, and the rest
 * are visibly still there.
 *
 * `BarCompare` ranks quantities and stops: every row is equally real, and
 * nothing in the drawing says a cut was made. `RouteSplit` states a proportion
 * between two destinations, and `FlowChain` states an order. The claim a gate
 * has to carry is none of those — it is *selection*: many candidates were
 * scored, a fixed small number were taken, and the ones that were not taken
 * cost nothing precisely because they stayed dark. That only reads when the
 * losers remain on screen next to the winners, which is why the unpicked rows
 * are dimmed rather than removed.
 *
 * `bias` exists because the interesting routers separate the two jobs a score
 * does. The bias moves the bar that decides *who gets picked*; the weight
 * printed on a picked row still comes from the raw score, so a frame can show
 * a scheduler nudging the selection without touching the arithmetic. Drawing
 * those as one number would erase the whole distinction.
 */
export const TopKGate: React.FC<{
  candidates: GateCandidate[];
  /** How many are taken. */
  k?: number;
  /** Chip on the left: what is being routed. */
  input?: string;
  inputSub?: string;
  /** Frame the score bars grow. */
  scoreAt?: number;
  /** Frame the biases are added to the selection score. */
  biasAt?: number;
  /** Frame the top `k` light up and the rest go quiet. */
  pickAt?: number;
  /** Frame the combine weights print on the picked rows. */
  weightAt?: number;
  /** Caption above the column. */
  label?: string;
  note?: string;
  noteAt?: number;
  /** Split the candidates over this many columns — 16 rows do not fit in one. */
  columns?: number;
  accent?: string;
  width?: number;
  rowHeight?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  candidates,
  k = 2,
  input,
  inputSub,
  scoreAt,
  biasAt,
  pickAt,
  weightAt,
  label,
  note,
  noteAt,
  columns = 1,
  accent = C.neon,
  width = 1180,
  rowHeight = 62,
  delay = 0,
  stagger = 2,
  style,
}) => {
  const frame = useCurrentFrame();

  const scoreFrom = scoreAt ?? delay + 10;
  const biasOn = biasAt !== undefined && frame >= biasAt;
  const picked = pickAt !== undefined && frame >= pickAt;
  const weighted = weightAt !== undefined && frame >= weightAt;

  // Selection runs on score + bias; the combine weight never sees the bias.
  const effective = candidates.map((c) => c.score + (biasOn ? (c.bias ?? 0) : 0));
  const order = effective
    .map((v, i) => ({ v, i }))
    .sort((a, b) => b.v - a.v)
    .slice(0, k)
    .map((o) => o.i);
  const chosen = new Set(order);

  const rawTotal = order.reduce((sum, i) => sum + Math.max(0, candidates[i].score), 0);
  const maxScore = Math.max(...effective, ...candidates.map((c) => c.score), 0.001);

  const enter = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const inputW = input ? 268 : 0;
  const colGap = 40;
  const colW = (width - inputW - colGap * columns) / columns;
  const perCol = Math.ceil(candidates.length / columns);

  const row = (index: number) => {
    const c = candidates[index];
    const on = chosen.has(index);
    const at = scoreFrom + index * stagger;
    const grow = interpolate(frame, [at, at + 20], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    const shift = interpolate(frame, [biasAt ?? 0, (biasAt ?? 0) + 14], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    const shown = biasOn
      ? c.score + (c.bias ?? 0) * (biasAt === undefined ? 1 : shift)
      : c.score;
    const barW = (Math.max(0, shown) / maxScore) * (colW - 210) * grow;
    const tone = on && picked ? accent : C.gray;
    const weight = rawTotal > 0 ? Math.max(0, c.score) / rawTotal : 0;

    return (
      <div
        key={index}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 14,
          height: rowHeight,
          opacity: picked && !on ? 0.34 : 1,
        }}
      >
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 22,
            color: tone,
            width: 96,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {c.label ?? `E${index + 1}`}
        </div>
        <div style={{ position: "relative", flex: 1, height: 26 }}>
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 5,
              background: `${C.panel}66`,
            }}
          />
          {barW > 1 ? (
            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                bottom: 0,
                width: barW,
                borderRadius: 5,
                background: on && picked ? `${accent}cc` : `${C.gray}44`,
                boxShadow: on && picked ? glow(accent, 0.5) : "none",
              }}
            />
          ) : null}
        </div>
        {c.bias !== undefined && biasAt !== undefined ? (
          <div
            style={{
              fontFamily: F.mono,
              fontSize: 20,
              width: 62,
              textAlign: "right",
              color: c.bias >= 0 ? accent : C.qwen,
              opacity: biasOn ? 1 : 0.12,
            }}
          >
            {c.bias >= 0 ? "+" : "−"}
            {Math.abs(c.bias).toFixed(2)}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 22,
            width: 84,
            textAlign: "right",
            color: on && picked ? C.white : C.gray,
            opacity: weighted && on ? 1 : weighted ? 0.25 : 0,
            textShadow: on && picked ? textGlow(accent, 0.6) : "none",
          }}
        >
          {`${Math.round(weight * 100)}%`}
        </div>
      </div>
    );
  };

  return (
    <div
      style={{
        width,
        opacity: enter,
        transform: `translateY(${(1 - enter) * 18}px)`,
        ...style,
      }}
    >
      {label ? (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 21,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: C.gray,
            marginBottom: 18,
          }}
        >
          {label}
        </div>
      ) : null}

      <div style={{ display: "flex", alignItems: "center", gap: colGap }}>
        {input ? (
          <div
            style={{
              width: inputW - colGap,
              padding: "22px 26px",
              borderRadius: 12,
              background: C.panelSoft,
              border: `1px solid ${accent}66`,
              boxShadow: glow(accent, 0.35),
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white }}>
              {input}
            </div>
            {inputSub ? (
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 19,
                  color: C.gray,
                  marginTop: 8,
                }}
              >
                {inputSub}
              </div>
            ) : null}
          </div>
        ) : null}

        <div style={{ display: "flex", gap: colGap, flex: 1 }}>
          {Array.from({ length: columns }).map((_, ci) => (
            <div key={ci} style={{ flex: 1 }}>
              {candidates
                .map((_, i) => i)
                .slice(ci * perCol, (ci + 1) * perCol)
                .map((i) => row(i))}
            </div>
          ))}
        </div>
      </div>

      {note ? (
        <div
          style={{
            fontFamily: F.regular,
            fontSize: 28,
            color: C.gray,
            marginTop: 26,
            opacity: interpolate(
              frame,
              [noteAt ?? delay + 30, (noteAt ?? delay + 30) + 14],
              [0, 1],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE },
            ),
          }}
        >
          {note}
        </div>
      ) : null}
    </div>
  );
};
