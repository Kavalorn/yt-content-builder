/**
 * Паперові «будівельні блоки» каналу: картка зі старого паперу, гербовий штамп,
 * квікер (small-caps підпис), чіп, лінія-правило, вхідний контейнер InkIn.
 * Саме тут, а не в сценах, тримаються загальні для каналу елементи
 * «текст на папері»; сцени лише складають їх.
 */
import React from "react";
import { inkIn, stampIn, wipeX } from "./motion";
import {
  ACCENT,
  BODY_FONT,
  DISPLAY_FONT,
  PAPER,
  PAPER_DIM,
  TEXT_FAINT,
  TEXT_INK,
} from "./theme";

/** Картка зі старого паперу: полотно, тінь, внутрішній волосок. */
export const PaperCard: React.FC<{
  children: React.ReactNode;
  width?: number | string;
  rotate?: number;
  dim?: boolean;
  style?: React.CSSProperties;
  /** Момент появи у фреймах сцени; вбудований fade-in на полотні. */
  at?: number;
  frame?: number;
}> = ({ children, width = 980, rotate = 0, dim = false, style, at = 0, frame = 0 }) => (
  <div
    style={{
      ...inkIn(frame, at, 12, rotate),
      width,
      padding: "44px 56px",
      background: dim
        ? `linear-gradient(165deg, ${PAPER_DIM} 0%, #CBBE9C 100%)`
        : `linear-gradient(165deg, #F4EBD6 0%, ${PAPER} 55%, ${PAPER_DIM} 100%)`,
      color: TEXT_INK,
      borderRadius: 8,
      boxShadow: "0 24px 60px rgba(0,0,0,0.45), 0 4px 14px rgba(0,0,0,0.35)",
      display: "flex",
      flexDirection: "column",
      position: "relative",
      ...style,
    }}
  >
    <div
      style={{
        position: "absolute",
        inset: 14,
        border: `1px solid rgba(43,36,24,${dim ? 0.35 : 0.28})`,
        borderRadius: 4,
        pointerEvents: "none",
      }}
    />
    <div style={{ position: "relative" }}>{children}</div>
  </div>
);

/** Вхідний анімований контейнер (opacity + Y). Ставиться навколо будь-якого блоку. */
export const InkIn: React.FC<{
  frame: number;
  at: number;
  dur?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ frame, at, dur = 10, children, style }) => (
  <div style={{ ...inkIn(frame, at, dur), ...style }}>{children}</div>
);

/** Small-caps підпис-квікер. */
export const Kicker: React.FC<{ children: React.ReactNode; color?: string; size?: number }> = ({
  children,
  color = TEXT_FAINT,
  size = 22,
}) => (
  <div
    style={{
      fontFamily: BODY_FONT,
      fontWeight: 600,
      fontSize: size,
      letterSpacing: "0.34em",
      textTransform: "uppercase",
      color,
    }}
  >
    {children}
  </div>
);

/** Рідкий гербовий штамп: дві рамки, похил, кольоровий акцент. */
export const Stamp: React.FC<{
  children: React.ReactNode;
  at: number;
  frame: number;
  color?: string;
  size?: number;
  rotate?: number;
  style?: React.CSSProperties;
}> = ({ children, at, frame, color = ACCENT, size = 46, rotate = -5, style }) => (
  <div
    style={{
      ...stampIn(frame, at, 5, rotate),
      border: `3px solid ${color}`,
      borderRadius: 6,
      padding: "10px 26px",
      fontFamily: DISPLAY_FONT,
      fontWeight: 700,
      fontSize: size,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      color,
      boxShadow: `inset 0 0 0 1.5px ${color}55, 0 0 0 1.5px ${color}55`,
      display: "inline-block",
      ...style,
    }}
  >
    {children}
  </div>
);

/** Чіп — коротка мітка на папері. */
export const Chip: React.FC<{
  children: React.ReactNode;
  at: number;
  frame: number;
  color?: string;
  bg?: string;
  size?: number;
}> = ({ children, at, frame, color = TEXT_INK, bg = "rgba(43,36,24,0.08)", size = 26 }) => (
  <div
    style={{
      ...inkIn(frame, at, 8),
      border: `1.5px solid ${color}66`,
      borderRadius: 999,
      padding: "8px 22px",
      fontFamily: BODY_FONT,
      fontWeight: 600,
      fontSize: size,
      letterSpacing: "0.06em",
      color,
      background: bg,
      display: "inline-block",
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </div>
);

/** Тонка горизонтальна лінія, що простягається вправо. */
export const RuleLine: React.FC<{
  at: number;
  frame: number;
  width?: number | string;
  color?: string;
}> = ({ at, frame, width = "100%", color = "rgba(43,36,24,0.4)" }) => (
  <div style={{ height: 2, width, background: color, ...wipeX(frame, at) }} />
);
