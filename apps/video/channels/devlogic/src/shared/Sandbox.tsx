import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon } from "./Icons";
import { C, EASE, F, glow, textGlow } from "./theme";

export type SandboxProbe = {
  label: string;
  sub?: string;
  /** Mark drawn on the target card — a `Logo`, an `Icon`. */
  node?: React.ReactNode;
  side: "left" | "right";
  /** Vertical position of the target, 0 (top) … 1 (bottom) of the field. */
  y: number;
  /** Frame the reach goes out. */
  at: number;
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * An agent's sandbox as the walls it actually is: a box in the middle of the
 * field holding whatever runs inside (`children`), places outside the walls,
 * and the reaches the agent makes towards them.
 *
 * `Perimeter` draws two territories split by a line — your network and the
 * host, both equally real places, with traffic between them. A sandbox is not
 * a border between two peers; it is a container, and the story it carries is
 * about the inside — the agent going for the outside (`probes`), the moment it
 * notices the walls (`noticeAt`, a ping on the wall from within), and the
 * walls being sealed (`sealAt`): every reach then stops at the wall with a
 * mark where it was cut, and the parts that used to cross stay faintly on
 * screen, so "it used to get out" is still readable after it no longer does.
 *
 * The walls draw on `wallAt`, so a scene can start with only the inside and
 * reveal that it was boxed in all along — without zooming out.
 */
export const Sandbox: React.FC<{
  children?: React.ReactNode;
  probes?: SandboxProbe[];
  label?: string;
  wallAt?: number;
  noticeAt?: number;
  noticeLabel?: string;
  noticeSide?: "left" | "right";
  /** 0 … 1 along the box's height. */
  noticeY?: number;
  sealAt?: number;
  sealLabel?: string;
  width?: number;
  height?: number;
  boxWidth?: number;
  boxHeight?: number;
  accent?: string;
  probeColor?: string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  children,
  probes = [],
  label = "sandbox",
  wallAt = 0,
  noticeAt,
  noticeLabel,
  noticeSide = "right",
  noticeY = 0.5,
  sealAt,
  sealLabel = "sealed",
  width = 1600,
  height = 760,
  boxWidth = 680,
  boxHeight = 460,
  accent = C.neon,
  probeColor = C.danger,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const cx = width / 2;
  const cy = height / 2;
  const bx0 = cx - boxWidth / 2;
  const bx1 = cx + boxWidth / 2;
  const by0 = cy - boxHeight / 2;
  const by1 = cy + boxHeight / 2;

  const inP = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const wallP = interpolate(frame, [wallAt, wallAt + 22], [0, 1], { ...clamp, easing: EASE });
  const sealP =
    sealAt === undefined ? 0 : interpolate(frame, [sealAt, sealAt + 16], [0, 1], { ...clamp, easing: EASE });
  const noticeP =
    noticeAt === undefined ? 0 : interpolate(frame, [noticeAt, noticeAt + 14], [0, 1], { ...clamp, easing: EASE });

  const wallColor = sealP > 0.5 ? accent : C.gray;
  const wallW = 2 + sealP * 4;
  const dash = sealP > 0.5 ? "solid" : "dashed";

  const sideX = (side: "left" | "right") => (side === "left" ? bx0 / 2 : bx1 + (width - bx1) / 2);
  const cardW = Math.min(300, bx0 - 40);

  const nx = noticeSide === "left" ? bx0 : bx1;
  const ny = by0 + noticeY * boxHeight;
  const ring = noticeAt === undefined ? 0 : ((frame - noticeAt) % 36) / 36;

  return (
    <div style={{ position: "relative", width, height, opacity: inP, ...style }}>
      {/* reaches */}
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {probes.map((p) => {
          const tx = sideX(p.side) + (p.side === "left" ? cardW / 2 : -cardW / 2);
          const ty = p.y * height;
          const sx = p.side === "left" ? bx0 + 70 : bx1 - 70;
          const sy = Math.max(by0 + 50, Math.min(by1 - 50, ty));
          const wx = p.side === "left" ? bx0 : bx1;
          const t = (wx - sx) / (tx - sx);
          const wy = sy + t * (ty - sy);
          const draw = interpolate(frame, [p.at, p.at + 18], [0, 1], { ...clamp, easing: EASE });
          const len = Math.hypot(tx - sx, ty - sy);
          const dot = interpolate((frame - p.at) % 40, [0, 40], [0, 1], clamp);
          const live = frame >= p.at + 6 && sealP < 0.5;
          return (
            <g key={p.label} opacity={draw > 0 ? 1 : 0}>
              <line
                x1={sx}
                y1={sy}
                x2={tx}
                y2={ty}
                stroke={probeColor}
                strokeWidth={3}
                strokeDasharray={len}
                strokeDashoffset={len * (1 - draw)}
                opacity={1 - sealP * 0.8}
              />
              <circle cx={sx} cy={sy} r={7} fill={probeColor} />
              {live ? (
                <circle cx={sx + (tx - sx) * dot} cy={sy + (ty - sy) * dot} r={8} fill={C.white} opacity={0.9} />
              ) : null}
              {sealP > 0 ? (
                <g opacity={sealP} transform={`translate(${wx} ${wy})`}>
                  <circle r={20} fill={C.bgDeep} stroke={accent} strokeWidth={2.5} />
                  <path d="M-8 -8 L8 8 M8 -8 L-8 8" stroke={accent} strokeWidth={3.5} strokeLinecap="round" />
                </g>
              ) : null}
            </g>
          );
        })}
      </svg>

      {/* targets outside the walls */}
      {probes.map((p) => {
        const e = interpolate(frame, [p.at + 8, p.at + 22], [0, 1], { ...clamp, easing: EASE });
        return (
          <div
            key={p.label}
            style={{
              position: "absolute",
              left: sideX(p.side) - cardW / 2,
              top: p.y * height,
              width: cardW,
              translate: `0 ${-50 + (1 - e) * 10}%`,
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "18px 22px",
              borderRadius: 16,
              background: `${C.panel}ee`,
              border: `1.5px solid ${sealP > 0.5 ? `${C.gray}44` : probeColor}`,
              boxShadow: sealP > 0.5 ? "none" : glow(probeColor, 0.4),
              opacity: e * (1 - sealP * 0.55),
            }}
          >
            {p.node}
            <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
              <span style={{ fontFamily: F.bold, fontSize: 32, color: C.white, whiteSpace: "nowrap" }}>
                {p.label}
              </span>
              {p.sub ? (
                <span style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, letterSpacing: 1 }}>{p.sub}</span>
              ) : null}
            </div>
          </div>
        );
      })}

      {/* inside */}
      <div
        style={{
          position: "absolute",
          left: bx0,
          top: by0,
          width: boxWidth,
          height: boxHeight,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: `${C.bgDeep}${Math.round(wallP * 140).toString(16).padStart(2, "0")}`,
          borderRadius: 18,
        }}
      >
        {children}
      </div>

      {/* walls */}
      {(
        [
          { left: bx0, top: by0, width: boxWidth, height: 0, h: true },
          { left: bx0, top: by1, width: boxWidth, height: 0, h: true },
          { left: bx0, top: by0, width: 0, height: boxHeight, h: false },
          { left: bx1, top: by0, width: 0, height: boxHeight, h: false },
        ] as const
      ).map((w, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: w.left - (w.h ? 0 : wallW / 2),
            top: w.top - (w.h ? wallW / 2 : 0),
            width: w.h ? w.width : 0,
            height: w.h ? 0 : w.height,
            borderTop: w.h ? `${wallW}px ${dash} ${wallColor}` : undefined,
            borderLeft: w.h ? undefined : `${wallW}px ${dash} ${wallColor}`,
            boxShadow: sealP > 0.5 ? glow(accent, 0.8) : "none",
            transformOrigin: "center",
            scale: w.h ? `${wallP} 1` : `1 ${wallP}`,
          }}
        />
      ))}

      {/* wall tag */}
      <div
        style={{
          position: "absolute",
          left: bx0 + 24,
          top: by0,
          translate: "0 -50%",
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "8px 18px",
          borderRadius: 10,
          background: C.bgDeep,
          border: `1.5px solid ${wallColor}`,
          fontFamily: F.mono,
          fontSize: 24,
          letterSpacing: 5,
          textTransform: "uppercase",
          color: sealP > 0.5 ? accent : C.gray,
          opacity: wallP,
        }}
      >
        {sealP > 0.5 ? <Icon name="lock" size={24} color={accent} /> : null}
        {sealP > 0.5 ? `${label} · ${sealLabel}` : label}
      </div>

      {/* the agent noticing the wall */}
      {noticeAt !== undefined ? (
        <div style={{ position: "absolute", left: nx, top: ny, opacity: noticeP }}>
          <div
            style={{
              position: "absolute",
              left: -60,
              top: -60,
              width: 120,
              height: 120,
              borderRadius: "50%",
              border: `2px solid ${C.qwen}`,
              opacity: frame >= noticeAt ? 1 - ring : 0,
              scale: `${0.4 + ring * 0.9}`,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: -34,
              top: -34,
              width: 68,
              height: 68,
              borderRadius: "50%",
              background: C.bgDeep,
              border: `2.5px solid ${C.qwen}`,
              boxShadow: glow(C.qwen, 1),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="eye" size={38} color={C.qwen} />
          </div>
          {noticeLabel ? (
            <div
              style={{
                position: "absolute",
                top: 50,
                left: noticeSide === "right" ? -40 : undefined,
                right: noticeSide === "left" ? -40 : undefined,
                whiteSpace: "nowrap",
                fontFamily: F.bold,
                fontSize: 30,
                color: C.qwen,
                textShadow: textGlow(C.qwen, 0.6),
              }}
            >
              {noticeLabel}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
