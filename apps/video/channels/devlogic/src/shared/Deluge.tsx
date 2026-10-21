import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow } from "./theme";

/**
 * A flood arriving from every direction at once, and which of the systems it
 * lands on were made ready before it came.
 *
 * `Perimeter` has one boundary with two sides and a handful of named packets;
 * `CanaryPings` draws hits flowing *out* to one token. Neither says "it was
 * coming anyway, from everywhere, and the only question was who got ready
 * first". Here the systems sit in a block in the middle, `secured` ones raise
 * a shield one by one from `secureAt`, and from `waveAt` the incoming dots
 * thicken over `waveOver` frames from all edges. A dot that lands on a
 * shielded system rings off it; one that lands on an open system turns it red
 * and it stays red — the danger is never shown as avoided, only as met.
 */
export const Deluge: React.FC<{
  nodes?: number;
  cols?: number;
  /** Indices of the systems that get hardened, in the order they do. */
  secured?: number[];
  secureAt?: number;
  secureEvery?: number;
  waveAt?: number;
  waveOver?: number;
  count?: number;
  travel?: number;
  waveLabel?: string;
  waveLabelAt?: number;
  securedLabel?: string;
  breachedLabel?: string;
  width?: number;
  height?: number;
  accent?: string;
  threatColor?: string;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  nodes = 12,
  cols = 4,
  secured = [],
  secureAt = 30,
  secureEvery = 8,
  waveAt = 90,
  waveOver = 150,
  count = 140,
  travel = 34,
  waveLabel,
  waveLabelAt,
  securedLabel = "ready first",
  breachedLabel = "caught open",
  width = 1500,
  height = 720,
  accent = C.teal,
  threatColor = C.danger,
  seed = 7,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });

  const rows = Math.ceil(nodes / cols);
  const tileW = 132;
  const tileH = 104;
  const gap = 34;
  const gridW = cols * tileW + (cols - 1) * gap;
  const gridH = rows * tileH + (rows - 1) * gap;
  const gx = (width - gridW) / 2;
  const gy = (height - gridH) / 2 - 20;
  const center = (i: number) => ({
    x: gx + (i % cols) * (tileW + gap) + tileW / 2,
    y: gy + Math.floor(i / cols) * (tileH + gap) + tileH / 2,
  });

  const securedAt = new Map<number, number>();
  secured.forEach((n, k) => securedAt.set(n, secureAt + k * secureEvery));

  const drops = Array.from({ length: count }, (_, i) => {
    const angle = random(`${seed}-a-${i}`) * Math.PI * 2;
    const target = Math.floor(random(`${seed}-t-${i}`) * nodes);
    const arrive = waveAt + travel + waveOver * Math.sqrt(random(`${seed}-w-${i}`));
    const c = center(target);
    const sx = width / 2 + Math.cos(angle) * (width / 2 + 80);
    const sy = height / 2 + Math.sin(angle) * (height / 2 + 80);
    const sAt = securedAt.get(target);
    return { target, arrive, sx, sy, c, blocked: sAt !== undefined && sAt <= arrive };
  });

  const breachedAt = new Map<number, number>();
  drops.forEach((d) => {
    if (d.blocked) return;
    const prev = breachedAt.get(d.target);
    if (prev === undefined || d.arrive < prev) breachedAt.set(d.target, d.arrive);
  });

  const securedNow = secured.filter((n) => (securedAt.get(n) ?? Infinity) <= frame).length;
  const breachedNow = Array.from(breachedAt.values()).filter((t) => t <= frame).length;
  const labelIn =
    waveLabelAt === undefined
      ? 0
      : interpolate(frame, [waveLabelAt, waveLabelAt + 16], [0, 1], { ...clamp, easing: EASE });

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: 24 }}>
        <svg width={width} height={height} style={{ position: "absolute", inset: 0 }}>
          {drops.map((d, i) => {
            const launch = d.arrive - travel;
            if (frame < launch || frame > d.arrive + 16) return null;
            if (frame <= d.arrive) {
              const t = (frame - launch) / travel;
              const t0 = Math.max(0, t - 0.18);
              const x = d.sx + (d.c.x - d.sx) * t;
              const y = d.sy + (d.c.y - d.sy) * t;
              const x0 = d.sx + (d.c.x - d.sx) * t0;
              const y0 = d.sy + (d.c.y - d.sy) * t0;
              return (
                <g key={i}>
                  <line x1={x0} y1={y0} x2={x} y2={y} stroke={threatColor} strokeOpacity={0.35} strokeWidth={3} />
                  <circle cx={x} cy={y} r={5} fill={threatColor} />
                </g>
              );
            }
            const k = (frame - d.arrive) / 16;
            return (
              <circle
                key={i}
                cx={d.c.x}
                cy={d.c.y}
                r={tileW * 0.5 + k * 34}
                fill="none"
                stroke={d.blocked ? accent : threatColor}
                strokeWidth={3}
                strokeOpacity={(1 - k) * 0.8}
              />
            );
          })}
        </svg>

        {Array.from({ length: nodes }, (_, i) => {
          const c = center(i);
          const sAt = securedAt.get(i);
          const shield =
            sAt === undefined ? 0 : interpolate(frame, [sAt, sAt + 10], [0, 1], { ...clamp, easing: EASE });
          const bAt = breachedAt.get(i);
          const breach = bAt === undefined ? 0 : interpolate(frame, [bAt, bAt + 6], [0, 1], clamp);
          const border = breach > 0 ? threatColor : shield > 0 ? accent : `${C.gray}55`;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: c.x - tileW / 2,
                top: c.y - tileH / 2,
                width: tileW,
                height: tileH,
                borderRadius: 18,
                background: breach > 0 ? `${threatColor}22` : "rgba(42, 50, 58, 0.85)",
                border: `2px solid ${border}`,
                boxShadow: shield > 0 && breach === 0 ? glow(accent, shield) : breach > 0 ? glow(threatColor, breach) : "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
              }}
            >
              <Icon name="server" size={42} color={breach > 0 ? threatColor : shield > 0 ? C.white : C.gray} />
              {shield > 0 ? (
                <div style={{ opacity: shield, translate: `0px ${(1 - shield) * 8}px` }}>
                  <Icon name="shield" size={36} color={accent} />
                </div>
              ) : null}
              {breach > 0 ? (
                <div style={{ opacity: breach }}>
                  <Icon name="cross" size={32} color={threatColor} />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      {waveLabel ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 18,
            display: "flex",
            justifyContent: "center",
            opacity: labelIn,
            translate: `0px ${(1 - labelIn) * -12}px`,
          }}
        >
          <div
            style={{
              padding: "10px 24px",
              borderRadius: 12,
              border: `1.5px solid ${threatColor}88`,
              background: "rgba(26, 30, 35, 0.92)",
              fontFamily: F.mono,
              fontSize: 24,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: threatColor,
            }}
          >
            {waveLabel}
          </div>
        </div>
      ) : null}

      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 18,
          display: "flex",
          justifyContent: "center",
          gap: 40,
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 3,
          textTransform: "uppercase",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, color: accent, opacity: securedNow > 0 ? 1 : 0.35 }}>
          <Icon name="shield" size={28} color={accent} />
          {securedLabel} · {securedNow}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, color: threatColor, opacity: breachedNow > 0 ? 1 : 0.35 }}>
          <Icon name="cross" size={28} color={threatColor} />
          {breachedLabel} · {breachedNow}
        </div>
      </div>
    </div>
  );
};
