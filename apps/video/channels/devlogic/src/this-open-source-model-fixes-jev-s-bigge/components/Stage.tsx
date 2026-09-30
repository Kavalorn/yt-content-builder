import React from "react";
import { AbsoluteFill } from "remotion";
import { F } from "../../shared/theme";

/** Safe area for this film: clear of the channel mark (top-left) and the progress bar. */
export const PAD = "130px 120px 110px";

export const Stage: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <AbsoluteFill style={{ padding: PAD, justifyContent: "center", alignItems: "center", ...style }}>{children}</AbsoluteFill>
);

/** Small uppercase mono caption. */
export const Tag: React.FC<{ children: React.ReactNode; color: string; size?: number; style?: React.CSSProperties }> = ({
  children,
  color,
  size = 22,
  style,
}) => (
  <div
    style={{
      fontFamily: F.mono,
      fontSize: size,
      letterSpacing: 3,
      textTransform: "uppercase",
      color,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {children}
  </div>
);
