import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "../../shared/Icons";
import { C, EASE, F, glow } from "../../shared/theme";

/**
 * One way a web agent fails before the model is involved: an icon, a short
 * label and a mini-visual of the failure itself. Used in act 1 and called back
 * in act 5, where `lit` re-lights the ones the flight task can hit.
 */
export const FailureTile: React.FC<{
  icon: IconName;
  label: string;
  kind: "load" | "challenge" | "login" | "miss";
  at: number;
  lit?: number;
  dim?: boolean;
  width?: number;
  style?: React.CSSProperties;
}> = ({ icon, label, kind, at, lit, dim = false, width = 360, style }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const e = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: EASE });
  const l = lit === undefined ? 1 : interpolate(frame, [lit, lit + 10], [0, 1], clamp);
  const hot = !dim && l > 0.5;
  const edge = hot ? C.danger : C.panel;
  const spin = (frame * 9) % 360;

  const visual = (() => {
    if (kind === "load")
      return (
        <svg width={90} height={90} viewBox="0 0 90 90">
          <circle cx={45} cy={45} r={32} stroke={`${C.gray}33`} strokeWidth={8} fill="none" />
          <circle
            cx={45}
            cy={45}
            r={32}
            stroke={C.danger}
            strokeWidth={8}
            fill="none"
            strokeDasharray="50 200"
            strokeLinecap="round"
            transform={`rotate(${spin} 45 45)`}
          />
        </svg>
      );
    if (kind === "challenge")
      return (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            padding: "14px 18px",
            borderRadius: 12,
            background: C.bgDeep,
            border: `1px solid ${C.gray}44`,
          }}
        >
          <div style={{ width: 36, height: 36, borderRadius: 6, border: `3px solid ${C.gray}` }} />
          <div style={{ width: 120, height: 12, borderRadius: 6, background: `${C.gray}55` }} />
        </div>
      );
    if (kind === "login")
      return (
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 26,
            color: C.danger,
            padding: "12px 18px",
            borderRadius: 10,
            border: `1px solid ${C.danger}66`,
            background: `${C.danger}14`,
          }}
        >
          401 · session
        </div>
      );
    return (
      <svg width={150} height={90} viewBox="0 0 150 90">
        <rect x={10} y={20} width={90} height={50} rx={10} fill={C.panel} stroke={`${C.gray}55`} />
        <circle cx={128} cy={30} r={12} fill="none" stroke={C.danger} strokeWidth={4} />
        <path d="M122 24l12 12M134 24l-12 12" stroke={C.danger} strokeWidth={4} strokeLinecap="round" />
      </svg>
    );
  })();

  return (
    <div
      style={{
        width,
        height: 330,
        borderRadius: 24,
        padding: 30,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: `linear-gradient(170deg, ${C.panel}DD, ${C.bgDeep}EE)`,
        border: `2px solid ${edge}`,
        boxShadow: hot ? glow(C.danger, 0.5) : "none",
        opacity: e * (dim ? 0.35 : 1),
        translate: `0px ${(1 - e) * 40}px`,
        ...style,
      }}
    >
      <Icon name={icon} size={56} color={hot ? C.danger : C.gray} />
      <div style={{ height: 100, display: "flex", alignItems: "center" }}>{visual}</div>
      <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white, lineHeight: 1.1 }}>{label}</div>
    </div>
  );
};
