import React from "react";
import { Icon, type IconName } from "../../shared/Icons";
import { Panel } from "../../shared/Panel";
import { C, F, textGlow } from "../../shared/theme";

/**
 * A panel built around one big figure: icon and title on top, the number at
 * hero size, a mono caption under it. FeatureCard caps its value at 52px,
 * which is right for a 3-up row and too quiet for a two-card frame.
 */
export const HeroStat: React.FC<{
  icon: IconName;
  title: string;
  value: React.ReactNode;
  sub?: string;
  accent?: string;
  delay?: number;
  width?: number;
  size?: number;
  children?: React.ReactNode;
}> = ({ icon, title, value, sub, accent = C.neon, delay = 0, width = 700, size = 130, children }) => (
  <Panel delay={delay} accent={accent} active width={width} padding={44} style={{ gap: 22 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <Icon name={icon} size={46} color={accent} />
      <span style={{ fontFamily: F.bold, fontSize: 36, color: C.white }}>{title}</span>
    </div>
    <div style={{ fontFamily: F.bold, fontSize: size, lineHeight: 1, color: accent, textShadow: textGlow(accent, 1.2) }}>{value}</div>
    {sub ? (
      <div style={{ fontFamily: F.mono, fontSize: 22, color: C.gray, letterSpacing: 1.5, lineHeight: 1.4, textTransform: "uppercase" }}>
        {sub}
      </div>
    ) : null}
    {children}
  </Panel>
);
