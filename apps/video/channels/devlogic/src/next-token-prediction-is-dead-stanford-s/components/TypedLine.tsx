import React from "react";
import { useCurrentFrame } from "remotion";
import { C, F } from "../../shared/theme";
import { L2R } from "./palette";

/** A line written strictly left to right, character by character, caret at the end. */
export const TypedLine: React.FC<{
  text: string;
  typeAt: number;
  /** Characters per second. */
  cps?: number;
  size?: number;
  color?: string;
  caret?: string;
  style?: React.CSSProperties;
}> = ({ text, typeAt, cps = 14, size = 44, color = C.white, caret = L2R, style }) => {
  const frame = useCurrentFrame();
  const n = Math.max(0, Math.min(text.length, Math.floor(((frame - typeAt) * cps) / 30)));
  const blink = Math.floor(frame / 15) % 2 === 0 || (n > 0 && n < text.length);
  return (
    <div style={{ fontFamily: F.bold, fontSize: size, lineHeight: 1.45, color, ...style }}>
      {text.slice(0, n)}
      <span
        style={{
          display: "inline-block",
          width: Math.max(3, size * 0.07),
          height: size * 1.05,
          marginLeft: 4,
          verticalAlign: "text-bottom",
          background: caret,
          opacity: frame >= typeAt - 10 && blink ? 1 : 0,
        }}
      />
    </div>
  );
};
