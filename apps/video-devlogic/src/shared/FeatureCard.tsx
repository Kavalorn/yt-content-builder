import React from "react";
import { C, F, textGlow } from "./theme";
import { Panel } from "./Panel";

const CARD_PADDING = 40;
/** Rough advance width of the bold display face, in em, measured off a render. */
const BOLD_EM = 0.62;

/**
 * The value slot is sized for short figures ("1.7B", "110M", "< 200 ms").
 * Word labels like "NVIDIA + CUDA" would wrap onto a second line at that size,
 * which knocks the card out of step with its neighbours. Size the text down to
 * the card it actually sits in — the same label fits on one line in a 460px
 * card but not in a 400px one.
 */
const valueFontSize = (
  value: React.ReactNode,
  base: number,
  cardWidth: number | string,
) => {
  if (typeof value !== "string") return base;
  const available =
    (typeof cardWidth === "number" ? cardWidth : 400) - CARD_PADDING * 2;
  // 0.94 keeps a little headroom so rounding never tips it into a wrap
  const fitted = Math.floor((available * 0.94) / (value.length * BOLD_EM));
  return Math.max(28, Math.min(base, fitted));
};

/** Icon + headline + value + caption card. The workhorse of the 3-up rows. */
export const FeatureCard: React.FC<{
  icon?: React.ReactNode;
  title: string;
  value?: React.ReactNode;
  sub?: React.ReactNode;
  accent?: string;
  delay?: number;
  active?: boolean;
  width?: number | string;
  /**
   * A floor, not a fixed size: the card grows when the copy needs more room.
   * Cards in the same flex row still even out, because a stretched flex item
   * takes the height of the tallest sibling.
   */
  height?: number | string;
  align?: React.CSSProperties["alignItems"];
}> = ({
  icon,
  title,
  value,
  sub,
  accent = C.neon,
  delay = 0,
  active = true,
  width = 400,
  height,
  align = "flex-start",
}) => (
  <Panel
    delay={delay}
    accent={accent}
    active={active}
    width={width}
    padding={40}
    name={title}
    style={{
      gap: 16,
      minHeight: height,
      alignItems: align,
      textAlign: align === "center" ? "center" : "left",
    }}
  >
    {icon ? <div style={{ color: accent, marginBottom: 6 }}>{icon}</div> : null}
    <div style={{ fontFamily: F.bold, fontSize: 34, color: C.white, lineHeight: 1.15 }}>
      {title}
    </div>
    {value ? (
      <div
        style={{
          fontFamily: F.bold,
          fontSize: valueFontSize(value, 52, width),
          color: accent,
          textShadow: textGlow(accent),
          lineHeight: 1.1,
        }}
      >
        {value}
      </div>
    ) : null}
    {sub ? (
      <div
        style={{
          fontFamily: F.regular,
          fontSize: 25,
          lineHeight: 1.35,
          color: C.gray,
        }}
      >
        {sub}
      </div>
    ) : null}
  </Panel>
);
