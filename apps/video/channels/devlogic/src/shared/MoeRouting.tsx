import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { C, EASE, F, glow } from "./theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** `k` distinct expert indices out of `n`, the same on every render. */
const pick = (n: number, k: number, key: string) => {
  const out: number[] = [];
  let j = 0;
  while (out.length < Math.min(k, n)) {
    const v = Math.floor(random(`${key}-${j}`) * n);
    if (!out.includes(v)) out.push(v);
    j += 1;
  }
  return out;
};

/**
 * One mixture-of-experts layer doing its job: a token arrives, a router
 * scores it, and wires go out to exactly `k` of the `experts` cells — the
 * rest of the layer stays dark. With `rerouteEvery` a new token arrives every
 * so many frames and lights a different `k`, which is the part a static
 * diagram cannot say: every expert gets used, just never all at once.
 *
 * `ExpertGrid` is the residency picture (which weights sit in memory), and
 * `TopKGate` is a scored list where the losers' scores matter. Here nothing is
 * scored on screen and nothing is parked; it is routing, drawn as wires.
 */
export const MoeLayer: React.FC<{
  experts?: number;
  cols?: number;
  k?: number;
  routeAt?: number;
  rerouteEvery?: number;
  /** Token labels, one per routing round, cycled. */
  tokens?: string[];
  routerLabel?: string;
  label?: string;
  sub?: string;
  cell?: number;
  gap?: number;
  width?: number;
  accent?: string;
  seed?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  experts = 64,
  cols = 8,
  k = 4,
  routeAt = 30,
  rerouteEvery,
  tokens = ["token"],
  routerLabel = "router",
  label,
  sub,
  cell = 54,
  gap = 10,
  width = 1400,
  accent = C.neon,
  seed = "moe",
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const rows = Math.ceil(experts / cols);
  const gridW = cols * cell + (cols - 1) * gap;
  const gridH = rows * cell + (rows - 1) * gap;
  const gx0 = width - gridW;
  const ry = gridH / 2;
  const rr = 58;
  const rx = gx0 - 300;
  const tokenW = 220;

  const round = rerouteEvery ? Math.max(0, Math.floor((frame - routeAt) / rerouteEvery)) : 0;
  const roundStart = routeAt + round * (rerouteEvery ?? 0);
  const routed = frame >= routeAt;
  const lit = routed ? pick(experts, k, `${seed}-${round}`) : [];
  const wire = routed ? interpolate(frame - roundStart, [0, 10], [0, 1], { ...clamp, easing: EASE }) : 0;
  const inP = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const tokenIn = rerouteEvery
    ? interpolate(frame - roundStart, [-8, 0], [0, 1], clamp)
    : interpolate(frame, [routeAt - 10, routeAt], [0, 1], clamp);

  const centre = (i: number) => ({
    x: gx0 + (i % cols) * (cell + gap) + cell / 2,
    y: Math.floor(i / cols) * (cell + gap) + cell / 2,
  });

  return (
    <div style={{ position: "relative", width, height: gridH + (label ? 130 : 0), opacity: inP, ...style }}>
      <svg width={width} height={gridH} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <line
          x1={tokenW}
          y1={ry}
          x2={rx - rr}
          y2={ry}
          stroke={routed ? accent : `${C.gray}55`}
          strokeWidth={3}
          strokeDasharray="10 8"
          strokeDashoffset={-frame * 1.5}
        />
        {lit.map((i) => {
          const c = centre(i);
          const x2 = rx + rr + (c.x - rx - rr) * wire;
          const y2 = ry + (c.y - ry) * wire;
          return (
            <line
              key={i}
              x1={rx + rr}
              y1={ry}
              x2={x2}
              y2={y2}
              stroke={accent}
              strokeWidth={3}
              opacity={0.85}
              style={{ filter: `drop-shadow(0 0 6px ${accent})` }}
            />
          );
        })}
      </svg>

      {/* token */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: ry,
          width: tokenW - 20,
          translate: "0 -50%",
          padding: "16px 0",
          borderRadius: 14,
          textAlign: "center",
          background: `${C.panel}ee`,
          border: `1.5px solid ${C.white}88`,
          fontFamily: F.mono,
          fontSize: 32,
          color: C.white,
          opacity: 0.3 + tokenIn * 0.7,
        }}
      >
        {tokens[round % tokens.length]}
      </div>

      {/* router */}
      <div
        style={{
          position: "absolute",
          left: rx - rr,
          top: ry - rr,
          width: rr * 2,
          height: rr * 2,
          borderRadius: "50%",
          border: `2.5px solid ${accent}`,
          background: C.bgDeep,
          boxShadow: routed ? glow(accent, 0.6 + wire * 0.6) : "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ width: 22, height: 22, rotate: "45deg", background: accent, borderRadius: 4 }} />
      </div>
      <div
        style={{
          position: "absolute",
          left: rx - 100,
          width: 200,
          top: ry + rr + 16,
          textAlign: "center",
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 4,
          color: accent,
          textTransform: "uppercase",
        }}
      >
        {routerLabel}
      </div>

      {/* experts */}
      {Array.from({ length: experts }, (_, i) => {
        const c = centre(i);
        const at = delay + ((i * 11) % experts) * 0.35;
        const e = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: EASE });
        const on = lit.includes(i) && wire > 0.6;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: c.x - cell / 2,
              top: c.y - cell / 2,
              width: cell,
              height: cell,
              borderRadius: cell * 0.2,
              background: on ? `${accent}e6` : `${C.panel}cc`,
              border: `1.5px solid ${on ? accent : `${C.gray}40`}`,
              boxShadow: on ? glow(accent, 1.1) : "none",
              opacity: e * (routed && !on ? 0.55 : 1),
            }}
          />
        );
      })}

      {label ? (
        <div
          style={{
            position: "absolute",
            left: gx0,
            width: gridW,
            top: gridH + 34,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span style={{ fontFamily: F.bold, fontSize: 44, color: C.white, whiteSpace: "nowrap" }}>{label}</span>
          {sub ? (
            <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 3 }}>{sub}</span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};

/**
 * The same layer, `layers` deep: one thin row per layer, `k` lit segments in
 * each, revealed by a scan running top to bottom as a token would pass
 * through. `sleepAt` drops every unlit segment further into the dark, so the
 * share that is actually working is the only thing left on screen.
 */
export const MoeDepth: React.FC<{
  layers?: number;
  experts?: number;
  k?: number;
  scanAt?: number;
  scanOver?: number;
  sleepAt?: number;
  rowHeight?: number;
  rowGap?: number;
  width?: number;
  label?: string;
  accent?: string;
  seed?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  layers = 40,
  experts = 64,
  k = 4,
  scanAt = 0,
  scanOver = 50,
  sleepAt,
  rowHeight = 11,
  rowGap = 4,
  width = 1400,
  label,
  accent = C.neon,
  seed = "depth",
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const inP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const sleep =
    sleepAt === undefined ? 0 : interpolate(frame, [sleepAt, sleepAt + 20], [0, 1], { ...clamp, easing: EASE });
  const segGap = 3;
  const labelW = 70;
  const trackW = width - labelW;
  const segW = (trackW - (experts - 1) * segGap) / experts;
  const h = layers * (rowHeight + rowGap) - rowGap;
  const scanY = interpolate(frame, [scanAt, scanAt + scanOver], [0, h], clamp);
  const scanning = frame >= scanAt && frame <= scanAt + scanOver + 6;

  return (
    <div style={{ position: "relative", width, height: h + (label ? 90 : 0), opacity: inP, ...style }}>
      {Array.from({ length: layers }, (_, l) => {
        const y = l * (rowHeight + rowGap);
        const reached = scanY >= y;
        const lit = pick(experts, k, `${seed}-${l}`);
        const showNum = l === 0 || l === layers - 1 || (l + 1) % 10 === 0;
        return (
          <div key={l} style={{ position: "absolute", left: 0, top: y, height: rowHeight, width }}>
            {showNum ? (
              <span
                style={{
                  position: "absolute",
                  left: 0,
                  top: rowHeight / 2,
                  translate: "0 -50%",
                  fontFamily: F.mono,
                  fontSize: 18,
                  color: C.gray,
                }}
              >
                {l + 1}
              </span>
            ) : null}
            {Array.from({ length: experts }, (_, i) => {
              const on = reached && lit.includes(i);
              return (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    left: labelW + i * (segW + segGap),
                    top: 0,
                    width: segW,
                    height: rowHeight,
                    borderRadius: 2,
                    background: on ? accent : C.gray,
                    boxShadow: on ? `0 0 8px ${accent}` : "none",
                    opacity: on ? 1 : (reached ? 0.2 : 0.1) * (1 - sleep * 0.7),
                  }}
                />
              );
            })}
          </div>
        );
      })}
      {scanning ? (
        <div
          style={{
            position: "absolute",
            left: labelW - 10,
            right: -10,
            top: scanY - 1,
            height: 3,
            background: C.white,
            boxShadow: glow(C.white, 1),
          }}
        />
      ) : null}
      {label ? (
        <div
          style={{
            position: "absolute",
            left: labelW,
            right: 0,
            top: h + 30,
            textAlign: "center",
            fontFamily: F.mono,
            fontSize: 26,
            letterSpacing: 4,
            color: C.gray,
            textTransform: "uppercase",
          }}
        >
          {label}
        </div>
      ) : null}
    </div>
  );
};
