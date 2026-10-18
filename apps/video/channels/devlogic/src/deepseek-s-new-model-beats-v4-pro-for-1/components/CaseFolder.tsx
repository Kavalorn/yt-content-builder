import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow, textGlow } from "../../shared/theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/**
 * One closed case file of the fine print: a tabbed folder with an index, a
 * line icon, a title and a short mono teaser. `alertAt` pins a warning pip
 * and label to it; `dimAt` pushes it back when another folder takes focus.
 */
export const CaseFolder: React.FC<{
  index: string;
  title: string;
  icon: IconName;
  teaser: string;
  at: number;
  accent?: string;
  alertAt?: number;
  alertLabel?: string;
  dimAt?: number;
  width?: number;
  height?: number;
}> = ({
  index,
  title,
  icon,
  teaser,
  at,
  accent = C.neon,
  alertAt,
  alertLabel,
  dimAt,
  width = 500,
  height = 440,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + 16], [0, 1], { ...clamp, easing: EASE });
  const alert = alertAt === undefined ? 0 : interpolate(frame, [alertAt, alertAt + 8], [0, 1], { ...clamp, easing: EASE });
  const dim = dimAt === undefined ? 0 : interpolate(frame, [dimAt, dimAt + 14], [0, 1], clamp);
  const blink = alert > 0 ? 0.6 + 0.4 * Math.sin((frame - (alertAt ?? 0)) / 4) : 0;
  const edge = alert > 0.5 ? C.qwen : accent;

  return (
    <div
      style={{
        position: "relative",
        width,
        height: height + 46,
        opacity: p * (1 - dim * 0.6),
        translate: `0px ${(1 - p) * 60}px`,
      }}
    >
      {/* tab */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: 200,
          height: 52,
          borderRadius: "18px 18px 0 0",
          background: C.panel,
          border: `2px solid ${edge}88`,
          borderBottom: "none",
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          paddingLeft: 24,
          fontFamily: F.mono,
          fontSize: 22,
          letterSpacing: 3,
          color: edge,
        }}
      >
        {index}
      </div>
      {/* a sheet peeking out of the folder */}
      <div
        style={{
          position: "absolute",
          left: 26,
          right: 26,
          top: 30,
          height: 60,
          borderRadius: 10,
          background: "#DDE3E8",
          opacity: 0.16,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 46,
          width,
          height,
          boxSizing: "border-box",
          borderRadius: "0 24px 24px 24px",
          background: `linear-gradient(160deg, ${C.panel} 0%, ${C.bg} 100%)`,
          border: `2px solid ${edge}88`,
          boxShadow: alert > 0.5 ? glow(C.qwen, 0.5 + blink * 0.6) : glow(accent, 0.25),
          padding: 44,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <Icon name={icon} size={92} color={edge} strokeWidth={1.4} />
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <span style={{ fontFamily: F.bold, fontSize: 56, color: C.white, lineHeight: 1.05 }}>{title}</span>
          <span style={{ fontFamily: F.mono, fontSize: 24, color: C.gray, letterSpacing: 1 }}>{teaser}</span>
        </div>
      </div>

      {alertAt !== undefined ? (
        <div
          style={{
            position: "absolute",
            right: -18,
            top: 20,
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 22px",
            borderRadius: 999,
            background: C.bgDeep,
            border: `2px solid ${C.qwen}`,
            boxShadow: glow(C.qwen, 0.4 + blink * 0.6),
            opacity: alert,
            translate: `0px ${(1 - alert) * -16}px`,
          }}
        >
          <Icon name="alert" size={30} color={C.qwen} strokeWidth={2} />
          {alertLabel ? (
            <span
              style={{
                fontFamily: F.bold,
                fontSize: 26,
                color: C.qwen,
                textShadow: textGlow(C.qwen, 0.5),
                whiteSpace: "nowrap",
              }}
            >
              {alertLabel}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
