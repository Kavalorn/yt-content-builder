import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export type Claim = {
  /** The stamped word — FREE, FAST, FITS 8 GB. */
  tag: string;
  icon: IconName;
  /** Headline figure under the stamp. */
  value: React.ReactNode;
  sub: string;
  /** The condition behind the number. Unreadable until `readAt`. */
  print: string;
  /** Frame the stamp lands. */
  at: number;
  /** Frame the fine print becomes legible. Omit to keep it redacted. */
  readAt?: number;
  /** Anything that belongs under this one claim only. */
  extra?: React.ReactNode;
};

/**
 * The film's spine: the three-word pitch as three stamps, each with its
 * number, and each with a fine-print tag hanging under it.
 *
 * Act 1 shows the tags as redacted bars — the condition is there and nobody
 * has read it yet. Act 6 brings the same object back with `readAt` set, so the
 * payoff is the same three cards with their small print finally legible and a
 * check on each, rather than a new summary slide.
 */
export const ClaimTrio: React.FC<{
  claims: [Claim, Claim, Claim];
  /** Frame the fine-print tags slide out from behind the cards. */
  printAt?: number;
  /** Frame the source line lights under every number. */
  sourceAt?: number;
  /** Frame the three columns pull apart and get numbered. */
  spreadAt?: number;
  /** Frame a check lands on every card. */
  checkAt?: number;
  cardWidth?: number;
}> = ({ claims, printAt, sourceAt, spreadAt, checkAt, cardWidth = 500 }) => {
  const frame = useCurrentFrame();
  const spread =
    spreadAt === undefined ? 0 : interpolate(frame, [spreadAt, spreadAt + 20], [0, 1], { ...clamp, easing: EASE });
  const print =
    printAt === undefined ? 0 : interpolate(frame, [printAt, printAt + 18], [0, 1], { ...clamp, easing: EASE });
  const source =
    sourceAt === undefined ? 0 : interpolate(frame, [sourceAt, sourceAt + 16], [0, 1], { ...clamp, easing: EASE });
  const check =
    checkAt === undefined ? 0 : interpolate(frame, [checkAt, checkAt + 14], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ display: "flex", gap: 44, alignItems: "flex-start" }}>
      {claims.map((c, i) => {
        const land = interpolate(frame, [c.at, c.at + 10], [0, 1], { ...clamp, easing: EASE });
        const read =
          c.readAt === undefined ? 0 : interpolate(frame, [c.readAt, c.readAt + 14], [0, 1], { ...clamp, easing: EASE });
        const dx = (i - 1) * 46 * spread;
        return (
          <div
            key={c.tag}
            style={{
              width: cardWidth,
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
              opacity: land,
              translate: `${dx}px ${(1 - land) * -44}px`,
            }}
          >
            <div
              style={{
                height: 40,
                fontFamily: F.mono,
                fontSize: 26,
                letterSpacing: 6,
                color: C.teal,
                textAlign: "center",
                opacity: spread,
              }}
            >
              {`0${i + 1}`}
            </div>
            <div
              style={{
                position: "relative",
                zIndex: 2,
                borderRadius: 26,
                padding: "40px 40px 34px",
                background: `linear-gradient(180deg, ${C.panel}ee, ${C.bg}f2)`,
                border: `2px solid ${C.neon}`,
                boxShadow: glow(C.neon, 0.6 + 0.4 * check),
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 12,
              }}
            >
              <Icon name={c.icon} size={60} color={C.neon} strokeWidth={1.6} />
              <div
                style={{
                  fontFamily: F.display,
                  fontSize: c.tag.length > 5 ? 74 : 104,
                  lineHeight: 1,
                  color: C.white,
                  letterSpacing: 4,
                  textShadow: textGlow(C.neon, 0.9),
                  whiteSpace: "nowrap",
                }}
              >
                {c.tag}
              </div>
              <div style={{ height: 2, width: "70%", background: `${C.neon}55`, margin: "10px 0" }} />
              <div style={{ fontFamily: F.bold, fontSize: 60, color: C.neon, lineHeight: 1.05 }}>{c.value}</div>
              <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, textAlign: "center" }}>{c.sub}</div>
              {c.extra ?? null}
              {sourceAt !== undefined ? (
                <div
                  style={{
                    marginTop: 6,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    fontFamily: F.mono,
                    fontSize: 18,
                    letterSpacing: 2,
                    color: C.teal,
                    opacity: source,
                  }}
                >
                  <Icon name="file" size={20} color={C.teal} />
                  FROM THE RELEASE
                </div>
              ) : null}
              {check > 0 ? (
                <div
                  style={{
                    position: "absolute",
                    top: -22,
                    right: -22,
                    width: 64,
                    height: 64,
                    borderRadius: 999,
                    background: C.neon,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: check,
                    translate: `0px ${(1 - check) * -14}px`,
                    boxShadow: glow(C.neon, 1),
                  }}
                >
                  <Icon name="check" size={40} color={C.bg} strokeWidth={3} />
                </div>
              ) : null}
            </div>

            {/* the fine print: slides out from under the card */}
            <div
              style={{
                margin: "0 30px",
                padding: "24px 26px 20px",
                borderRadius: "0 0 18px 18px",
                border: `1px solid ${C.qwen}88`,
                borderTop: "none",
                background: `${C.qwen}12`,
                opacity: print,
                translate: `0px ${(1 - print) * -60}px`,
                display: "flex",
                gap: 14,
                alignItems: "flex-start",
                minHeight: 92,
              }}
            >
              <span style={{ fontFamily: F.bold, fontSize: 34, color: C.qwen, lineHeight: 1 }}>*</span>
              <div style={{ position: "relative", flex: 1 }}>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                    paddingTop: 4,
                    opacity: 1 - read,
                  }}
                >
                  <div style={{ height: 10, width: "92%", borderRadius: 5, background: `${C.qwen}55` }} />
                  <div style={{ height: 10, width: "64%", borderRadius: 5, background: `${C.qwen}40` }} />
                </div>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    fontFamily: F.bold,
                    fontSize: 26,
                    lineHeight: 1.25,
                    color: C.qwen,
                    opacity: read,
                  }}
                >
                  {c.print}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
