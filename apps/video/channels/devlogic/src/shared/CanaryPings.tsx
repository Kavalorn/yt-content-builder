import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow } from "./theme";

export type PingGroup = {
  label: string;
  /** Short mark after the label ("2/3 of hits"), shown once the group is focused. */
  tag?: string;
  /** Share of all hits that come from this group. */
  share: number;
  /** Cluster centre, 0…1 of the field. */
  x: number;
  y: number;
  accent?: string;
};

const rand = (i: number, seed: number) => {
  const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/**
 * A planted token — a canary, a trap link, a honeytoken — and every time
 * something out there opens it.
 *
 * Each hit is a dot that leaves its origin and lands on the token; the origin
 * stays marked, so "seventy different addresses" is seventy marks on screen,
 * not a number. The counter under the token is the running total. `groups`
 * cluster the origins by region with a share each, for "two thirds came from
 * one place"; without groups the origins scatter around the token.
 *
 * `strip` adds a time strip under the field with one tick per hit at its
 * position in *story* time — a front-loaded long tail, because that is what
 * "opened for days" looks like: most hits early, a few very late.
 */
export const CanaryPings: React.FC<{
  token: string;
  tokenSub?: string;
  tokenSubAt?: number;
  tokenIcon?: IconName;
  hits: number;
  /** Frames over which the hits land. */
  from: number;
  to: number;
  /** Frames one hit takes to fly in. */
  travel?: number;
  groups?: PingGroup[];
  focus?: number;
  focusAt?: number;
  counterLabel?: string;
  /** Labels under the time strip, left to right. */
  strip?: string[];
  width?: number;
  height?: number;
  accent?: string;
  hitColor?: string;
  seed?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  token,
  tokenSub,
  tokenSubAt,
  tokenIcon = "link",
  hits,
  from,
  to,
  travel = 14,
  groups,
  focus,
  focusAt = 0,
  counterLabel = "opens",
  strip,
  width = 1500,
  height = 640,
  accent = C.neon,
  hitColor = C.danger,
  seed = 7,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const cx = width / 2;
  const cy = height / 2;

  // Origins: either clustered per group by share, or scattered on a ring.
  const groupOf: number[] = [];
  if (groups && groups.length) {
    const total = groups.reduce((s, g) => s + g.share, 0);
    let acc = 0;
    groups.forEach((g, gi) => {
      const n = gi === groups.length - 1 ? hits - acc : Math.round((g.share / total) * hits);
      for (let k = 0; k < n; k++) groupOf.push(gi);
      acc += n;
    });
  }
  // Interleave the groups over time rather than landing them one after another.
  const order = Array.from({ length: hits }, (_, i) => i).sort((a, b) => rand(a, seed + 9) - rand(b, seed + 9));
  const pts = Array.from({ length: hits }, (_, i) => {
    const land = from + ((to - from) * (i + rand(i, seed) * 0.6)) / hits;
    // Story time: most hits early, a long tail late.
    const story = Math.min(1, Math.pow(rand(i, seed + 5), 2.2));
    if (groups && groups.length) {
      const g = groups[groupOf[order[i]] ?? 0];
      const a = rand(i, seed + 1) * Math.PI * 2;
      const r = Math.sqrt(rand(i, seed + 2)) * 120;
      return { x: g.x * width + Math.cos(a) * r * 1.3, y: g.y * height + Math.sin(a) * r * 0.8, land, story };
    }
    const a = rand(i, seed + 1) * Math.PI * 2;
    const r = 0.55 + rand(i, seed + 2) * 0.42;
    return { x: cx + Math.cos(a) * (width / 2 - 40) * r, y: cy + Math.sin(a) * (height / 2 - 30) * r, land, story };
  });

  const arrived = pts.filter((p) => frame >= p.land).length;
  const last = pts.reduce((m, p) => (frame >= p.land && p.land > m ? p.land : m), -999);
  const pulse = interpolate(frame - last, [0, 14], [1, 0], clamp);
  const subIn = tokenSubAt === undefined ? 1 : interpolate(frame, [tokenSubAt, tokenSubAt + 12], [0, 1], clamp);
  const stripH = strip ? 110 : 0;

  return (
    <div style={{ position: "relative", width, height: height + stripH, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {pts.map((p, i) => {
          const t = interpolate(frame, [p.land - travel, p.land], [0, 1], clamp);
          if (t <= 0) return null;
          return (
            <line
              key={i}
              x1={p.x}
              y1={p.y}
              x2={p.x + (cx - p.x) * t}
              y2={p.y + (cy - p.y) * t}
              stroke={hitColor}
              strokeWidth={1.5}
              opacity={t < 1 ? 0.55 : 0.12}
            />
          );
        })}
      </svg>

      {groups?.map((g, gi) => {
        const lit = focus === gi && frame >= focusAt;
        const e = interpolate(frame, [focusAt, focusAt + 12], [0, 1], clamp);
        const a = g.accent ?? hitColor;
        return (
          <div
            key={g.label}
            style={{
              position: "absolute",
              left: g.x * width,
              top: g.y * height + (g.y > 0.5 ? 150 : -150),
              translate: "-50% -50%",
              display: "flex",
              alignItems: "baseline",
              gap: 14,
              padding: "10px 22px",
              borderRadius: 14,
              whiteSpace: "nowrap",
              background: lit ? `${a}22` : "rgba(26,30,35,0.85)",
              border: `2px solid ${lit ? a : C.panel}`,
              boxShadow: lit ? glow(a, e) : "none",
            }}
          >
            <span style={{ fontFamily: F.bold, fontSize: 30, color: C.white }}>{g.label}</span>
            {g.tag ? (
              <span style={{ fontFamily: F.bold, fontSize: 30, color: a, opacity: lit ? e : 0 }}>{g.tag}</span>
            ) : null}
          </div>
        );
      })}

      {pts.map((p, i) => {
        const t = interpolate(frame, [p.land - travel, p.land], [0, 1], clamp);
        if (t <= 0) return null;
        const flying = t < 1;
        return (
          <React.Fragment key={i}>
            <div
              style={{
                position: "absolute",
                left: p.x,
                top: p.y,
                width: 12,
                height: 12,
                borderRadius: 6,
                translate: "-50% -50%",
                background: hitColor,
                boxShadow: glow(hitColor, 0.5),
                opacity: 0.85,
              }}
            />
            {flying ? (
              <div
                style={{
                  position: "absolute",
                  left: p.x + (cx - p.x) * t,
                  top: p.y + (cy - p.y) * t,
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  translate: "-50% -50%",
                  background: C.white,
                  boxShadow: glow(hitColor, 1),
                }}
              />
            ) : null}
          </React.Fragment>
        );
      })}

      {/* the token */}
      <div
        style={{
          position: "absolute",
          left: cx,
          top: cy,
          translate: "-50% -50%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            padding: "18px 30px",
            borderRadius: 18,
            background: C.bgDeep,
            border: `2px solid ${pulse > 0.05 ? hitColor : accent}`,
            boxShadow: `${glow(accent, 0.8)}, 0 0 ${20 + pulse * 50}px ${hitColor}${pulse > 0.05 ? "88" : "00"}`,
          }}
        >
          <Icon name={tokenIcon} size={40} color={accent} strokeWidth={2} />
          <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, whiteSpace: "nowrap" }}>{token}</div>
        </div>
        {tokenSub ? (
          <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 2, opacity: subIn }}>
            {tokenSub}
          </div>
        ) : null}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            gap: 12,
            padding: "6px 18px",
            borderRadius: 12,
            background: "rgba(14,17,21,0.85)",
            opacity: arrived > 0 ? 1 : 0,
          }}
        >
          <span style={{ fontFamily: F.bold, fontSize: 64, color: hitColor, fontVariantNumeric: "tabular-nums" }}>
            {arrived}
          </span>
          <span style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 3, textTransform: "uppercase" }}>
            {counterLabel}
          </span>
        </div>
      </div>

      {strip ? (
        <div style={{ position: "absolute", left: 60, right: 60, top: height + 30, height: 70 }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 20, height: 2, background: C.panel }} />
          {pts.map((p, i) =>
            frame >= p.land ? (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: `${p.story * 100}%`,
                  top: 6,
                  width: 3,
                  height: 30,
                  borderRadius: 2,
                  background: hitColor,
                  opacity: 0.8,
                }}
              />
            ) : null,
          )}
          {strip.map((s, i) => (
            <div
              key={s}
              style={{
                position: "absolute",
                left: `${(i / Math.max(1, strip.length - 1)) * 100}%`,
                top: 44,
                translate: i === 0 ? "0 0" : i === strip.length - 1 ? "-100% 0" : "-50% 0",
                fontFamily: F.mono,
                fontSize: 20,
                letterSpacing: 3,
                color: C.gray,
                textTransform: "uppercase",
              }}
            >
              {s}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
};
