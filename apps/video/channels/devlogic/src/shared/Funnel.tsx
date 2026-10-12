import React, { useId } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, EASE_IO, F, textGlow } from "./theme";

export type FunnelBand = {
  /** Big figure in the label column ("6B"). */
  value?: string;
  /** What the layer is ("free chatbots"). */
  label?: string;
  /** Mono line under the label. */
  sub?: string;
  icon?: IconName;
  accent?: string;
  /** Frame the band itself appears. Defaults to `delay + i * stagger`. */
  at?: number;
  /** Frame its label appears. Defaults to the band's own `at`. */
  labelAt?: number;
  /** Frame the `sub` line appears, when it lands later than the label. */
  subAt?: number;
};

export type FunnelMarker = {
  label: string;
  /** Where the pin sits over time. `band` may be fractional (between two). */
  stops: { band: number; at: number }[];
  accent?: string;
};

export type FunnelBracket = {
  from: number;
  to: number;
  label: string;
  sub?: string;
  at?: number;
  color?: string;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Small deterministic hash → 0…1, so particles are identical on every render. */
const rnd = (i: number, k: number) => {
  const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * A population narrowing through layers, drawn as an actual funnel: wide
 * mouth, sharp neck, one band per layer, top to bottom.
 *
 * `StepLadder` climbs, `LayerStack` is a cross-section of equal-width slabs and
 * `BarCompare` lines quantities up side by side — none of them carries the one
 * claim a funnel makes, which is that every layer is *inside* the one above
 * it and that almost nobody reaches the bottom. Here the width is the
 * argument: the profile follows `(1 − depth)^curve`, so raising `curve`
 * (`curveFrom` → `curve` at `curveAt`) visibly tightens the neck, and `flow`
 * pours particles in at the mouth that stop at each layer in the proportions
 * of `survive`.
 *
 * Everything a narration does with a funnel is a prop: `focus` lights layers,
 * `bracket` names a span of them, `fog` hides the lower ones ("from up there
 * this looks like all there is"), `marker` is a "you are here" pin that walks
 * between layers, and `pull` drags the lower layers away from the rest, the
 * neck stretching dashed behind them. Labels live in a column to the right so
 * even the needle-thin bottom layer gets a readable figure.
 */
export const Funnel: React.FC<{
  bands: FunnelBand[];
  /** Width of the funnel mouth, in px. */
  width?: number;
  height?: number;
  /** Bottom width as a fraction of the mouth. */
  neck?: number;
  /** Profile exponent: 1 = straight cone, higher = a sharper flare. */
  curve?: number;
  curveFrom?: number;
  curveAt?: number;
  curveDuration?: number;
  gap?: number;
  focus?: number | number[] | null;
  focusAt?: number;
  /** Opacity factor of the layers that are not focused. */
  dimOthers?: number;
  /** Layers from `from` down fade out, leaving only a dashed ghost outline. */
  fog?: { from: number; at: number };
  bracket?: FunnelBracket;
  /** One pin, or several at different depths. */
  marker?: FunnelMarker | FunnelMarker[];
  /** Layers from `from` down slide `amount` px further down at `at`. */
  pull?: { from: number; amount: number; at: number; duration?: number; label?: string };
  flow?: boolean;
  flowAt?: number;
  /** Share of particles that reach each layer; `survive[0]` is the mouth. */
  survive?: number[];
  particles?: number;
  /** Room on the left for `bracket` and `marker`. */
  gutter?: number;
  labelWidth?: number;
  showLabels?: boolean;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  bands,
  width = 960,
  height = 700,
  neck = 0.05,
  curve = 2,
  curveFrom,
  curveAt = 0,
  curveDuration = 36,
  gap = 12,
  focus = null,
  focusAt = 0,
  dimOthers = 0.28,
  fog,
  bracket,
  marker,
  pull,
  flow = false,
  flowAt = 0,
  survive,
  particles = 70,
  gutter = 300,
  labelWidth = 440,
  showLabels = true,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const n = bands.length;
  const bh = (height - gap * (n - 1)) / n;
  const k =
    curveFrom === undefined
      ? curve
      : interpolate(frame, [curveAt, curveAt + curveDuration], [curveFrom, curve], {
          ...clamp,
          easing: EASE_IO,
        });
  const cx = gutter + width / 2;
  const widthAt = (y: number) =>
    width * (neck + (1 - neck) * Math.pow(Math.max(0, 1 - y / height), k));
  const top = (i: number) => i * (bh + gap);
  const centre = (b: number) => b * (bh + gap) + bh / 2;

  const pullE = pull
    ? interpolate(frame, [pull.at, pull.at + (pull.duration ?? 40)], [0, 1], {
        ...clamp,
        easing: EASE_IO,
      })
    : 0;
  const shift = (i: number) => (pull && i >= pull.from ? pull.amount * pullE : 0);

  const focused = focus === null ? [] : Array.isArray(focus) ? focus : [focus];
  const focusE =
    focused.length === 0
      ? 0
      : interpolate(frame, [focusAt, focusAt + 14], [0, 1], { ...clamp, easing: EASE });
  const fogE = fog
    ? interpolate(frame, [fog.at, fog.at + 26], [0, 1], { ...clamp, easing: EASE_IO })
    : 0;

  const bandAt = (i: number) => bands[i].at ?? delay + i * stagger;
  const appear = (i: number) =>
    interpolate(frame, [bandAt(i), bandAt(i) + 16], [0, 1], { ...clamp, easing: EASE });
  const lit = (i: number) => {
    const isFocus = focused.includes(i);
    const dim = isFocus ? 1 : 1 - (1 - dimOthers) * focusE;
    const fogged = fog && i >= fog.from ? 1 - 0.92 * fogE : 1;
    return dim * fogged;
  };
  const colorOf = (i: number) => bands[i].accent ?? accent;

  const bandPath = (i: number) => {
    const y0 = top(i);
    const y1 = y0 + bh;
    const steps = 10;
    const left: string[] = [];
    const right: string[] = [];
    for (let s = 0; s <= steps; s++) {
      const y = y0 + ((y1 - y0) * s) / steps;
      const w = widthAt(y) / 2;
      left.push(`${(cx - w).toFixed(1)},${y.toFixed(1)}`);
      right.unshift(`${(cx + w).toFixed(1)},${y.toFixed(1)}`);
    }
    return `M${left.join(" L")} L${right.join(" L")} Z`;
  };

  const svgH = height + (pull?.amount ?? 0);
  const totalW = gutter + width + labelWidth;
  const labelX = gutter + width + 40;

  // ── particles ──────────────────────────────────────────────────────────
  const share = survive ?? bands.map((_, i) => Math.pow(0.35, i));
  const flowE = flow ? interpolate(frame, [flowAt, flowAt + 20], [0, 1], clamp) : 0;
  const dots: React.ReactNode[] = [];
  if (flow && frame >= flowAt) {
    for (let p = 0; p < particles; p++) {
      const r = rnd(p, 1);
      let deepest = 0;
      for (let b = 0; b < n; b++) if (r < share[b]) deepest = b;
      const stopY = deepest === n - 1 ? height - 4 : top(deepest) + bh * (0.55 + 0.4 * rnd(p, 2));
      const period = 120 + 70 * rnd(p, 3);
      const local = frame - flowAt - rnd(p, 4) * period;
      if (local < 0) continue;
      const y = ((local / period) % 1) * height;
      if (y > stopY) continue;
      const fade = interpolate(y, [stopY - 40, stopY], [1, 0], clamp);
      const band = Math.min(n - 1, Math.floor(y / (bh + gap)));
      const u = (rnd(p, 5) * 2 - 1) * 0.8;
      const x = cx + (u * widthAt(y)) / 2;
      const deep = band === n - 1;
      dots.push(
        <circle
          key={p}
          cx={x}
          cy={y + shift(band)}
          r={deep ? 5 : 3.6}
          fill={deep ? C.white : colorOf(band)}
          opacity={fade * flowE * lit(band) * (deep ? 1 : 0.85)}
          style={deep ? { filter: `drop-shadow(0 0 8px ${accent})` } : undefined}
        />,
      );
    }
  }

  // ── marker positions ───────────────────────────────────────────────────
  const pins = (marker === undefined ? [] : Array.isArray(marker) ? marker : [marker])
    .filter((m) => m.stops.length > 0)
    .map((m) => {
      let band = m.stops[0].band;
      for (let s = 1; s < m.stops.length; s++) {
        const st = m.stops[s];
        band = interpolate(frame, [st.at, st.at + 26], [band, st.band], { ...clamp, easing: EASE_IO });
      }
      return {
        label: m.label,
        e: interpolate(frame, [m.stops[0].at, m.stops[0].at + 14], [0, 1], { ...clamp, easing: EASE }),
        y: centre(band) + shift(Math.round(band)),
        edge: cx - widthAt(centre(band)) / 2,
        color: m.accent ?? C.white,
      };
    })
    .filter((p) => p.e > 0);

  const bracketE = bracket
    ? interpolate(frame, [bracket.at ?? 0, (bracket.at ?? 0) + 18], [0, 1], {
        ...clamp,
        easing: EASE,
      })
    : 0;

  return (
    <div style={{ position: "relative", width: totalW, height: svgH, ...style }}>
      <svg width={totalW} height={svgH} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <defs>
          {bands.map((_, i) => (
            <linearGradient key={i} id={`${uid}g${i}`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor={colorOf(i)} stopOpacity={0.6} />
              <stop offset="50%" stopColor={colorOf(i)} stopOpacity={0.14} />
              <stop offset="100%" stopColor={colorOf(i)} stopOpacity={0.6} />
            </linearGradient>
          ))}
        </defs>

        {/* stretched neck behind layers that were pulled away */}
        {pull && pullE > 0 && pull.from > 0 ? (
          <g opacity={pullE * 0.7}>
            {[-1, 1].map((side) => {
              const yA = top(pull.from - 1) + bh;
              const yB = top(pull.from) + shift(pull.from);
              return (
                <line
                  key={side}
                  x1={cx + (side * widthAt(yA)) / 2}
                  y1={yA}
                  x2={cx + (side * widthAt(top(pull.from))) / 2}
                  y2={yB}
                  stroke={C.gray}
                  strokeWidth={2}
                  strokeDasharray="6 8"
                />
              );
            })}
          </g>
        ) : null}

        {bands.map((b, i) => {
          const e = appear(i);
          if (e <= 0) return null;
          const sx = 0.72 + 0.28 * e;
          const isFocus = focused.includes(i);
          const fillBoost = isFocus ? focusE : 0;
          return (
            <g
              key={i}
              opacity={e}
              transform={`translate(0 ${shift(i)}) translate(${cx} 0) scale(${sx} 1) translate(${-cx} 0)`}
            >
              <path
                d={bandPath(i)}
                fill={`url(#${uid}g${i})`}
                opacity={lit(i) * (0.75 + 0.25 * fillBoost)}
                stroke={colorOf(i)}
                strokeWidth={2 + fillBoost}
                strokeOpacity={0.85}
                style={
                  isFocus && focusE > 0
                    ? { filter: `drop-shadow(0 0 ${18 * focusE}px ${colorOf(i)})` }
                    : undefined
                }
              />
              {fog && i >= fog.from && fogE > 0 ? (
                <path
                  d={bandPath(i)}
                  fill="none"
                  stroke={C.gray}
                  strokeWidth={1.5}
                  strokeDasharray="7 9"
                  opacity={0.45 * fogE}
                />
              ) : null}
              {showLabels && (b.value || b.label) ? (
                <line
                  x1={cx + widthAt(centre(i)) / 2 + 12}
                  y1={centre(i)}
                  x2={labelX - 16}
                  y2={centre(i)}
                  stroke={colorOf(i)}
                  strokeWidth={1.5}
                  strokeDasharray="4 6"
                  opacity={
                    0.6 *
                    lit(i) *
                    interpolate(frame, [b.labelAt ?? bandAt(i), (b.labelAt ?? bandAt(i)) + 14], [0, 1], clamp)
                  }
                />
              ) : null}
            </g>
          );
        })}

        {dots}

        {bracket && bracketE > 0 ? (
          <g opacity={bracketE} stroke={bracket.color ?? accent} strokeWidth={2.5}>
            <line
              x1={gutter - 30}
              x2={gutter - 30}
              y1={top(bracket.from) + shift(bracket.from)}
              y2={top(bracket.from) + shift(bracket.from) + (top(bracket.to) + bh - top(bracket.from)) * bracketE}
            />
            <line x1={gutter - 30} x2={gutter - 12} y1={top(bracket.from) + shift(bracket.from)} y2={top(bracket.from) + shift(bracket.from)} />
            <line x1={gutter - 30} x2={gutter - 12} y1={top(bracket.to) + bh + shift(bracket.to)} y2={top(bracket.to) + bh + shift(bracket.to)} />
          </g>
        ) : null}

        {pins.map((p, i) => (
          <g key={i} opacity={p.e}>
            <line x1={gutter - 34} x2={p.edge - 10} y1={p.y} y2={p.y} stroke={p.color} strokeWidth={2.5} />
            <circle cx={p.edge - 4} cy={p.y} r={8} fill={p.color} style={{ filter: `drop-shadow(0 0 10px ${p.color})` }} />
          </g>
        ))}
      </svg>

      {showLabels
        ? bands.map((b, i) => {
            if (!b.value && !b.label) return null;
            const at = b.labelAt ?? bandAt(i);
            const e = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
            if (e <= 0) return null;
            const isFocus = focused.includes(i) && focusE > 0;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: labelX,
                  top: centre(i) + shift(i),
                  width: labelWidth - 40,
                  transform: `translateY(calc(-50% + ${(1 - e) * 14}px))`,
                  opacity: e * Math.max(0.25, lit(i)),
                  display: "flex",
                  gap: 18,
                  alignItems: "stretch",
                }}
              >
                <div style={{ width: 4, borderRadius: 2, background: colorOf(i) }} />
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    {b.icon ? <Icon name={b.icon} size={40} color={colorOf(i)} strokeWidth={1.8} /> : null}
                    {b.value ? (
                      <span
                        style={{
                          fontFamily: F.bold,
                          fontSize: 50,
                          lineHeight: 1,
                          color: C.white,
                          textShadow: isFocus ? textGlow(colorOf(i), 0.9) : "none",
                        }}
                      >
                        {b.value}
                      </span>
                    ) : null}
                  </div>
                  {b.label ? (
                    <span style={{ fontFamily: F.regular, fontSize: 26, color: C.white, opacity: 0.92 }}>
                      {b.label}
                    </span>
                  ) : null}
                  {b.sub ? (
                    <span
                      style={{
                        fontFamily: F.mono,
                        fontSize: 18,
                        letterSpacing: 1.5,
                        color: C.gray,
                        opacity:
                          b.subAt === undefined
                            ? 1
                            : interpolate(frame, [b.subAt, b.subAt + 14], [0, 1], clamp),
                      }}
                    >
                      {b.sub}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })
        : null}

      {bracket && bracketE > 0 ? (
        <div
          style={{
            position: "absolute",
            right: totalW - gutter + 50,
            top: (top(bracket.from) + top(bracket.to) + bh) / 2 + shift(bracket.from),
            transform: "translateY(-50%)",
            textAlign: "right",
            opacity: bracketE,
            width: gutter - 60,
          }}
        >
          <div style={{ fontFamily: F.bold, fontSize: 64, lineHeight: 1, color: bracket.color ?? accent, textShadow: textGlow(bracket.color ?? accent, 0.8) }}>
            {bracket.label}
          </div>
          {bracket.sub ? (
            <div style={{ marginTop: 10, fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
              {bracket.sub}
            </div>
          ) : null}
        </div>
      ) : null}

      {pins.map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            right: totalW - gutter + 44,
            top: p.y,
            transform: "translateY(-50%)",
            opacity: p.e,
            padding: "10px 20px",
            borderRadius: 999,
            border: `2px solid ${p.color}`,
            background: "rgba(26, 30, 35, 0.92)",
            fontFamily: F.bold,
            fontSize: 26,
            color: p.color,
            whiteSpace: "nowrap",
          }}
        >
          {p.label}
        </div>
      ))}

      {pull?.label && pullE > 0 ? (
        <div
          style={{
            position: "absolute",
            left: cx + 40,
            top: top(pull.from) - gap / 2 + (pull.amount * pullE) / 2,
            transform: "translateY(-50%)",
            opacity: pullE,
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: C.gray,
            whiteSpace: "nowrap",
          }}
        >
          {pull.label}
        </div>
      ) : null}
    </div>
  );
};
