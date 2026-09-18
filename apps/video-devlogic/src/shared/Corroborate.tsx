import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type CorroborateSource = {
  /** Who is saying it — a publication, a filing, a forum thread. */
  label: string;
  /** When, or what kind of evidence this is. */
  sub?: string;
  /** The figure this source gives. The comparison lives in this string. */
  value: string;
  /** Amber for a rumour, neon for something on the record. */
  accent?: string;
  /** Frame this source lands on. Defaults to the staggered `delay`. */
  at?: number;
};

/**
 * Independent sources converging on one figure.
 *
 * `Ledger` answers "do we have this?" one row at a time and `ScoreGrid` scores
 * options against criteria — neither can say that two unrelated parties, with
 * different motives and different evidence, arrived at the same number. That
 * agreement is the entire argument in a leak story: a forum rumour is worth
 * nothing on its own and a lot the moment a hardware roadmap independently
 * lands on the same order of magnitude. So the picture has to be the wires,
 * not the rows — several origins, one destination, and a moment where the
 * destination lights because the wires met there.
 *
 * Each source keeps its own accent, which is how the viewer sees *what kind*
 * of evidence agrees: a card that is still amber contributes a rumour, and the
 * convergence is only as strong as the colours feeding it.
 */
export const Corroborate: React.FC<{
  sources: CorroborateSource[];
  /** The figure they land on, printed large in the convergence node. */
  agreement: string;
  /** Caption under the figure — what it is a figure *of*. */
  agreementLabel?: string;
  /** Frame the node and the wires light. Defaults to just after the last source. */
  agreeAt?: number;
  accent?: string;
  width?: number;
  height?: number;
  cardWidth?: number;
  delay?: number;
  stagger?: number;
  /** Vertical inset for the source-card lane, matching `pad` on the sides. Defaults to 0. */
  padY?: number;
  style?: React.CSSProperties;
}> = ({
  sources,
  agreement,
  agreementLabel,
  agreeAt,
  accent = C.neon,
  width = 1460,
  height = 420,
  cardWidth = 520,
  delay = 0,
  stagger = 16,
  padY = 0,
  style,
}) => {
  const frame = useCurrentFrame();

  const n = sources.length;
  const pad = 28;
  const nodeW = 430;
  const laneW = width - pad * 2 - cardWidth - nodeW;
  const gap = 26;
  const rowH = (height - padY * 2 - gap * (n - 1)) / n;
  const cy = (i: number) => padY + i * (rowH + gap) + rowH / 2;
  const midY = height / 2;

  const lastAt = sources.reduce(
    (m, s, i) => Math.max(m, s.at ?? delay + i * stagger),
    delay,
  );
  const meetAt = agreeAt ?? lastAt + 22;

  const lit = interpolate(frame, [meetAt, meetAt + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg
        width={width}
        height={height}
        style={{ position: "absolute", inset: 0, overflow: "visible" }}
      >
        {sources.map((s, i) => {
          const at = s.at ?? delay + i * stagger;
          const draw = interpolate(frame, [at + 8, at + 30], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          });
          const col = s.accent ?? accent;
          const x0 = pad + cardWidth;
          const x1 = pad + cardWidth + laneW;
          const d = `M ${x0} ${cy(i)} C ${x0 + laneW * 0.5} ${cy(i)}, ${x1 - laneW * 0.5} ${midY}, ${x1} ${midY}`;
          return (
            <path
              key={s.label}
              d={d}
              fill="none"
              stroke={col}
              strokeWidth={lit > 0 ? 3 + lit : 2}
              strokeLinecap="round"
              opacity={0.3 + draw * (0.35 + lit * 0.35)}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - draw}
            />
          );
        })}
      </svg>

      {sources.map((s, i) => {
        const at = s.at ?? delay + i * stagger;
        const p = interpolate(frame, [at, at + 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        const col = s.accent ?? accent;
        return (
          <div
            key={s.label}
            style={{
              position: "absolute",
              left: pad,
              top: padY + i * (rowH + gap),
              width: cardWidth,
              height: rowH,
              padding: "0 34px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              borderRadius: 16,
              background: C.panelSoft,
              border: `1px solid ${col}55`,
              opacity: p,
              transform: `translateX(${(1 - p) * -30}px)`,
            }}
          >
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 32,
                color: C.white,
                lineHeight: 1.15,
              }}
            >
              {s.label}
            </div>
            {s.sub ? (
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 22,
                  color: C.gray,
                  marginTop: 8,
                }}
              >
                {s.sub}
              </div>
            ) : null}
            <div
              style={{
                fontFamily: F.bold,
                fontSize: 40,
                color: col,
                marginTop: 12,
                textShadow: textGlow(col, 0.7),
              }}
            >
              {s.value}
            </div>
          </div>
        );
      })}

      <div
        style={{
          position: "absolute",
          left: pad + cardWidth + laneW,
          top: midY - 118,
          width: nodeW,
          height: 236,
          padding: "0 30px",
          boxSizing: "border-box",
          borderRadius: 20,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: `${accent}${lit > 0.5 ? "1f" : "0d"}`,
          border: `${1 + lit}px solid ${accent}${lit > 0.5 ? "cc" : "44"}`,
          boxShadow: glow(accent, 0.25 + lit * 0.8),
          opacity: interpolate(frame, [delay, delay + 14], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: EASE,
          }),
        }}
      >
        <div
          style={{
            fontFamily: F.bold,
            fontSize: 78,
            color: lit > 0.4 ? accent : C.gray,
            textShadow: lit > 0.4 ? textGlow(accent, 1) : undefined,
            lineHeight: 1,
            textAlign: "center",
            maxWidth: nodeW - 60,
          }}
        >
          {agreement}
        </div>
        {agreementLabel ? (
          <div
            style={{
              fontFamily: F.regular,
              fontSize: 26,
              color: C.gray,
              marginTop: 18,
              textAlign: "center",
              maxWidth: nodeW - 60,
              lineHeight: 1.3,
            }}
          >
            {agreementLabel}
          </div>
        ) : null}
      </div>
    </div>
  );
};
