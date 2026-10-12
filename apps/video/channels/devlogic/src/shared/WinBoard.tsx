import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type WinSide = { label: string; accent: string };

export type WinContest = {
  label: string;
  /** Mono qualifier under the label — what the test set actually is. */
  sub?: string;
  /** Index into `sides`. `null` leaves the tile undecided for the whole shot. */
  winner: 0 | 1 | null;
  /** Frame the tile is called for its winner. */
  at?: number;
};

/**
 * Who took which contest, when the film has the outcome of each benchmark but
 * not the figures behind it — "across eight scores, the small one takes five".
 *
 * `Scorecard` exists for published numbers: its figure columns are the
 * evidence, and without them every row reads as a dash. `ScoreGrid` rates
 * cells with a pip meter, which is an opinion scale. Here the tile itself is
 * the result: a grid of named contests, each one flipping to its winner's
 * colour on the line that calls it, and a running tally over the board that
 * counts only what has been called so far. A tile with `winner: null` stays
 * on the board, outlined and undecided, so a film can hold back the losses
 * for a later act without pretending there were none.
 */
export const WinBoard: React.FC<{
  sides: [WinSide, WinSide];
  contests: WinContest[];
  cols?: number;
  /** Running "a — b" count over the board. */
  tally?: boolean;
  tallyAt?: number;
  /** Fades every tile that is not `focusSide`'s win. */
  focusSide?: 0 | 1 | null;
  focusAt?: number;
  tileWidth?: number;
  tileHeight?: number;
  gap?: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  sides,
  contests,
  cols = 4,
  tally = true,
  tallyAt,
  focusSide = null,
  focusAt = 0,
  tileWidth = 380,
  tileHeight = 170,
  gap = 22,
  delay = 0,
  stagger = 4,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

  const called = (c: WinContest) => c.winner !== null && frame >= (c.at ?? delay);
  const count = (side: 0 | 1) => contests.filter((c) => called(c) && c.winner === side).length;
  const tallyP = interpolate(frame, [tallyAt ?? delay, (tallyAt ?? delay) + 14], [0, 1], {
    ...clamp,
    easing: EASE,
  });
  const focusP =
    focusSide === null
      ? 0
      : interpolate(frame, [focusAt, focusAt + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 34, ...style }}>
      {tally ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 46,
            opacity: tallyP,
            translate: `0px ${(1 - tallyP) * 14}px`,
          }}
        >
          {sides.map((s, i) => (
            <React.Fragment key={s.label}>
              {i === 1 ? (
                <div style={{ fontFamily: F.mono, fontSize: 40, color: C.gray }}>—</div>
              ) : null}
              <div
                style={{
                  display: "flex",
                  flexDirection: i === 0 ? "row" : "row-reverse",
                  alignItems: "baseline",
                  gap: 22,
                }}
              >
                <div
                  style={{
                    fontFamily: F.bold,
                    fontSize: 38,
                    color: s.accent,
                    letterSpacing: 1,
                  }}
                >
                  {s.label}
                </div>
                <div
                  style={{
                    fontFamily: F.display,
                    fontSize: 92,
                    lineHeight: 1,
                    color: C.white,
                    textShadow: textGlow(s.accent, 0.7),
                    minWidth: 60,
                    textAlign: "center",
                  }}
                >
                  {count(i as 0 | 1)}
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      ) : null}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${tileWidth}px)`,
          gap,
        }}
      >
        {contests.map((c, i) => {
          const enter = interpolate(frame, [delay + i * stagger, delay + i * stagger + 14], [0, 1], {
            ...clamp,
            easing: EASE,
          });
          const at = c.at ?? delay;
          const callP =
            c.winner === null
              ? 0
              : interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
          const side = c.winner === null ? null : sides[c.winner];
          const tint = side?.accent ?? C.gray;
          const faded = focusSide !== null && c.winner !== focusSide ? focusP : 0;

          return (
            <div
              key={c.label}
              style={{
                position: "relative",
                width: tileWidth,
                height: tileHeight,
                borderRadius: 16,
                padding: "22px 26px",
                boxSizing: "border-box",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                overflow: "hidden",
                background: `linear-gradient(160deg, ${C.panel}ee, ${C.bg}ee)`,
                border: `1.5px solid ${callP > 0 ? `${tint}${callP > 0.5 ? "cc" : "66"}` : `${C.gray}33`}`,
                boxShadow: callP > 0.5 ? glow(tint, 0.35 * callP) : "none",
                opacity: enter * (1 - faded * 0.75),
                translate: `0px ${(1 - enter) * 18}px`,
              }}
            >
              {/* Winner wash, rising from the bottom edge. */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background: `linear-gradient(0deg, ${tint}2e, transparent 75%)`,
                  opacity: callP,
                }}
              />
              <div style={{ position: "relative" }}>
                <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, lineHeight: 1.1 }}>
                  {c.label}
                </div>
                {c.sub ? (
                  <div
                    style={{
                      fontFamily: F.mono,
                      fontSize: 19,
                      color: C.gray,
                      marginTop: 8,
                      letterSpacing: 0.5,
                    }}
                  >
                    {c.sub}
                  </div>
                ) : null}
              </div>
              <div
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  height: 34,
                }}
              >
                {side ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      opacity: callP,
                      translate: `${(1 - callP) * -16}px 0px`,
                    }}
                  >
                    <div
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 999,
                        background: tint,
                        boxShadow: `0 0 14px ${tint}`,
                      }}
                    />
                    <div
                      style={{
                        fontFamily: F.mono,
                        fontSize: 22,
                        color: tint,
                        letterSpacing: 2,
                        textTransform: "uppercase",
                      }}
                    >
                      {side.label}
                    </div>
                  </div>
                ) : null}
                {callP < 1 ? (
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      fontFamily: F.mono,
                      fontSize: 22,
                      color: `${C.gray}aa`,
                      letterSpacing: 2,
                      opacity: 1 - callP,
                    }}
                  >
                    ·  ·  ·
                  </div>
                ) : null}
              </div>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  bottom: 0,
                  height: 4,
                  width: "100%",
                  background: tint,
                  transformOrigin: "left center",
                  scale: `${callP} 1`,
                  boxShadow: `0 0 14px ${tint}`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
