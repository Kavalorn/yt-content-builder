import React from "react";
import { Icon, type IconName } from "../../shared/Icons";
import { Reveal } from "../../shared/Reveal";
import { C, F } from "../../shared/theme";

/** Icon-over-label tile for a named use case, revealed on the word. */
export const UseCard: React.FC<{
  at: number;
  icon: IconName;
  label: string;
  width?: number;
  height?: number;
}> = ({ at, icon, label, width = 320, height = 280 }) => (
  <Reveal delay={at} y={26}>
    <div
      style={{
        width,
        height,
        boxSizing: "border-box",
        padding: 28,
        borderRadius: 24,
        background: "rgba(42,50,58,0.85)",
        border: `1px solid ${C.neon}44`,
        boxShadow: "0 24px 60px rgba(0,0,0,0.45)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 24,
        textAlign: "center",
      }}
    >
      <Icon name={icon} size={68} color={C.neon} />
      <div style={{ fontFamily: F.bold, fontSize: 32, color: C.white, lineHeight: 1.15 }}>{label}</div>
    </div>
  </Reveal>
);
