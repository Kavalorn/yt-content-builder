import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow, textGlow } from "./theme";

export type AccessModel = {
  /** Name — a string or a node (logo + name). */
  label: React.ReactNode;
  sub?: string;
  accent?: string;
  at?: number;
};

export type AccessRoute = {
  label: string;
  sub?: string;
  icon?: IconName;
  at?: number;
};

export type AccessLink = {
  /** Index into `models`. */
  from: number;
  /** Index into `routes`. */
  to: number;
  /** Small pill on the wire — "subscription", "waitlist", "beta". */
  label?: string;
  at?: number;
  /** Lock glyph on the pill: access exists but is gated. */
  locked?: boolean;
};

/**
 * Which model you can reach through which door: models on the left, access
 * routes (API, app, subscription) on the right, and a wire for every pairing
 * that actually exists.
 *
 * `HubSpokes` has one centre and fans out; `RouteSplit` has one source and a
 * share per branch. A launch with several models and several doors is a
 * bipartite question — the *missing* wires are as much the message as the
 * drawn ones ("the Full model has no API route") — so both sides are columns
 * and every link is listed explicitly. `focus` rings one route and names it,
 * for when the point is who owns that door.
 */
export const AccessMap: React.FC<{
  models: AccessModel[];
  routes: AccessRoute[];
  links: AccessLink[];
  focus?: number;
  focusAt?: number;
  focusLabel?: string;
  width?: number;
  height?: number;
  nodeWidth?: number;
  nodeHeight?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  models,
  routes,
  links,
  focus,
  focusAt = 0,
  focusLabel,
  width = 1560,
  height = 560,
  nodeWidth = 500,
  nodeHeight = 140,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const ease = (a: number, d = 14) => interpolate(frame, [a, a + d], [0, 1], { ...clamp, easing: EASE });
  const yOf = (i: number, n: number) => (height * (i + 0.5)) / n;
  const routeW = nodeWidth - 60;
  const f = focus === undefined ? 0 : ease(focusAt, 16);

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {links.map((l) => {
          const p = ease(l.at ?? delay + 20, 22);
          const x1 = nodeWidth;
          const y1 = yOf(l.from, models.length);
          const x2 = width - routeW;
          const y2 = yOf(l.to, routes.length);
          const dx = (x2 - x1) * 0.45;
          const color = models[l.from].accent ?? accent;
          return (
            <path
              key={`${l.from}-${l.to}`}
              d={`M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`}
              fill="none"
              stroke={color}
              strokeWidth={4}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - p}
              style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}
            />
          );
        })}
      </svg>

      {links
        .filter((l) => l.label)
        .map((l) => {
          const p = ease((l.at ?? delay + 20) + 16);
          const x1 = nodeWidth;
          const x2 = width - routeW;
          const y = (yOf(l.from, models.length) + yOf(l.to, routes.length)) / 2;
          const color = models[l.from].accent ?? accent;
          return (
            <div
              key={`pill-${l.from}-${l.to}`}
              style={{
                position: "absolute",
                left: (x1 + x2) / 2,
                top: y,
                translate: `-50% ${-50 + (1 - p) * 30}%`,
                opacity: p,
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "8px 20px",
                borderRadius: 999,
                background: C.bg,
                border: `2px solid ${color}`,
                fontFamily: F.mono,
                fontSize: 22,
                letterSpacing: 2,
                color,
                whiteSpace: "nowrap",
              }}
            >
              {l.locked ? <Icon name="lock" size={22} color={color} /> : null}
              {l.label}
            </div>
          );
        })}

      {models.map((m, i) => {
        const p = ease(m.at ?? delay + i * stagger);
        const color = m.accent ?? accent;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 0,
              top: yOf(i, models.length) - nodeHeight / 2,
              width: nodeWidth,
              height: nodeHeight,
              borderRadius: 20,
              border: `2px solid ${color}`,
              background: `linear-gradient(90deg, ${color}1F, ${C.bg}F0)`,
              boxShadow: glow(color, 0.4),
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              padding: "0 34px",
              gap: 6,
              opacity: p,
              translate: `0px ${(1 - p) * 24}px`,
            }}
          >
            <div style={{ fontFamily: F.bold, fontSize: 40, color: C.white }}>{m.label}</div>
            {m.sub ? (
              <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray }}>{m.sub}</div>
            ) : null}
          </div>
        );
      })}

      {routes.map((r, i) => {
        const p = ease(r.at ?? delay + i * stagger);
        const focused = focus === i;
        return (
          <div
            key={r.label}
            style={{
              position: "absolute",
              right: 0,
              top: yOf(i, routes.length) - nodeHeight / 2,
              width: routeW,
              height: nodeHeight,
              borderRadius: 20,
              border: `2px solid ${focused && f > 0 ? accent : `${C.gray}55`}`,
              background: `${C.panel}${focused ? "EE" : "AA"}`,
              boxShadow: focused ? glow(accent, f * 0.9) : "none",
              display: "flex",
              alignItems: "center",
              gap: 22,
              padding: "0 30px",
              opacity: p,
              translate: `0px ${(1 - p) * 24}px`,
            }}
          >
            {r.icon ? <Icon name={r.icon} size={46} color={focused && f > 0.5 ? accent : C.gray} /> : null}
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{r.label}</span>
              {r.sub ? (
                <span style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray }}>{r.sub}</span>
              ) : null}
            </div>
            {focused && focusLabel ? (
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: nodeHeight + 18,
                  textAlign: "center",
                  fontFamily: F.mono,
                  fontSize: 22,
                  letterSpacing: 4,
                  color: accent,
                  textShadow: textGlow(accent, 0.6),
                  opacity: f,
                  translate: `0px ${(1 - f) * 10}px`,
                }}
              >
                {focusLabel}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
};
