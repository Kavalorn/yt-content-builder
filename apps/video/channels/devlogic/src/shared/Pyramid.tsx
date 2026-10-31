import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type PyramidLevel = {
  label: string;
  sub?: string;
  /** Tag outside the right edge of the level — who owns it, what it costs. */
  tag?: string;
  tagIcon?: IconName;
  accent?: string;
  /** Frame the level lands. */
  at?: number;
  /** Frame the level is knocked out: it falls away and leaves a dashed outline. */
  dropAt?: number;
  /** Text inside the dashed outline once the level is gone. */
  goneLabel?: string;
};

/**
 * A hierarchy drawn as a real pyramid: a wide base, a narrow peak, every
 * level a trapezoid cut from one triangle — so the volume each level carries
 * is visible as area (tiered incident models, the test pyramid, Maslow).
 *
 * `StepLadder` is progression over time and `Funnel` is a population
 * narrowing as it falls through; a pyramid is *support* — every level stands
 * on the ones below it. That is why `dropAt` exists: knocking a lower level
 * out leaves the levels above it floating over a dashed hole that keeps its
 * name, which is the whole argument when a story says "the foundation is
 * gone". `levels[0]` is the base.
 */
export const Pyramid: React.FC<{
  levels: PyramidLevel[];
  width?: number;
  height?: number;
  gap?: number;
  /** Width of the peak as a share of the base, so the top level has room for a label. */
  apex?: number;
  focus?: number | null;
  focusAt?: number;
  tagWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  levels,
  width = 980,
  height = 640,
  gap = 12,
  apex = 0.22,
  focus = null,
  focusAt = 0,
  tagWidth = 420,
  accent = C.neon,
  delay = 0,
  stagger = 10,
  style,
}) => {
  const frame = useCurrentFrame();
  const n = levels.length;
  const h = (height - gap * (n - 1)) / n;
  // Half-width at a given y (0 = top of the drawing).
  const half = (y: number) => (width / 2) * (apex + (1 - apex) * (y / height));
  const cx = width / 2;
  const ramp = (from: number, len: number) =>
    interpolate(frame, [from, from + len], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
  const focusK = focus === null ? 0 : ramp(focusAt, 16);

  return (
    <div style={{ position: "relative", width: width + tagWidth, height, ...style }}>
      {levels.map((lv, i) => {
        // Base first in the data, but drawn from the bottom up.
        const yTop = height - (i + 1) * h - i * gap;
        const yBot = yTop + h;
        const tTop = half(yTop);
        const tBot = half(yBot);
        const color = lv.accent ?? accent;
        const enter = ramp(lv.at ?? delay + i * stagger, 18);
        const drop = lv.dropAt === undefined ? 0 : ramp(lv.dropAt, 22);
        const isFocus = focus === i;
        const dim = focus === null || isFocus ? 1 : 1 - 0.45 * focusK;
        const pts = `${cx - tBot},${yBot} ${cx + tBot},${yBot} ${cx + tTop},${yTop} ${cx - tTop},${yTop}`;
        const fall = drop * 220;

        return (
          <React.Fragment key={i}>
            {/* The hole a knocked-out level leaves behind. */}
            {drop > 0 ? (
              <svg
                width={width}
                height={height}
                style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: drop }}
              >
                <polygon points={pts} fill="none" stroke={C.gray} strokeOpacity={0.6} strokeWidth={2} strokeDasharray="10 9" />
              </svg>
            ) : null}
            {drop > 0 && lv.goneLabel ? (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  width,
                  top: yTop,
                  height: h,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: F.mono,
                  fontSize: 26,
                  letterSpacing: 3,
                  color: C.gray,
                  textTransform: "uppercase",
                  opacity: interpolate(drop, [0.6, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
                }}
              >
                {lv.goneLabel}
              </div>
            ) : null}

            <div
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width: width + tagWidth,
                height,
                opacity: enter * dim * (1 - drop),
                transform: `translateY(${(1 - enter) * 30 + fall}px)`,
              }}
            >
              <svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
                <polygon
                  points={pts}
                  fill={color}
                  fillOpacity={isFocus ? 0.18 + 0.14 * focusK : 0.14}
                  stroke={color}
                  strokeOpacity={0.9}
                  strokeWidth={isFocus ? 3 : 2}
                  style={{ filter: isFocus && focusK > 0 ? `drop-shadow(0 0 ${16 * focusK}px ${color})` : undefined }}
                />
              </svg>
              <div
                style={{
                  position: "absolute",
                  left: cx - tTop,
                  width: tTop * 2,
                  top: yTop,
                  height: h,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                }}
              >
                <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white, whiteSpace: "nowrap" }}>{lv.label}</div>
                {lv.sub ? (
                  <div style={{ fontFamily: F.regular, fontSize: 24, color: C.gray, marginTop: 4, whiteSpace: "nowrap" }}>
                    {lv.sub}
                  </div>
                ) : null}
              </div>
              {lv.tag ? (
                <div
                  style={{
                    position: "absolute",
                    left: cx + (tTop + tBot) / 2 + 36,
                    top: yTop + h / 2,
                    transform: "translateY(-50%)",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "12px 20px",
                    borderRadius: 999,
                    border: `1.5px solid ${color}88`,
                    background: `${C.bg}cc`,
                    boxShadow: isFocus ? glow(color, focusK) : undefined,
                    fontFamily: F.mono,
                    fontSize: 24,
                    color: C.white,
                    whiteSpace: "nowrap",
                  }}
                >
                  {lv.tagIcon ? <Icon name={lv.tagIcon} size={28} color={color} /> : null}
                  {lv.tag}
                </div>
              ) : null}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
