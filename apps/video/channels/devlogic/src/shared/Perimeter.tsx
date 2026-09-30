import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

export type PerimeterSide = "inside" | "outside";

export type PerimeterItem = {
  label: string;
  /** Mono line under the label. */
  sub?: string;
  icon?: IconName;
  side: PerimeterSide;
  /** Vertical centre, 0 (top) … 1 (bottom) of the field. */
  y: number;
  at?: number;
  accent?: string;
  /** Knocks the card back — something that is there but not the subject. */
  dim?: boolean;
};

export type PerimeterPacket = {
  label: string;
  /** Side it leaves from. It heads for the other one. */
  from: PerimeterSide;
  y: number;
  at: number;
  /** Frames to reach the line (blocked) or the far column (crossing). */
  travel?: number;
  /** Stops dead at the line instead of crossing it. */
  blocked?: boolean;
  color?: string;
};

/**
 * A boundary — your network, your building, your account — and what is on
 * either side of it, with things that cross it or bounce off it.
 *
 * `SplitCompare` puts two subjects side by side and says nothing about the
 * space between them; `RouteSplit` and `BranchFork` are about where a flow
 * goes. Here the divider *is* the subject: the claim is where the line sits
 * and what is allowed across it. So the line is drawn as its own object (a
 * dashed neon rail, optionally named), the two halves are tinted as
 * territories, and a packet that is refused stops against the rail with a
 * mark rather than simply not appearing — a refusal you cannot see reads as
 * nothing having happened.
 *
 * Inside is always the left half: the viewer's side of the line reads first.
 */
export const Perimeter: React.FC<{
  items?: PerimeterItem[];
  packets?: PerimeterPacket[];
  insideLabel?: string;
  outsideLabel?: string;
  insideIcon?: IconName;
  outsideIcon?: IconName;
  insideAccent?: string;
  outsideAccent?: string;
  lineColor?: string;
  /** Pill on the rail itself. */
  lineLabel?: string;
  /** Frame the rail draws. Defaults to `delay`. */
  lineAt?: number;
  /** Position of the rail across the field, 0…1. */
  split?: number;
  width?: number;
  height?: number;
  cardWidth?: number;
  delay?: number;
  style?: React.CSSProperties;
}> = ({
  items = [],
  packets = [],
  insideLabel = "Your network",
  outsideLabel = "Hosted",
  insideIcon = "server",
  outsideIcon = "cloud",
  insideAccent = C.neon,
  outsideAccent = C.qwen,
  lineColor = C.neon,
  lineLabel,
  lineAt,
  split = 0.5,
  width = 1640,
  height = 640,
  cardWidth = 380,
  delay = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const lx = width * split;
  const colX = (side: PerimeterSide) => (side === "inside" ? lx / 2 : lx + (width - lx) / 2);

  const enter = interpolate(frame, [delay, delay + 16], [0, 1], { ...clamp, easing: EASE });
  const la = lineAt ?? delay;
  const draw = interpolate(frame, [la, la + 26], [0, 100], { ...clamp, easing: EASE_IO });

  const region = (side: PerimeterSide) => {
    const accent = side === "inside" ? insideAccent : outsideAccent;
    const left = side === "inside" ? 0 : lx;
    const w = side === "inside" ? lx : width - lx;
    return (
      <div
        style={{
          position: "absolute",
          left,
          top: 0,
          width: w,
          height,
          opacity: enter,
          background: `linear-gradient(${side === "inside" ? 90 : 270}deg, ${accent}00 0%, ${accent}0D 100%)`,
          borderRadius: side === "inside" ? "28px 0 0 28px" : "0 28px 28px 0",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 22,
            left: side === "inside" ? 28 : undefined,
            right: side === "outside" ? 28 : undefined,
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: accent,
          }}
        >
          <Icon name={side === "inside" ? insideIcon : outsideIcon} size={28} color={accent} />
          {side === "inside" ? insideLabel : outsideLabel}
        </div>
      </div>
    );
  };

  return (
    <div style={{ position: "relative", width, height, ...style }}>
      {region("inside")}
      {region("outside")}

      <svg
        width={width}
        height={height}
        style={{
          position: "absolute",
          inset: 0,
          overflow: "visible",
          clipPath: `inset(0 0 ${100 - draw}% 0)`,
        }}
      >
        <line x1={lx} y1={0} x2={lx} y2={height} stroke={lineColor} strokeOpacity={0.25} strokeWidth={14} />
        <line
          x1={lx}
          y1={0}
          x2={lx}
          y2={height}
          stroke={lineColor}
          strokeWidth={3}
          strokeDasharray="16 12"
          style={{ filter: `drop-shadow(0 0 8px ${lineColor})` }}
        />
      </svg>

      {lineLabel ? (
        <div
          style={{
            position: "absolute",
            left: lx,
            bottom: -22,
            translate: "-50% 0px",
            opacity: interpolate(frame, [la + 18, la + 32], [0, 1], clamp),
            padding: "8px 18px",
            borderRadius: 999,
            background: C.bgDeep,
            border: `2px solid ${lineColor}`,
            boxShadow: glow(lineColor, 0.8),
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: 3,
            textTransform: "uppercase",
            color: lineColor,
            whiteSpace: "nowrap",
          }}
        >
          {lineLabel}
        </div>
      ) : null}

      {items.map((it, i) => {
        const at = it.at ?? delay + 10 + i * 8;
        const e = interpolate(frame, [at, at + 14], [0, 1], { ...clamp, easing: EASE });
        const accent = it.accent ?? (it.side === "inside" ? insideAccent : outsideAccent);
        return (
          <div
            key={`${it.label}-${i}`}
            style={{
              position: "absolute",
              left: colX(it.side) - cardWidth / 2,
              top: it.y * height,
              width: cardWidth,
              translate: `0px calc(-50% + ${(1 - e) * 18}px)`,
              opacity: e * (it.dim ? 0.4 : 1),
              display: "flex",
              alignItems: "center",
              gap: 18,
              padding: "18px 24px",
              borderRadius: 18,
              background: "rgba(26, 30, 35, 0.88)",
              border: `2px solid ${accent}88`,
              boxShadow: it.dim ? "none" : glow(accent, 0.5),
            }}
          >
            {it.icon ? <Icon name={it.icon} size={40} color={accent} /> : null}
            <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
              <div style={{ fontFamily: F.bold, fontSize: 30, color: C.white, lineHeight: 1.15 }}>
                {it.label}
              </div>
              {it.sub ? (
                <div style={{ fontFamily: F.mono, fontSize: 19, color: C.gray, letterSpacing: 1 }}>
                  {it.sub}
                </div>
              ) : null}
            </div>
          </div>
        );
      })}

      {packets.map((p, i) => {
        const travel = p.travel ?? 34;
        const t = interpolate(frame, [p.at, p.at + travel], [0, 1], { ...clamp, easing: EASE_IO });
        const show = interpolate(frame, [p.at - 6, p.at + 4], [0, 1], clamp);
        const dir = p.from === "inside" ? 1 : -1;
        const color = p.color ?? (p.from === "inside" ? insideAccent : outsideAccent);
        const startX = colX(p.from);
        const endX = p.blocked ? lx - dir * 14 : colX(p.from === "inside" ? "outside" : "inside");
        // Blocked packets end flush against the rail: their anchor walks from
        // the pill's centre to its leading edge while they travel.
        const tx = p.blocked ? interpolate(t, [0, 1], [-50, dir > 0 ? -100 : 0]) : -50;
        const hit = p.blocked ? interpolate(frame, [p.at + travel, p.at + travel + 8], [0, 1], clamp) : 0;
        const tone = p.blocked ? (hit > 0 ? C.danger : color) : color;
        return (
          <React.Fragment key={`${p.label}-${i}`}>
            <div
              style={{
                position: "absolute",
                left: interpolate(t, [0, 1], [startX, endX]),
                top: p.y * height,
                translate: `${tx}% -50%`,
                opacity: show * (1 - hit * 0.35),
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 20px",
                borderRadius: 999,
                background: C.bgDeep,
                border: `2px solid ${tone}`,
                boxShadow: glow(tone, 0.7),
                fontFamily: F.mono,
                fontSize: 22,
                color: C.white,
                whiteSpace: "nowrap",
              }}
            >
              <span style={{ width: 10, height: 10, borderRadius: 5, background: tone }} />
              {p.label}
            </div>
            {p.blocked ? (
              <div
                style={{
                  position: "absolute",
                  left: lx,
                  top: p.y * height,
                  translate: "-50% -50%",
                  opacity: hit,
                  width: 54,
                  height: 54,
                  borderRadius: 27,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: C.bgDeep,
                  border: `3px solid ${C.danger}`,
                  boxShadow: glow(C.danger, 1),
                }}
              >
                <Icon name="cross" size={28} color={C.danger} strokeWidth={2.6} />
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};
