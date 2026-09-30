import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Icon, type IconName } from "./Icons";
import { C, EASE, EASE_IO, F, glow } from "./theme";

/**
 * One settings row: a label and a switch that flips at `flipAt`.
 *
 * For "this is a default somebody chose, and it can be switched off": the
 * switch is the argument, so the label stays short and the state change is
 * the only motion. `onColor` is the colour of the *on* state — danger when
 * "on" is the harmful default, neon when "on" is the protection.
 */
export const ToggleRow: React.FC<{
  label: React.ReactNode;
  sub?: string;
  icon?: IconName;
  /** Starting state. */
  on?: boolean;
  flipAt?: number;
  onColor?: string;
  width?: number | string;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ label, sub, icon, on = true, flipAt, onColor = C.danger, width = 1200, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const enter = interpolate(frame, [delay, delay + 14], [0, 1], { ...clamp, easing: EASE });
  const flip = flipAt === undefined ? 0 : interpolate(frame, [flipAt, flipAt + 10], [0, 1], { ...clamp, easing: EASE_IO });
  const state = on ? 1 - flip : flip;
  const knobColor = state > 0.5 ? onColor : C.gray;

  return (
    <div
      style={{
        width,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 26,
        padding: "26px 34px",
        borderRadius: 22,
        background: "rgba(14,17,21,0.9)",
        border: `2px solid ${state > 0.5 ? onColor + "88" : C.panel}`,
        opacity: enter,
        translate: `0px ${(1 - enter) * 18}px`,
        ...style,
      }}
    >
      {icon ? <Icon name={icon} size={46} color={state > 0.5 ? onColor : C.gray} strokeWidth={1.8} /> : null}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
        <div style={{ fontFamily: F.bold, fontSize: 38, color: C.white }}>{label}</div>
        {sub ? <div style={{ fontFamily: F.mono, fontSize: 20, letterSpacing: 2, color: C.gray, textTransform: "uppercase" }}>{sub}</div> : null}
      </div>
      <div
        style={{
          position: "relative",
          width: 120,
          height: 62,
          borderRadius: 31,
          background: state > 0.5 ? `${onColor}33` : C.panel,
          border: `2px solid ${knobColor}`,
          boxShadow: state > 0.5 ? glow(onColor, 0.6) : "none",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 7,
            left: 7 + state * 58,
            width: 44,
            height: 44,
            borderRadius: 22,
            background: knobColor,
          }}
        />
      </div>
      <div
        style={{
          width: 90,
          fontFamily: F.mono,
          fontSize: 26,
          letterSpacing: 3,
          color: knobColor,
        }}
      >
        {state > 0.5 ? "ON" : "OFF"}
      </div>
    </div>
  );
};
