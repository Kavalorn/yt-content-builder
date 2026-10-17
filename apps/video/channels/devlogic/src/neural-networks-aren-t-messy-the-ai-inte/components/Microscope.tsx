import React from "react";

/**
 * The film's stand-in for every interpretability tool: "same neurons, better
 * microscope". `focus` 0 draws the lens ring blurred (badly tuned), 1 sharp.
 */
export const Microscope: React.FC<{
  size?: number;
  color: string;
  focus?: number;
  style?: React.CSSProperties;
}> = ({ size = 160, color, focus = 1, style }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" style={{ overflow: "visible", ...style }}>
    <g
      fill="none"
      stroke={color}
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x={18} y={84} width={64} height={8} rx={2} />
      <path d="M64 84 Q82 60 66 30" />
      <path d="M34 14 L48 9 L61 50 L47 55 Z" />
      <path d="M31 6 L44 2 L47 10 L34 14 Z" />
      <path d="M50 55 L55 66" />
      <path d="M30 70 L76 70" />
      <circle cx={66} cy={50} r={5} />
    </g>
    <circle
      cx={55}
      cy={76}
      r={4 + (1 - focus) * 6}
      fill={color}
      opacity={0.25 + focus * 0.5}
      style={{ filter: `blur(${(1 - focus) * 4}px)` }}
    />
  </svg>
);
