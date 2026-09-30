import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

export type RelayNode = {
  /** Name, or a brand mark standing in for it. */
  node: React.ReactNode;
  sub?: string;
};

const along = (pts: [number, number][], t: number): [number, number] => {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let d = t * total;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const k = seg[i] === 0 ? 0 : Math.min(1, d / seg[i]);
      return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
    }
    d -= seg[i];
  }
  return pts[pts.length - 1];
};

/**
 * Server-side tracking, drawn as the route it takes around the visitor's
 * defences.
 *
 * The browser sits on the left behind its blocker. The direct lines to the
 * trackers on the right are cut at the blocker (`blockAt`) — that is the part
 * an ad blocker does handle. The route that matters runs underneath: browser
 * to the site's own server, through `hops` (a tag manager, a relay), and
 * from there server-to-server to the same trackers (`relayAt`), with packets
 * riding it from `flowAt`. `Perimeter` shows one boundary and what crosses
 * it; this shows two routes to the same destination and why only one of them
 * is visible to the visitor's tools.
 */
export const ServerSideRelay: React.FC<{
  client?: RelayNode;
  blockerLabel?: string;
  hops: RelayNode[];
  destinations: RelayNode[];
  blockAt?: number;
  relayAt?: number;
  flowAt?: number;
  /** Card riding above the relay route — the event and what it carries. */
  payload?: React.ReactNode;
  payloadAt?: number;
  width?: number;
  height?: number;
  accent?: string;
  blockColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  client = { node: "Your browser" },
  blockerLabel = "Ad blocker",
  hops,
  destinations,
  blockAt,
  relayAt,
  flowAt,
  payload,
  payloadAt = 0,
  width = 1640,
  height = 700,
  accent = C.neon,
  blockColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const ramp = (at: number | undefined, d = 16) =>
    at === undefined ? 0 : interpolate(frame, [at, at + d], [0, 1], { ...clamp, easing: EASE_IO });
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });

  const clientW = 300;
  const clientX = clientW / 2;
  const clientY = height * 0.26;
  const shieldX = clientW + 50;
  const destW = 320;
  const destX = width - destW;
  const destY = (i: number) =>
    destinations.length === 1
      ? height * 0.26
      : height * (0.1 + (0.36 * i) / (destinations.length - 1));
  const hopY = height * 0.84;
  const hopW = 330;
  const hopX = (i: number) => width * (0.3 + (0.3 * i) / Math.max(1, hops.length - 1));
  const lastHopRight = hopX(hops.length - 1) + hopW / 2;

  const blocked = ramp(blockAt, 12);
  const relay = ramp(relayAt, 24);
  const routes: [number, number][][] = destinations.map((_, i) => [
    [clientX, clientY + 70],
    [clientX, hopY],
    [lastHopRight, hopY],
    [lastHopRight + 60, hopY],
    [destX, destY(i)],
  ]);

  const card = (n: RelayNode, x: number, y: number, w: number, a: string, e: number, key: string) => (
    <div
      key={key}
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        translate: `-50% calc(-50% + ${(1 - e) * 14}px)`,
        opacity: e,
        padding: "18px 22px",
        boxSizing: "border-box",
        borderRadius: 18,
        background: "rgba(14,17,21,0.94)",
        border: `2px solid ${a}`,
        boxShadow: glow(a, 0.5 * e),
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        fontFamily: F.bold,
        fontSize: 30,
        color: C.white,
        textAlign: "center",
      }}
    >
      {n.node}
      {n.sub ? (
        <div style={{ fontFamily: F.mono, fontSize: 18, color: C.gray, letterSpacing: 2, textTransform: "uppercase" }}>
          {n.sub}
        </div>
      ) : null}
    </div>
  );

  return (
    <div style={{ position: "relative", width, height, opacity: enter, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {destinations.map((_, i) => {
          const y2 = destY(i);
          const x1 = clientW;
          const x2 = destX;
          const yAt = (x: number) => clientY + ((y2 - clientY) * (x - x1)) / (x2 - x1);
          return (
            <g key={`d${i}`}>
              <line x1={x1} y1={clientY} x2={shieldX} y2={yAt(shieldX)} stroke={C.gray} strokeWidth={3} opacity={0.5} />
              <line
                x1={shieldX}
                y1={yAt(shieldX)}
                x2={x2}
                y2={y2}
                stroke={C.gray}
                strokeWidth={3}
                strokeDasharray="10 12"
                opacity={0.5 * (1 - blocked * 0.75)}
              />
            </g>
          );
        })}
        {routes.map((r, i) => (
          <polyline
            key={`r${i}`}
            points={r.map((p) => p.join(",")).join(" ")}
            fill="none"
            stroke={accent}
            strokeWidth={4}
            strokeLinejoin="round"
            opacity={relay * 0.85}
            strokeDasharray="3000"
            strokeDashoffset={3000 * (1 - relay)}
          />
        ))}
      </svg>

      {/* the blocker */}
      <div
        style={{
          position: "absolute",
          left: shieldX,
          top: height * 0.04,
          height: height * 0.52,
          width: 8,
          translate: "-50% 0",
          borderRadius: 4,
          background: blocked > 0 ? blockColor : C.gray,
          boxShadow: blocked > 0 ? glow(blockColor, blocked) : "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: shieldX,
          top: height * 0.04 - 20,
          translate: "-50% -100%",
          display: "flex",
          alignItems: "center",
          gap: 10,
          whiteSpace: "nowrap",
          fontFamily: F.mono,
          fontSize: 20,
          letterSpacing: 2,
          color: blocked > 0 ? blockColor : C.gray,
          textTransform: "uppercase",
        }}
      >
        <Icon name="shield" size={28} color={blocked > 0 ? blockColor : C.gray} strokeWidth={2} />
        {blockerLabel}
      </div>
      {destinations.map((_, i) => {
        const y = clientY + ((destY(i) - clientY) * (shieldX - clientW)) / (destX - clientW);
        return (
          <div
            key={`x${i}`}
            style={{
              position: "absolute",
              left: shieldX,
              top: y,
              translate: "-50% -50%",
              width: 44,
              height: 44,
              borderRadius: 22,
              background: C.bgDeep,
              border: `2px solid ${blockColor}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: blocked,
              scale: String(0.6 + blocked * 0.4),
            }}
          >
            <Icon name="cross" size={24} color={blockColor} strokeWidth={3} />
          </div>
        );
      })}

      {flowAt !== undefined && frame >= flowAt
        ? routes.map((r, i) =>
            [0, 1, 2].map((d) => {
              const t = (((frame - flowAt) / 75 + d / 3) % 1 + 1) % 1;
              const [x, y] = along(r, t);
              return (
                <div
                  key={`p${i}${d}`}
                  style={{
                    position: "absolute",
                    left: x,
                    top: y,
                    width: 16,
                    height: 16,
                    borderRadius: 8,
                    translate: "-50% -50%",
                    background: accent,
                    boxShadow: glow(accent, 1),
                    opacity: Math.min(1, t * 10, (1 - t) * 10),
                  }}
                />
              );
            }),
          )
        : null}

      {card(client, clientX, clientY, clientW, C.white, 1, "client")}
      {hops.map((h, i) => card(h, hopX(i), hopY, hopW, accent, relay > 0.3 ? 1 : relay * 3, `h${i}`))}
      {destinations.map((d, i) => card(d, destX + destW / 2, destY(i), destW, C.danger, 1, `t${i}`))}

      {payload ? (
        <div
          style={{
            position: "absolute",
            // Centred between the blocker and the last hop, clear of the blocker bar.
            left: (shieldX + lastHopRight) / 2 + 20,
            top: hopY - 110,
            translate: `-50% calc(-100% + ${(1 - ramp(payloadAt, 14)) * 16}px)`,
            opacity: ramp(payloadAt, 14),
          }}
        >
          {payload}
        </div>
      ) : null}
    </div>
  );
};
