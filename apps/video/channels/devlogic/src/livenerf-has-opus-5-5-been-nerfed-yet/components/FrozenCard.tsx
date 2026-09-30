import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

/**
 * One thing the rig holds constant: an icon, a short name, a qualifier, and a
 * lock badge that snaps shut a beat after the card lands. The lock is the
 * point — it is the same badge on every card, so a row of them reads as
 * "all of these are fixed" without a word about it.
 */
export const FrozenCard: React.FC<{
  icon?: IconName;
  glyph?: React.ReactNode;
  title: string;
  sub?: string;
  delay?: number;
  accent?: string;
  badge?: IconName;
  width?: number;
  height?: number;
  style?: React.CSSProperties;
}> = ({
  icon,
  glyph,
  title,
  sub,
  delay = 0,
  accent = C.neon,
  badge = "lock",
  width = 360,
  height = 300,
  style,
}) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const e = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const lock = interpolate(frame, [delay + 10, delay + 20], [0, 1], { ...clamp, easing: EASE });

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        borderRadius: 22,
        background: `linear-gradient(160deg, ${C.panel}ee, ${C.bg}ee)`,
        border: `2px solid ${lock > 0.5 ? accent : `${C.teal}88`}`,
        boxShadow: lock > 0.5 ? glow(accent, 0.6) : "none",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        opacity: e,
        translate: `0px ${interpolate(e, [0, 1], [26, 0])}px`,
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -22,
          right: -22,
          width: 56,
          height: 56,
          borderRadius: 28,
          background: C.bgDeep,
          border: `2px solid ${accent}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          opacity: lock,
          scale: `${interpolate(lock, [0, 1], [1.5, 1])}`,
        }}
      >
        <Icon name={badge} size={30} color={accent} />
      </div>
      {glyph ?? (icon ? <Icon name={icon} size={86} color={C.white} strokeWidth={1.6} /> : null)}
      <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white, textAlign: "center", lineHeight: 1.1 }}>
        {title}
      </div>
      {sub ? (
        <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, textAlign: "center" }}>{sub}</div>
      ) : null}
    </div>
  );
};
