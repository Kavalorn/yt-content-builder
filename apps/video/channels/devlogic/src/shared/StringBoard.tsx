import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

export type BoardPin = {
  label: string;
  sub?: string;
  icon?: IconName;
  /** Position on the board, 0…1 of width and height. */
  x: number;
  y: number;
  at?: number;
};

/**
 * A theory pinned to a corkboard: separate facts, a red string from each one
 * into a claim in the middle — and the moment somebody looks closely and the
 * strings drop.
 *
 * `Corroborate` is the honest version of this shape (independent sources that
 * really do agree) and `ClaimCard` stamps one claim's evidence. This is the
 * other one: a reading imposed on facts. The facts stay pinned the whole
 * time; only the strings fall at `snapAt`, sagging under their own weight,
 * and the claim in the middle is struck and greyed — so what is left on
 * screen is the facts without the story.
 */
export const StringBoard: React.FC<{
  pins: BoardPin[];
  claim: { label: string; sub?: string };
  claimAt?: number;
  stringsAt?: number;
  snapAt?: number;
  snapLabel?: string;
  width?: number;
  height?: number;
  accent?: string;
  stringColor?: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({
  pins,
  claim,
  claimAt = 20,
  stringsAt = 30,
  snapAt,
  snapLabel,
  width = 1560,
  height = 700,
  accent = C.teal,
  stringColor = C.danger,
  delay = 0,
  stagger = 6,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const ramp = (at: number, dur = 14) => interpolate(frame, [at, at + dur], [0, 1], { ...clamp, easing: EASE });

  const cx = width / 2;
  const cy = height / 2;
  const claimIn = ramp(claimAt, 16);
  const struck = snapAt === undefined ? 0 : ramp(snapAt + 18, 16);
  const pinW = 360;
  const pinH = 104;

  return (
    <div style={{ position: "relative", width, height, opacity: ramp(delay, 16), ...style }}>
      <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        {pins.map((p, i) => {
          const px = p.x * width;
          const py = p.y * height;
          const draw = ramp(stringsAt + i * stagger, 18);
          const fall =
            snapAt === undefined
              ? 0
              : interpolate(frame, [snapAt + i * 4, snapAt + i * 4 + 26], [0, 1], { ...clamp, easing: EASE_IO });
          // the string lets go of the claim and hangs from its pin
          const ex = cx + (px - cx) * fall * 0.85;
          const ey = cy + (py + 220 - cy) * fall;
          const tx = px + (ex - px) * draw;
          const ty = py + (ey - py) * draw;
          const mx = (px + tx) / 2;
          const my = (py + ty) / 2 + 40 * fall;
          return (
            <path
              key={i}
              d={`M ${px} ${py} Q ${mx} ${my} ${tx} ${ty}`}
              fill="none"
              stroke={stringColor}
              strokeWidth={3}
              strokeOpacity={draw > 0 ? 0.85 * (1 - fall * 0.75) : 0}
            />
          );
        })}
      </svg>

      <div
        style={{
          position: "absolute",
          left: cx,
          top: cy,
          translate: "-50% -50%",
          padding: "22px 40px",
          borderRadius: 18,
          border: `2.5px solid ${struck > 0 ? C.gray : stringColor}`,
          background: "rgba(26, 30, 35, 0.95)",
          boxShadow: struck > 0 ? "none" : glow(stringColor, 0.7),
          textAlign: "center",
          opacity: claimIn * (1 - struck * 0.45),
          whiteSpace: "nowrap",
        }}
      >
        <div style={{ position: "relative", fontFamily: F.bold, fontSize: 40, color: struck > 0 ? C.gray : C.white }}>
          {claim.label}
          <div
            style={{
              position: "absolute",
              left: -8,
              right: -8,
              top: "52%",
              height: 4,
              background: C.gray,
              scale: `${struck} 1`,
              transformOrigin: "left center",
            }}
          />
        </div>
        {claim.sub ? (
          <div style={{ fontFamily: F.mono, fontSize: 18, letterSpacing: 3, color: C.gray, textTransform: "uppercase" }}>
            {claim.sub}
          </div>
        ) : null}
      </div>

      {pins.map((p, i) => {
        const e = ramp(p.at ?? delay + i * stagger, 14);
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.x * width - pinW / 2,
              top: p.y * height - pinH / 2,
              width: pinW,
              height: pinH,
              borderRadius: 16,
              background: "rgba(42, 50, 58, 0.95)",
              border: `2px solid ${accent}88`,
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "0 22px",
              boxSizing: "border-box",
              opacity: e,
              translate: `0px ${(1 - e) * 16}px`,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: pinW / 2 - 9,
                top: -9,
                width: 18,
                height: 18,
                borderRadius: "50%",
                background: stringColor,
                boxShadow: "0 3px 8px rgba(0,0,0,0.5)",
              }}
            />
            {p.icon ? <Icon name={p.icon} size={38} color={accent} /> : null}
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontFamily: F.bold, fontSize: 28, color: C.white }}>{p.label}</span>
              {p.sub ? (
                <span style={{ fontFamily: F.mono, fontSize: 17, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>
                  {p.sub}
                </span>
              ) : null}
            </div>
          </div>
        );
      })}

      {snapLabel && snapAt !== undefined ? (
        <div
          style={{
            position: "absolute",
            left: cx,
            top: cy + 80,
            translate: "-50% 0px",
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "10px 22px",
            borderRadius: 12,
            border: `1.5px solid ${accent}`,
            color: accent,
            fontFamily: F.mono,
            fontSize: 22,
            letterSpacing: 3,
            textTransform: "uppercase",
            opacity: ramp(snapAt + 26, 14),
            whiteSpace: "nowrap",
          }}
        >
          <Icon name="eye" size={26} color={accent} />
          {snapLabel}
        </div>
      ) : null}
    </div>
  );
};
