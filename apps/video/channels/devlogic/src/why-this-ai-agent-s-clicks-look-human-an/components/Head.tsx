import React from "react";
import { Icon, type IconName } from "../../shared/Icons";
import { C, F } from "../../shared/theme";

/** Small mono header for a panel: icon plus one or two words. */
export const Head: React.FC<{
  icon: IconName;
  children: React.ReactNode;
  color?: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ icon, children, color = C.gray, size = 30, style }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: size * 0.45,
      fontFamily: F.mono,
      fontSize: size,
      color,
      letterSpacing: 1,
      ...style,
    }}
  >
    <Icon name={icon} size={size * 1.25} color={color} />
    {children}
  </div>
);
