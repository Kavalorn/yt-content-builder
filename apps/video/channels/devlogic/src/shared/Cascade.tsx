import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, F, glow, textGlow } from "./theme";

export type CascadeNode = { label: string; sub?: string; accent?: string; icon?: IconName };

type Pt = { x: number; y: number };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const cubic = (a: Pt, b: Pt, c: Pt, d: Pt, n = 14): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const u = 1 - t;
    return {
      x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x,
      y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y,
    };
  });

const along = (pts: Pt[], t: number): Pt => {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  const total = lens.reduce((s, l) => s + l, 0);
  let d = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] === 0 ? 0 : Math.min(1, d / lens[i]);
      return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * k, y: pts[i].y + (pts[i + 1].y - pts[i].y) * k };
    }
    d -= lens[i];
  }
  return pts[pts.length - 1];
};

const pathOf = (pts: Pt[]) => pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");

/**
 * A fast first stage that answers what it is sure of and hands everything
 * else to a slower backup, with both routes landing on the same output — the
 * classifier-plus-fallback pipeline — and, optionally, the moment the two
 * stages collapse into one model (`merged` + `mergeAt`).
 *
 * `RouteSplit` draws one source splitting to two *different* destinations;
 * `BranchFork` two mutually exclusive endings. Neither can say the thing a
 * cascade is about: two engines, two bills, and still only one decision at the
 * end. Here both rails rejoin on the output, traffic is drawn as dots (most on
 * the fast rail, every `handoffEvery`-th one detouring through the backup and
 * taking longer), and `billAt` pins a cost tag on each engine so the double
 * spend is visible rather than asserted.
 */
export const Cascade: React.FC<{
  input?: CascadeNode;
  first: CascadeNode;
  backup: CascadeNode;
  output: CascadeNode;
  /** Label on the hand-off rail, e.g. "unsure". */
  handoffLabel?: string;
  flowAt?: number;
  /** Frames between two dots. */
  every?: number;
  /** Every n-th dot takes the backup route. */
  handoffEvery?: number;
  /** Frames a dot needs for the fast route; the backup route takes twice that. */
  travel?: number;
  billAt?: number;
  billLabel?: string;
  merged?: CascadeNode;
  mergeAt?: number;
  width?: number;
  height?: number;
  nodeWidth?: number;
  accent?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  input,
  first,
  backup,
  output,
  handoffLabel,
  flowAt = 20,
  every = 9,
  handoffEvery = 3,
  travel = 48,
  billAt,
  billLabel = "$",
  merged,
  mergeAt,
  width = 1600,
  height = 640,
  nodeWidth = 300,
  accent = C.neon,
  delay = 0,
  stagger = 8,
  style,
}) => {
  const frame = useCurrentFrame();
  const nodeH = 132;
  const rowA = height * 0.34;
  const rowB = height * 0.8;
  const inX = input ? nodeWidth / 2 : -1e4;
  const firstX = width * (input ? 0.37 : 0.2);
  const backX = width * (input ? 0.63 : 0.52);
  const outX = width - nodeWidth / 2;
  const mergeP =
    merged && mergeAt !== undefined
      ? interpolate(frame, [mergeAt, mergeAt + 20], [0, 1], { ...clamp, easing: EASE })
      : 0;

  const enter = (i: number) =>
    interpolate(frame, [delay + i * stagger, delay + i * stagger + 14], [0, 1], { ...clamp, easing: EASE });

  const fastRoute: Pt[] = [
    ...(input ? [{ x: inX + nodeWidth / 2, y: rowA }] : [{ x: firstX - nodeWidth / 2 - 120, y: rowA }]),
    { x: outX - nodeWidth / 2, y: rowA },
  ];
  const down = cubic(
    { x: firstX, y: rowA + nodeH / 2 },
    { x: firstX, y: rowB },
    { x: backX - nodeWidth, y: rowB },
    { x: backX - nodeWidth / 2, y: rowB },
  );
  const up = cubic(
    { x: backX + nodeWidth / 2, y: rowB },
    { x: outX - 40, y: rowB },
    { x: outX, y: rowB - 40 },
    { x: outX, y: rowA + nodeH / 2 },
  );
  const handRoute: Pt[] = [fastRoute[0], { x: firstX, y: rowA }, ...down, ...up];

  const rails = interpolate(frame, [delay + stagger, delay + stagger + 24], [0, 1], { ...clamp, easing: EASE });
  const backRail = rails * (1 - mergeP);

  const dots: React.ReactNode[] = [];
  if (frame >= flowAt) {
    const last = Math.floor((frame - flowAt) / every);
    const first0 = Math.max(0, Math.floor((frame - flowAt - travel * 2) / every));
    for (let k = first0; k <= last; k++) {
      const launch = flowAt + k * every;
      const viaBackup = k % handoffEvery === handoffEvery - 1 && (mergeAt === undefined || !merged || launch < mergeAt);
      const dur = viaBackup ? travel * 2 : travel;
      const t = (frame - launch) / dur;
      if (t < 0 || t > 1) continue;
      const p = along(viaBackup ? handRoute : fastRoute, t);
      const onBack = viaBackup && p.y > rowA + nodeH / 2;
      const color = onBack ? backup.accent ?? C.minimax : accent;
      const fade = interpolate(t, [0, 0.06, 0.94, 1], [0, 1, 1, 0], clamp) * (onBack ? 1 - mergeP : 1);
      dots.push(<circle key={k} cx={p.x} cy={p.y} r={9} fill={color} opacity={fade} style={{ filter: `drop-shadow(0 0 8px ${color})` }} />);
    }
  }

  const bill = billAt === undefined ? 0 : interpolate(frame, [billAt, billAt + 12], [0, 1], { ...clamp, easing: EASE });

  const box = (
    n: CascadeNode,
    cx: number,
    cy: number,
    e: number,
    opts: { big?: boolean; billed?: boolean; lit?: boolean; dy?: number } = {},
  ) => {
    const tint = n.accent ?? accent;
    const w = opts.big ? nodeWidth * 1.18 : nodeWidth;
    return (
      <div
        style={{
          position: "absolute",
          left: cx - w / 2,
          top: cy - nodeH / 2,
          width: w,
          height: nodeH,
          borderRadius: 20,
          background: `linear-gradient(180deg, ${C.panel}f0, ${C.bgDeep}f0)`,
          border: `2px solid ${tint}${opts.lit ? "" : "88"}`,
          boxShadow: opts.lit ? glow(tint, 1.2) : `0 18px 40px rgba(0,0,0,0.4)`,
          display: "flex",
          alignItems: "center",
          gap: 18,
          padding: "0 24px",
          boxSizing: "border-box",
          opacity: e,
          translate: `0px ${(1 - e) * 20 + (opts.dy ?? 0)}px`,
        }}
      >
        {n.icon ? (
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: 14,
              flexShrink: 0,
              background: `${tint}1a`,
              border: `1px solid ${tint}66`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name={n.icon} size={36} color={tint} strokeWidth={1.8} />
          </div>
        ) : null}
        <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 0 }}>
          <div
            style={{
              fontFamily: F.bold,
              fontSize: 34,
              color: C.white,
              whiteSpace: "nowrap",
              textShadow: opts.lit ? textGlow(tint, 0.6) : "none",
            }}
          >
            {n.label}
          </div>
          {n.sub ? (
            <div
              style={{
                fontFamily: F.mono,
                fontSize: 19,
                letterSpacing: 1.5,
                textTransform: "uppercase",
                color: tint,
                whiteSpace: "nowrap",
              }}
            >
              {n.sub}
            </div>
          ) : null}
        </div>
        {opts.billed ? (
          <div
            style={{
              position: "absolute",
              right: -18,
              top: -26,
              padding: "6px 16px",
              borderRadius: 999,
              background: C.bgDeep,
              border: `2px solid ${C.qwen}`,
              boxShadow: glow(C.qwen, 0.7),
              fontFamily: F.bold,
              fontSize: 26,
              color: C.qwen,
              opacity: bill,
              translate: `0px ${(1 - bill) * -14}px`,
              whiteSpace: "nowrap",
            }}
          >
            {billLabel}
          </div>
        ) : null}
      </div>
    );
  };

  const midX = (firstX + backX) / 2;

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <path d={pathOf(fastRoute)} stroke={`${accent}66`} strokeWidth={3} fill="none" opacity={rails} />
        <path d={pathOf(down)} stroke={`${backup.accent ?? C.minimax}88`} strokeWidth={3} strokeDasharray="10 10" fill="none" opacity={backRail} />
        <path d={pathOf(up)} stroke={`${backup.accent ?? C.minimax}88`} strokeWidth={3} strokeDasharray="10 10" fill="none" opacity={backRail} />
        {dots}
      </svg>

      {handoffLabel ? (
        <div
          style={{
            position: "absolute",
            left: firstX + 22,
            top: (rowA + rowB) / 2 + 10,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: backup.accent ?? C.minimax,
            opacity: backRail,
            whiteSpace: "nowrap",
          }}
        >
          {handoffLabel}
        </div>
      ) : null}

      {input ? box(input, inX, rowA, enter(0)) : null}
      {box(first, firstX, rowA, enter(1) * (1 - mergeP), {
        billed: billAt !== undefined,
        dy: mergeP * 20,
      })}
      {box(backup, backX, rowB, enter(2) * (1 - mergeP), {
        billed: billAt !== undefined,
        dy: -mergeP * (rowB - rowA),
      })}
      {box(output, outX, rowA, enter(3))}
      {merged ? box(merged, midX, rowA, mergeP, { big: true, lit: true }) : null}
    </div>
  );
};
