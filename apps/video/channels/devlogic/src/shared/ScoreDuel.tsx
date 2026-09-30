import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, EASE, F, glow, textGlow } from "./theme";

export type DuelEntry = {
  label: string;
  /** `null` — the contender published nothing on this benchmark. */
  value: number | null;
  /** Figure as printed. Defaults to `value.toFixed(1)`. */
  display?: string;
  accent?: string;
  /** Small tag after the name — "open weights", "closed". */
  tag?: string;
  /** Frame the bar starts growing. */
  at?: number;
  /** Drawn before the name — a brand mark. */
  mark?: React.ReactNode;
};

export type DuelGap = {
  /** Indices of the two entries the bracket spans. */
  a: number;
  b: number;
  label: string;
  at?: number;
  color?: string;
};

/**
 * One benchmark, its contenders on one shared scale, and the distance
 * between them.
 *
 * `BarCompare` ranks numbers and has no opinion about any pair of them. A
 * head-to-head is the opposite: the whole claim is one pair and the distance
 * between the two bar ends, so here that distance is drawn as its own object
 * (`gap`) — a tinted span from the shorter bar to the longer one, spanning
 * both rows, with its size named. A contender that did not submit keeps its
 * row as a hatched, empty track: a missing bar that simply disappears reads
 * as a model that was never in the race, and "they did not even report it"
 * is itself the point more often than not.
 *
 * Axes that do not start at zero (Elo ratings) print their floor under the
 * track, so a short bar is never mistaken for a small number.
 */
export const ScoreDuel: React.FC<{
  entries: DuelEntry[];
  /** Benchmark name, drawn above the rows. */
  title?: string;
  /** Mono descriptor next to the title. */
  sub?: string;
  min?: number;
  max?: number;
  /** Unit after each value — "Elo". */
  unit?: string;
  gap?: DuelGap;
  /** Entry that wins the row. The others drop back once `leadAt` passes. */
  lead?: number | null;
  leadAt?: number;
  /** Text in an empty track. */
  noResult?: string;
  width?: number;
  barHeight?: number;
  labelWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  entries,
  title,
  sub,
  min = 0,
  max = 100,
  unit,
  gap,
  lead = null,
  leadAt = 0,
  noResult = "no result",
  width = 1560,
  barHeight = 64,
  labelWidth = 380,
  accent = C.neon,
  delay = 0,
  stagger = 10,
  style,
}) => {
  const frame = useCurrentFrame();
  const valueWidth = 230;
  const trackW = width - labelWidth - valueWidth;
  const rowGap = 38;
  const rowH = barHeight;
  const norm = (v: number) => Math.max(0, Math.min(1, (v - min) / (max - min)));
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const headP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const led = lead !== null && frame >= leadAt;
  const leadP = lead === null ? 0 : interpolate(frame, [leadAt, leadAt + 12], [0, 1], clamp);
  const axis = min !== 0;

  const gapP =
    gap === undefined
      ? 0
      : interpolate(frame, [gap.at ?? 0, (gap.at ?? 0) + 14], [0, 1], { ...clamp, easing: EASE });

  const gapBox = (() => {
    if (!gap) return null;
    const va = entries[gap.a]?.value;
    const vb = entries[gap.b]?.value;
    if (va === null || va === undefined || vb === null || vb === undefined) return null;
    const x1 = norm(Math.min(va, vb)) * trackW;
    const x2 = norm(Math.max(va, vb)) * trackW;
    const top = Math.min(gap.a, gap.b) * (rowH + rowGap) - 10;
    const bottom = Math.max(gap.a, gap.b) * (rowH + rowGap) + rowH + 10;
    const color = gap.color ?? C.danger;
    const labelLeft = x2 / trackW > 0.78;
    return (
      <div
        style={{
          position: "absolute",
          left: labelWidth + x1,
          top,
          width: Math.max(4, x2 - x1),
          height: bottom - top,
          opacity: gapP,
          zIndex: 2,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderLeft: `2px dashed ${color}`,
            borderRight: `2px dashed ${color}`,
            background: `repeating-linear-gradient(135deg, ${color}30 0 8px, ${color}10 8px 16px)`,
            transformOrigin: "left center",
            scale: `${interpolate(gapP, [0, 1], [0.2, 1])} 1`,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "50%",
            ...(labelLeft ? { right: "100%", marginRight: 18 } : { left: "100%", marginLeft: 18 }),
            translate: "0 -50%",
            padding: "10px 22px",
            borderRadius: 10,
            background: C.bgDeep,
            border: `1px solid ${color}`,
            boxShadow: glow(color, 0.6),
            fontFamily: F.bold,
            fontSize: 40,
            color,
            whiteSpace: "nowrap",
            textShadow: textGlow(color, 0.6),
          }}
        >
          {gap.label}
        </div>
      </div>
    );
  })();

  return (
    <div style={{ width, ...style }}>
      {title ? (
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 26,
            marginBottom: 54,
            opacity: headP,
            translate: `0 ${(1 - headP) * 18}px`,
          }}
        >
          <span
            style={{
              fontFamily: F.bold,
              fontSize: 62,
              color: C.white,
              letterSpacing: -0.5,
            }}
          >
            {title}
          </span>
          {sub ? (
            <span
              style={{
                fontFamily: F.mono,
                fontSize: 26,
                color: accent,
                letterSpacing: 2,
                textTransform: "uppercase",
              }}
            >
              {sub}
            </span>
          ) : null}
        </div>
      ) : null}

      <div
        style={{
          position: "relative",
          height: entries.length * rowH + (entries.length - 1) * rowGap + (axis ? 40 : 0),
        }}
      >
        {entries.map((e, i) => {
          const tint = e.accent ?? accent;
          const rowAt = delay + i * stagger;
          const rowP = interpolate(frame, [rowAt, rowAt + 12], [0, 1], { ...clamp, easing: EASE });
          const growAt = e.at ?? rowAt + 8;
          const grow = interpolate(frame, [growAt, growAt + 22], [0, 1], { ...clamp, easing: EASE });
          const isLead = led && lead === i;
          const back = lead !== null && lead !== i ? 1 - leadP * 0.5 : 1;
          const top = i * (rowH + rowGap);

          return (
            <div
              key={e.label}
              style={{
                position: "absolute",
                left: 0,
                top,
                width,
                height: rowH,
                display: "flex",
                alignItems: "center",
                opacity: rowP * back,
                translate: `0 ${(1 - rowP) * 16}px`,
              }}
            >
              <div
                style={{
                  width: labelWidth,
                  paddingRight: 28,
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                }}
              >
                {e.mark}
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 36,
                    color: isLead ? C.white : tint,
                    textShadow: isLead ? textGlow(tint, 0.9) : "none",
                    whiteSpace: "nowrap",
                  }}
                >
                  {e.label}
                </span>
                {e.tag ? (
                  <span
                    style={{
                      fontFamily: F.mono,
                      fontSize: 20,
                      color: C.gray,
                      letterSpacing: 2,
                      textTransform: "uppercase",
                    }}
                  >
                    {e.tag}
                  </span>
                ) : null}
                </div>
              </div>

              <div
                style={{
                  position: "relative",
                  width: trackW,
                  height: rowH,
                  borderRadius: 10,
                  background: `${C.panel}88`,
                  border: `1px solid ${C.panel}`,
                  overflow: "hidden",
                }}
              >
                {e.value === null ? (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      alignItems: "center",
                      paddingLeft: 28,
                      background: `repeating-linear-gradient(135deg, ${C.gray}18 0 10px, transparent 10px 20px)`,
                      opacity: grow,
                      fontFamily: F.mono,
                      fontSize: 24,
                      letterSpacing: 3,
                      color: C.gray,
                      textTransform: "uppercase",
                    }}
                  >
                    {noResult}
                  </div>
                ) : (
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      bottom: 0,
                      width: norm(e.value) * trackW,
                      borderRadius: 10,
                      background: `linear-gradient(90deg, ${tint}55, ${tint})`,
                      boxShadow: isLead ? glow(tint, 1.1) : "none",
                      transformOrigin: "left center",
                      scale: `${grow} 1`,
                    }}
                  />
                )}
              </div>

              <div
                style={{
                  width: valueWidth,
                  paddingLeft: 30,
                  display: "flex",
                  alignItems: "baseline",
                  gap: 10,
                  opacity: interpolate(grow, [0.55, 1], [0, 1], clamp),
                }}
              >
                <span
                  style={{
                    fontFamily: F.bold,
                    fontSize: 54,
                    color: e.value === null ? C.gray : isLead ? tint : C.white,
                    textShadow: isLead ? textGlow(tint, 1) : "none",
                  }}
                >
                  {e.value === null ? "—" : e.display ?? e.value.toFixed(1)}
                </span>
                {unit && e.value !== null ? (
                  <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray }}>{unit}</span>
                ) : null}
              </div>
            </div>
          );
        })}

        {axis ? (
          <div
            style={{
              position: "absolute",
              left: labelWidth,
              width: trackW,
              top: entries.length * rowH + (entries.length - 1) * rowGap + 10,
              display: "flex",
              justifyContent: "space-between",
              fontFamily: F.mono,
              fontSize: 20,
              color: C.gray,
              opacity: headP,
            }}
          >
            <span>{min.toLocaleString("en-US")}</span>
            <span>{max.toLocaleString("en-US")}</span>
          </div>
        ) : null}

        {gapBox}
      </div>
    </div>
  );
};
